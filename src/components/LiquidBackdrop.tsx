import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'motion/react';

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 v_uv;

  uniform vec2 u_resolution;
  uniform float u_time;
  uniform vec2 u_pointer;
  uniform vec4 u_ripples[6]; // x, y, birthTime, strength

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  float heightField(vec2 uv, float t, vec2 pointer) {
    vec2 p = uv * vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0) * 2.1;
    vec2 ptr = pointer * vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0) * 2.1;

    // Continuous domain-warped fluid surface
    vec2 q = vec2(
      fbm(p + vec2(0.0, 0.0) + 0.14 * t),
      fbm(p + vec2(5.2, 1.3) - 0.11 * t)
    );
    vec2 r = vec2(
      fbm(p + 2.4 * q + vec2(1.7, 9.2) + 0.09 * t),
      fbm(p + 2.4 * q + vec2(8.3, 2.8) - 0.10 * t)
    );
    float h = fbm(p + 2.1 * r);

    // Subtle pointer gravitational pull / surface depression
    float ptrDist = length(p - ptr);
    h += 0.16 * exp(-ptrDist * 2.2);

    // Expanding interactive ripple rings from mouse/touch
    for (int i = 0; i < 6; i++) {
      vec4 rip = u_ripples[i];
      if (rip.w > 0.001) {
        float age = t - rip.z;
        if (age > 0.0 && age < 3.4) {
          vec2 rp = rip.xy * vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0) * 2.1;
          float d = length(p - rp);
          float wave = sin(d * 18.0 - age * 7.5);
          float envelope = exp(-d * 2.4) * exp(-age * 1.15) * rip.w;
          h += wave * envelope * 0.14;
        }
      }
    }

    return h;
  }

  void main() {
    float t = u_time;
    vec2 uv = v_uv;
    float eps = 0.004;

    float h0 = heightField(uv, t, u_pointer);
    float hx = heightField(uv + vec2(eps, 0.0), t, u_pointer);
    float hy = heightField(uv + vec2(0.0, eps), t, u_pointer);

    vec3 normal = normalize(vec3((h0 - hx) * 6.5, (h0 - hy) * 6.5, 1.0));
    vec3 lightDir = normalize(vec3(0.45, 0.55, 0.75));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 halfVec = normalize(lightDir + viewDir);

    float diff = max(dot(normal, lightDir), 0.0);
    float spec = pow(max(dot(normal, halfVec), 0.0), 44.0);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.8);

    // Luxury dark-after-dark palette: Deep Black, Muted Bronze, Warm Beige, Champagne Gold
    vec3 deepBlack = vec3(0.066, 0.063, 0.059);    // #11100F
    vec3 graphite = vec3(0.161, 0.145, 0.133);     // #292522
    vec3 bronze = vec3(0.561, 0.439, 0.294);       // #8F704B
    vec3 warmBeige = vec3(0.851, 0.773, 0.627);    // #D9C5A0
    vec3 champagne = vec3(0.910, 0.839, 0.710);    // #E8D6B5
    vec3 crimsonTint = vec3(0.894, 0.259, 0.208);  // #E44235

    // Refracted liquid body color
    vec2 refractedUv = uv + normal.xy * 0.08;
    float caustic = smoothstep(0.46, 0.84, h0);
    float ribbon = smoothstep(0.52, 0.66, sin(refractedUv.x * 5.0 + refractedUv.y * 3.0 + h0 * 6.0) * 0.5 + 0.5);

    vec3 color = mix(deepBlack, graphite, smoothstep(0.25, 0.75, h0));
    color = mix(color, bronze * 0.52, caustic * 0.55);
    color += warmBeige * ribbon * 0.07;
    color += champagne * spec * 0.42;
    color += mix(bronze, champagne, 0.55) * fresnel * 0.28;
    color += crimsonTint * pow(fresnel, 2.2) * 0.10;

    // Subtle optical vignette so center glass panels stay legible
    float vig = smoothstep(1.15, 0.25, length(uv - 0.5));
    color *= mix(0.65, 1.0, vig);

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function LiquidBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const turbRef = useRef<SVGFETurbulenceElement | null>(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) {
      return;
    }

    const compileShader = (type: number, source: string) => {
      const s = gl.createShader(type);
      if (!s) return null;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        gl.deleteShader(s);
        return null;
      }
      return s;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    gl.useProgram(program);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uPointer = gl.getUniformLocation(program, 'u_pointer');
    const uRipples = gl.getUniformLocation(program, 'u_ripples');

    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };
    const ripples = new Float32Array(6 * 4);
    let rippleIdx = 0;
    let lastMoveRipple = 0;
    const startTime = performance.now();

    const pushRipple = (clientX: number, clientY: number, strength: number) => {
      const nowSec = (performance.now() - startTime) / 1000;
      const nx = clientX / Math.max(window.innerWidth, 1);
      const ny = 1.0 - clientY / Math.max(window.innerHeight, 1);
      const base = rippleIdx * 4;
      ripples[base] = nx;
      ripples[base + 1] = ny;
      ripples[base + 2] = nowSec;
      ripples[base + 3] = strength;
      rippleIdx = (rippleIdx + 1) % 6;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.floor(window.innerWidth * dpr);
      const h = Math.floor(window.innerHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    const onPointerMove = (e: PointerEvent) => {
      pointer.tx = e.clientX / Math.max(window.innerWidth, 1);
      pointer.ty = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
      const now = performance.now();
      if (!prefersReduced && now - lastMoveRipple > 240) {
        lastMoveRipple = now;
        pushRipple(e.clientX, e.clientY, 0.45);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!prefersReduced) {
        pushRipple(e.clientX, e.clientY, 1.0);
      }
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    let rafId = 0;
    let lastTurbUpdate = 0;

    const render = (now: number) => {
      const elapsed = prefersReduced ? 1.5 : (now - startTime) / 1000;
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.uniform4fv(uRipples, ripples);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      // Gently oscillate SVG feTurbulence for real optical glass displacement on hero lens
      if (!prefersReduced && turbRef.current && now - lastTurbUpdate > 90) {
        lastTurbUpdate = now;
        const bfX = (0.011 + Math.sin(elapsed * 0.45) * 0.0025).toFixed(4);
        const bfY = (0.016 + Math.cos(elapsed * 0.38) * 0.003).toFixed(4);
        turbRef.current.setAttribute('baseFrequency', `${bfX} ${bfY}`);
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(render);
      }
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [prefersReduced]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden bg-[#11100F] pointer-events-none select-none"
    >
      {/* Shared SVG Optical Displacement Filters */}
      <svg className="absolute w-0 h-0" aria-hidden="true">
        <defs>
          <filter id="liquid-glass-refract" x="-20%" y="-20%" width="140%" height="140%">
            <feTurbulence
              ref={turbRef}
              type="fractalNoise"
              baseFrequency="0.011 0.016"
              numOctaves="2"
              seed="11"
              result="turbulence"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="turbulence"
              scale={prefersReduced ? 0 : 26}
              xChannelSelector="R"
              yChannelSelector="G"
              result="displaced"
            />
          </filter>

          <filter id="card-liquid-ripple" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              type="turbulence"
              baseFrequency="0.018 0.022"
              numOctaves="2"
              seed="5"
              result="cardNoise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="cardNoise"
              scale={prefersReduced ? 0 : 12}
              xChannelSelector="R"
              yChannelSelector="B"
            />
          </filter>
        </defs>
      </svg>

      {/* Real-time WebGL Liquid Glass & Champagne Refraction Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
      />

      {/* Fallback optical bronze-obsidian texture layer */}
      <div
        className="absolute inset-0 opacity-20 mix-blend-overlay"
        style={{
          backgroundImage:
            'linear-gradient(125deg, transparent 18%, rgba(232,214,181,0.45) 18.2%, transparent 18.5%, transparent 72%, rgba(143,112,75,0.45) 72.2%, transparent 72.5%)',
        }}
      />
    </div>
  );
}
