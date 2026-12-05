import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Coins,
  Mail,
  Phone,
  RotateCcw,
  Sparkles,
  User,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useMascot } from '../context/MascotContext.tsx';
import { useTimeMachine } from '../context/TimeMachineContext.tsx';
import { casinoApi } from '../lib/api.ts';
import {
  type FieldValidationError,
  getTodayIsoLocal,
  type RoastFieldName,
  validateVipReservationForm,
  type VipReservationValues,
} from '../lib/formValidation.ts';
import type { PlayerProfile } from '../types/casino.ts';
import { MagneticButton } from './MagneticButton.tsx';
import { PhysicsCard } from './PhysicsCard.tsx';

interface RoastMyFormSectionProps {
  player?: PlayerProfile | null;
  sectionIndexLabel?: string;
}

const INITIAL_VALUES = (player?: PlayerProfile | null): VipReservationValues => ({
  guestAlias: player?.name ?? '',
  email: player?.email ?? '',
  phone: '',
  startingChips: '500',
  visitDate: '',
});

export function RoastMyFormSection({
  player,
  sectionIndexLabel = '05. Roast My Form',
}: RoastMyFormSectionProps) {
  const prefersReduced = useReducedMotion();
  const { era } = useTimeMachine();
  const { notifyFormRoast } = useMascot();

  const [values, setValues] = useState<VipReservationValues>(() => INITIAL_VALUES(player));
  const [touched, setTouched] = useState<Partial<Record<RoastFieldName, boolean>>>({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<RoastFieldName, FieldValidationError>>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [sealHovered, setSealHovered] = useState(false);
  const [successReceipt, setSuccessReceipt] = useState<{
    passCode: string;
    guestAlias: string;
    startingChips: number;
    visitDate: string;
    compliment: string;
  } | null>(null);

  const lastRoastSigRef = useRef<string>('');
  const fieldRefs = useRef<Partial<Record<RoastFieldName, HTMLInputElement | null>>>({});

  const isLightEra = era === '1999' || era === '2010';
  const todayIso = useMemo(() => getTodayIsoLocal(), []);

  const orderedActiveErrors = useMemo(() => {
    const order: RoastFieldName[] = [
      'guestAlias',
      'email',
      'phone',
      'startingChips',
      'visitDate',
    ];
    return order
      .map((field) => fieldErrors[field])
      .filter((err): err is FieldValidationError => Boolean(err));
  }, [fieldErrors]);

  const handleFieldChange = (field: RoastFieldName, nextValue: string) => {
    const nextValues = { ...values, [field]: nextValue };
    setValues(nextValues);
    setSuccessReceipt(null);

    const prevError = fieldErrors[field];
    const shouldCheckField = hasSubmitted || Boolean(touched[field]);
    if (!shouldCheckField) return;

    const nextResult = validateVipReservationForm(nextValues, todayIso);
    const nextFieldError = nextResult.errors[field];

    // Update visible errors for all submitted/touched fields
    const visibleErrors: Partial<Record<RoastFieldName, FieldValidationError>> = {};
    (Object.keys(nextResult.errors) as RoastFieldName[]).forEach((key) => {
      if (hasSubmitted || touched[key] || key === field) {
        const err = nextResult.errors[key];
        if (err) visibleErrors[key] = err;
      }
    });
    setFieldErrors(visibleErrors);

    const nextVisibleList = (
      ['guestAlias', 'email', 'phone', 'startingChips', 'visitDate'] as RoastFieldName[]
    )
      .map((k) => visibleErrors[k])
      .filter((e): e is FieldValidationError => Boolean(e));

    // If this field was just fixed cleanly, update Barnaby's dialogue!
    if (prevError && !nextFieldError) {
      if (nextVisibleList.length > 0) {
        const nextErr = nextVisibleList[0];
        const sig = `${nextErr.field}:${nextErr.rule}`;
        lastRoastSigRef.current = sig;
        notifyFormRoast(
          'corrected',
          `Clean fix on ${prevError.label}! Next up: ${nextErr.roast} Fix: ${nextErr.correction}`,
        );
      } else {
        lastRoastSigRef.current = '';
        notifyFormRoast(
          'clear',
          'All inspected fields look sharp! Hit Submit VIP Pass when you are ready.',
        );
      }
      return;
    }

    // If field still fails and switched to a new prioritized roast, update without repeating
    if (nextVisibleList.length > 0) {
      const topErr = nextVisibleList[0];
      const sig = `${topErr.field}:${topErr.rule}`;
      if (lastRoastSigRef.current !== sig) {
        lastRoastSigRef.current = sig;
        notifyFormRoast('error', `${topErr.roast} Fix: ${topErr.correction}`);
      }
    }
  };

  const handleFieldBlur = (field: RoastFieldName) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const result = validateVipReservationForm(values, todayIso);
    const err = result.errors[field];
    setFieldErrors((prev) => {
      const copy = { ...prev };
      if (err) copy[field] = err;
      else delete copy[field];
      return copy;
    });

    if (err) {
      const sig = `${err.field}:${err.rule}`;
      if (lastRoastSigRef.current !== sig) {
        lastRoastSigRef.current = sig;
        notifyFormRoast('error', `${err.roast} Fix: ${err.correction}`);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);
    setSuccessReceipt(null);
    setTouched({
      guestAlias: true,
      email: true,
      phone: true,
      startingChips: true,
      visitDate: true,
    });

    const result = validateVipReservationForm(values, todayIso);
    setFieldErrors(result.errors);

    if (!result.valid) {
      const firstErr = result.orderedErrors[0];
      lastRoastSigRef.current = `${firstErr.field}:${firstErr.rule}`;
      notifyFormRoast('error', `${firstErr.roast} Fix: ${firstErr.correction}`);
      fieldRefs.current[firstErr.field]?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await casinoApi.submitVipReservation(values);
      lastRoastSigRef.current = '';
      setFieldErrors({});
      setSuccessReceipt({
        passCode: res.passCode,
        guestAlias: res.reservation.guestAlias,
        startingChips: res.reservation.startingChips,
        visitDate: res.reservation.visitDate,
        compliment: res.compliment,
      });
      notifyFormRoast('success', res.compliment);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'The house server rejected those inputs. Double-check every field.';
      notifyFormRoast('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setValues(INITIAL_VALUES(player));
    setTouched({});
    setHasSubmitted(false);
    setFieldErrors({});
    setSuccessReceipt(null);
    lastRoastSigRef.current = '';
  };

  const renderFieldFeedback = (field: RoastFieldName) => {
    const err = fieldErrors[field];
    if (err) {
      return (
        <div
          id={`${field}-error`}
          role="alert"
          className={`mt-1.5 rounded-xl border px-3 py-2 text-xs leading-relaxed ${
            isLightEra
              ? 'border-red-400 bg-red-50 text-red-900'
              : 'border-[#E44235]/40 bg-[#E44235]/12 text-[#FFDAD6]'
          }`}
        >
          <p className="font-medium flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-[#E44235] shrink-0" />
            <span>{err.roast}</span>
          </p>
          <p className="mt-0.5 opacity-85">Fix: {err.correction}</p>
        </div>
      );
    }

    if (hasSubmitted || touched[field]) {
      return (
        <p
          className={`mt-1.5 text-[11px] flex items-center gap-1.5 ${
            isLightEra ? 'text-emerald-700' : 'text-emerald-300/90'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Approved by Barnaby.</span>
        </p>
      );
    }

    return null;
  };

  const inputBaseClass = (hasErr: boolean) =>
    `w-full rounded-xl border px-4 py-2.5 text-sm focus:outline-none transition-colors ${
      isLightEra
        ? hasErr
          ? 'bg-white border-red-500 text-slate-950 placeholder:text-slate-400 focus:border-red-600'
          : 'bg-white border-slate-300 text-slate-950 placeholder:text-slate-400 focus:border-blue-600'
        : hasErr
          ? 'bg-[#11100F]/85 border-[#E44235]/70 text-[#E8D6B5] placeholder:text-[#A9B5BC]/45 focus:border-[#E44235]'
          : 'bg-[#11100F]/80 border-white/[0.16] text-[#E8D6B5] placeholder:text-[#A9B5BC]/45 focus:border-[#E8D6B5]/70'
    }`;

  return (
    <section id="roast-my-form" className="scroll-mt-16 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#A9B5BC]">
            {sectionIndexLabel}
          </p>
          <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#E8D6B5]">
            VIP Table Pass &amp; Roast Inspector
          </h2>
        </div>

        <p className="text-sm text-[#A9B5BC] max-w-md">
          Reserve a VIP salon pass. Submit messy or incomplete fields and Barnaby will smugly roast
          the input—plus tell you exactly how to fix it.
        </p>
      </div>

      <PhysicsCard className="p-6 sm:p-8" tiltStrength={3} magneticStrength={2}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Side: Interactive Form */}
          <form onSubmit={handleSubmit} noValidate className="lg:col-span-8 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 1. Guest Alias (Empty + Min/Max Length) */}
              <div className="space-y-1.5">
                <label
                  htmlFor="roast-alias"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#A9B5BC]"
                >
                  <User className="w-3.5 h-3.5 text-[#D9C5A0]" />
                  Guest Alias (3–28 chars)
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.guestAlias = el;
                  }}
                  id="roast-alias"
                  type="text"
                  value={values.guestAlias}
                  onChange={(e) => handleFieldChange('guestAlias', e.target.value)}
                  onBlur={() => handleFieldBlur('guestAlias')}
                  aria-invalid={Boolean(fieldErrors.guestAlias)}
                  aria-describedby={fieldErrors.guestAlias ? 'guestAlias-error' : undefined}
                  placeholder="VelvetAce"
                  data-mascot-hint="Enter a guest alias between 3 and 28 characters for your VIP table reservation."
                  className={inputBaseClass(Boolean(fieldErrors.guestAlias))}
                />
                {renderFieldFeedback('guestAlias')}
              </div>

              {/* 2. Email Address (Empty + Email Format) */}
              <div className="space-y-1.5">
                <label
                  htmlFor="roast-email"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#A9B5BC]"
                >
                  <Mail className="w-3.5 h-3.5 text-[#D9C5A0]" />
                  Contact Email
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.email = el;
                  }}
                  id="roast-email"
                  type="email"
                  value={values.email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  onBlur={() => handleFieldBlur('email')}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                  placeholder="guest@thebeashts.club"
                  data-mascot-hint="Provide a valid email format like name@example.com so we can dispatch your pass."
                  className={inputBaseClass(Boolean(fieldErrors.email))}
                />
                {renderFieldFeedback('email')}
              </div>

              {/* 3. Phone Number (Empty + Digit/Format Check) */}
              <div className="space-y-1.5">
                <label
                  htmlFor="roast-phone"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#A9B5BC]"
                >
                  <Phone className="w-3.5 h-3.5 text-[#D9C5A0]" />
                  VIP Hotline (10–15 digits)
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.phone = el;
                  }}
                  id="roast-phone"
                  type="tel"
                  value={values.phone}
                  onChange={(e) => handleFieldChange('phone', e.target.value)}
                  onBlur={() => handleFieldBlur('phone')}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  aria-describedby={fieldErrors.phone ? 'phone-error' : undefined}
                  placeholder="+1 555-019-2834"
                  data-mascot-hint="Enter a 10 to 15 digit phone number without letters."
                  className={inputBaseClass(Boolean(fieldErrors.phone))}
                />
                {renderFieldFeedback('phone')}
              </div>

              {/* 4. Opening Stake (Empty + Numeric Range 50–10,000) */}
              <div className="space-y-1.5">
                <label
                  htmlFor="roast-chips"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#A9B5BC]"
                >
                  <Coins className="w-3.5 h-3.5 text-[#D9C5A0]" />
                  Opening Stake (50–10,000)
                </label>
                <input
                  ref={(el) => {
                    fieldRefs.current.startingChips = el;
                  }}
                  id="roast-chips"
                  type="number"
                  min={50}
                  max={10000}
                  step={50}
                  value={values.startingChips}
                  onChange={(e) => handleFieldChange('startingChips', e.target.value)}
                  onBlur={() => handleFieldBlur('startingChips')}
                  aria-invalid={Boolean(fieldErrors.startingChips)}
                  aria-describedby={fieldErrors.startingChips ? 'startingChips-error' : undefined}
                  placeholder="500"
                  data-mascot-hint="Pick a whole-number opening chip stake between 50 and 10,000."
                  className={inputBaseClass(Boolean(fieldErrors.startingChips))}
                />
                {renderFieldFeedback('startingChips')}
              </div>
            </div>

            {/* 5. Reservation Date (Empty + Future Date Validation) */}
            <div className="space-y-1.5">
              <label
                htmlFor="roast-date"
                className="flex items-center gap-1.5 text-xs font-medium text-[#A9B5BC]"
              >
                <Calendar className="w-3.5 h-3.5 text-[#D9C5A0]" />
                Salon Reservation Date (Today or Future)
              </label>
              <input
                ref={(el) => {
                  fieldRefs.current.visitDate = el;
                }}
                id="roast-date"
                type="date"
                value={values.visitDate}
                onChange={(e) => handleFieldChange('visitDate', e.target.value)}
                onBlur={() => handleFieldBlur('visitDate')}
                aria-invalid={Boolean(fieldErrors.visitDate)}
                aria-describedby={fieldErrors.visitDate ? 'visitDate-error' : undefined}
                data-mascot-hint="Pick today or a future date. Past dates trigger Barnaby's time-traveller roast!"
                className={inputBaseClass(Boolean(fieldErrors.visitDate))}
              />
              {renderFieldFeedback('visitDate')}
            </div>

            {/* Submit & Reset Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <MagneticButton
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting}
              >
                {submitting ? 'Verifying with House...' : 'Submit VIP Pass'}
                <ArrowRight className="w-4 h-4" />
              </MagneticButton>

              <MagneticButton
                type="button"
                variant="secondary"
                size="lg"
                onClick={handleReset}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Form
              </MagneticButton>
            </div>

            {/* Genuine Success Receipt — strictly never rendered when validation fails */}
            {successReceipt && orderedActiveErrors.length === 0 && (
              <motion.div
                initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                role="status"
                className={`rounded-2xl border p-4 sm:p-5 space-y-2 ${
                  isLightEra
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                    : 'border-emerald-400/40 bg-emerald-500/12 text-[#ECFDF5]'
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    VIP Reservation Confirmed · {successReceipt.passCode}
                  </span>
                  <span className="font-mono-num text-xs opacity-80">
                    {successReceipt.startingChips.toLocaleString()} Chips
                  </span>
                </div>
                <p className="text-xs leading-relaxed opacity-90">
                  {successReceipt.compliment} Seated under{' '}
                  <strong>{successReceipt.guestAlias}</strong> for {successReceipt.visitDate}.
                </p>
              </motion.div>
            )}
          </form>

          {/* Right Side: Live Liquid-Glass Inspection Ledger */}
          <div className="lg:col-span-4 space-y-4">
            <div
              onPointerEnter={() => setSealHovered(true)}
              onPointerLeave={() => setSealHovered(false)}
              className="rounded-2xl glass-panel-subtle p-5 border border-[#E8D6B5]/20 space-y-4 relative overflow-hidden"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full opacity-40 transition-opacity duration-300"
                style={{
                  filter: !prefersReduced && sealHovered ? 'url(#liquid-glass-refract)' : undefined,
                  background:
                    'radial-gradient(circle, rgba(232,214,181,0.34), rgba(228,66,53,0.14) 55%, transparent 75%)',
                }}
              />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <p className="font-mono-num text-[11px] uppercase tracking-[0.16em] text-[#D9C5A0]">
                  Barnaby&apos;s Inspection Readout
                </p>
                <span className="font-mono-num text-xs text-[#A9B5BC]">
                  {orderedActiveErrors.length === 0
                    ? hasSubmitted
                      ? '0 Errors'
                      : 'Ready'
                    : `${orderedActiveErrors.length} Issue${orderedActiveErrors.length > 1 ? 's' : ''}`}
                </span>
              </div>

              {orderedActiveErrors.length > 0 ? (
                <div className="relative z-10 space-y-2.5">
                  <p className="text-xs text-[#A9B5BC]">
                    First priority roast delivered in Barnaby&apos;s speech bubble:
                  </p>
                  <div className="divide-y divide-white/[0.08]">
                    {orderedActiveErrors.map((err, idx) => (
                      <div key={err.field} className="py-2 first:pt-0 last:pb-0 text-xs">
                        <p className="font-medium text-[#E44235]">
                          {idx === 0 ? '★ ' : ''}
                          {err.label} ({err.rule.replace('_', ' ')})
                        </p>
                        <p className="text-[#A9B5BC] mt-0.5">{err.correction}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : successReceipt ? (
                <div className="relative z-10 text-xs text-[#A9B5BC] space-y-2">
                  <p className="text-[#E8D6B5] font-medium">
                    Mood shifted to HAPPY — zero validation errors!
                  </p>
                  <p>
                    All five rules passed both client inspection and server verification at{' '}
                    <span className="font-mono-num text-[#E8D6B5]">/api/vip-reservation</span>.
                  </p>
                </div>
              ) : (
                <div className="relative z-10 text-xs text-[#A9B5BC] space-y-2 leading-relaxed">
                  <p>
                    Validation runs across five independent checks: empty fields, alias length
                    (3–28), email format, phone digits (10–15), chip range (50–10,000), and future
                    date verification.
                  </p>
                  <p className="text-[#D9C5A0]/85">
                    Try submitting blank fields, an invalid email, or a past date to trigger
                    Barnaby&apos;s SMUG mood.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </PhysicsCard>
    </section>
  );
}
