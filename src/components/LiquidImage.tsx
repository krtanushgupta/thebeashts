import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

interface LiquidImageProps {
  src: string;
  alt: string;
  className?: string;
}

const VERT_SRC = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

const FRAG_SRC = `
  precision mediump float;
  varying vec2 v_uv;
  uniform sampler2D u_tex;
  uniform vec2 u_mouse;
  uniform vec2 u_vel;
  uniform float u_intensity;
  uniform float u_time;
  uniform float u_aspect;
  uniform float u_imgAspect;

  vec2 coverUv(vec2 uv) {
    vec2 s = vec2(1.0);
    if (u_aspect > u_imgAspect) {
      s.y = u_imgAspect / u_aspect;
    } else {
      s.x = u_aspect / u_imgAspect;
    }
    return (uv - 0.5) * s + 0.5;
  }

  void main() {
    vec2 baseUv = vec2(v_uv.x, 1.0 - v_uv.y);
    vec2 uv = coverUv(baseUv);

    if (u_intensity <= 0.001) {
      gl_FragColor = texture2D(u_tex, uv);
      return;
    }

    vec2 aspectScale = vec2(u_aspect, 1.0);
    vec2 diff = (baseUv - u_mouse) * aspectScale;
    float dist = length(diff);

    // Localized liquid wave + cursor drag stretch
    float falloff = exp(-dist * 4.2) * u_intensity;
    float ripple = sin(dist * 26.0 - u_time * 9.0) * 0.018 * falloff;
    vec2 dir = dist > 0.0001 ? normalize(diff) : vec2(0.0);

    vec2 liquidOffset = dir * ripple + u_vel * falloff * 0.28;
    liquidOffset.x += sin(baseUv.y * 16.0 + u_time * 5.0) * 0.006 * falloff;
    liquidOffset.y += cos(baseUv.x * 16.0 - u_time * 4.5) * 0.006 * falloff;

    vec2 warpedUv = clamp(uv - liquidOffset, 0.001, 0.999);
    // Subtle chromatic liquid refraction at edges of ripple
    float chroma = 0.004 * falloff;
    float r = texture2D(u_tex, clamp(warpedUv + dir * chroma, 0.001, 0.999)).r;
    float g = texture2D(u_tex, warpedUv).g;
    float b = texture2D(u_tex, clamp(warpedUv - dir * chroma, 0.001, 0.999)).b;

    gl_FragColor = vec4(r, g, b, 1.0);
  }
`;

export function LiquidImage({ src, alt, className = '' }: LiquidImageProps) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [imgLoaded, setImgLoaded] = useState(false);
  const [glReady, setGlReady] = useState(false);

  const stateRef = useRef({
    targetIntensity: 0,
    intensity: 0,
    mouseX: 0.5,
    mouseY: 0.5,
    targetMouseX: 0.5,
    targetMouseY: 0.5,
    velX: 0,
    velY: 0,
    running: false,
  });

  useEffect(() => {
    if (!imgLoaded || prefersReduced) return;
    const canvas = canvasRef.current;
    const img = imgRef.current;
    const container = containerRef.current;
    if (!canvas || !img || !container) return;

    const gl = canvas.getContext('webgl', { alpha: false, antialias: true });
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    } catch {
      return;
    }

    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    const uVel = gl.getUniformLocation(prog, 'u_vel');
    const uIntensity = gl.getUniformLocation(prog, 'u_intensity');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uAspect = gl.getUniformLocation(prog, 'u_aspect');
    const uImgAspect = gl.getUniformLocation(prog, 'u_imgAspect');

    const syncSize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(rect.width * dpr));
      const h = Math.max(1, Math.floor(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    syncSize();

    const ro = new ResizeObserver(syncSize);
    ro.observe(container);

    setGlReady(true);

    let rafId = 0;
    const t0 = performance.now();

    const drawFrame = (now: number) => {
      const st = stateRef.current;
      st.intensity += (st.targetIntensity - st.intensity) * 0.11;
      const prevX = st.mouseX;
      const prevY = st.mouseY;
      st.mouseX += (st.targetMouseX - st.mouseX) * 0.18;
      st.mouseY += (st.targetMouseY - st.mouseY) * 0.18;
      st.velX = (st.mouseX - prevX) * 1.4;
      st.velY = (st.mouseY - prevY) * 1.4;

      if (st.targetIntensity === 0 && st.intensity < 0.002) {
        st.intensity = 0;
        st.velX = 0;
        st.velY = 0;
      }

      const aspect = canvas.width / Math.max(canvas.height, 1);
      const imgAspect =
        (img.naturalWidth || 16) / Math.max(img.naturalHeight || 9, 1);

      gl.uniform2f(uMouse, st.mouseX, st.mouseY);
      gl.uniform2f(uVel, st.velX, st.velY);
      gl.uniform1f(uIntensity, st.intensity);
      gl.uniform1f(uTime, (now - t0) / 1000);
      gl.uniform1f(uAspect, aspect);
      gl.uniform1f(uImgAspect, imgAspect);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // Keep running only while distorting or settling back to 0
      if (st.intensity > 0 || st.targetIntensity > 0) {
        rafId = window.requestAnimationFrame(drawFrame);
      } else {
        st.running = false;
      }
    };

    // Initial clean undistorted render
    drawFrame(performance.now());

    const ensureLoop = () => {
      if (!stateRef.current.running) {
        stateRef.current.running = true;
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      stateRef.current.targetMouseX = Math.max(
        0,
        Math.min(1, (clientX - rect.left) / Math.max(rect.width, 1)),
      );
      stateRef.current.targetMouseY = Math.max(
        0,
        Math.min(1, (clientY - rect.top) / Math.max(rect.height, 1)),
      );
      stateRef.current.targetIntensity = 1;
      ensureLoop();
    };

    const resetPointer = () => {
      stateRef.current.targetIntensity = 0;
      ensureLoop();
    };

    const onPointerEnter = (e: PointerEvent) => updatePointer(e.clientX, e.clientY);
    const onPointerMove = (e: PointerEvent) => updatePointer(e.clientX, e.clientY);
    const onPointerDown = (e: PointerEvent) => updatePointer(e.clientX, e.clientY);
    const onPointerUp = () => {
      // On touch devices, smoothly return to undistorted state when finger lifts
      resetPointer();
    };
    const onPointerLeave = () => resetPointer();

    container.addEventListener('pointerenter', onPointerEnter);
    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('pointerup', onPointerUp);
    container.addEventListener('pointercancel', resetPointer);
    container.addEventListener('pointerleave', onPointerLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener('pointerenter', onPointerEnter);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointercancel', resetPointer);
      container.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [imgLoaded, prefersReduced]);

  return (
    <div ref={containerRef} className={`relative w-full h-full overflow-hidden ${className}`}>
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onLoad={() => setImgLoaded(true)}
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          glReady && !prefersReduced ? 'opacity-0' : 'opacity-100'
        }`}
      />
      {!prefersReduced && (
        <canvas
          ref={canvasRef}
          data-liquid-image="true"
          aria-hidden="true"
          className={`absolute inset-0 w-full h-full block transition-opacity duration-300 ${
            glReady ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      )}
    </div>
  );
}
