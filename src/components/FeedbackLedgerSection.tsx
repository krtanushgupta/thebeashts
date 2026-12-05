import React, { useMemo, useState } from 'react';
import { RotateCcw, Send, Smile, Meh, Frown, Star } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useTimeMachine } from '../context/TimeMachineContext.tsx';
import { casinoApi } from '../lib/api.ts';
import {
  calculateFeedbackSummary,
  decodeAndSortFeedback,
  encodeFeedbackInput,
} from '../lib/feedback.ts';
import type { PlayerProfile, RawFeedbackRecord } from '../types/casino.ts';
import { MagneticButton } from './MagneticButton.tsx';
import { PhysicsCard } from './PhysicsCard.tsx';

interface FeedbackLedgerSectionProps {
  rawRecords: RawFeedbackRecord[];
  player: PlayerProfile | null;
  onRecordsUpdated: (nextRecords: RawFeedbackRecord[]) => void;
  sectionIndexLabel?: string;
}

function AvatarWithFallback({ src, name }: { src: string | null; name: string }) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  if (!src || failed) {
    return (
      <div
        aria-label={`${name} avatar fallback`}
        className="w-11 h-11 rounded-full border border-[#E8D6B5]/35 bg-gradient-to-br from-[#292522] to-[#11100F] flex items-center justify-center font-display text-xs font-semibold text-[#E8D6B5] shrink-0"
      >
        {initials || 'BG'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${name} profile`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-11 h-11 rounded-full object-cover border border-[#E8D6B5]/35 shrink-0 bg-[#171513]"
    />
  );
}

export function FeedbackLedgerSection({
  rawRecords,
  player,
  onRecordsUpdated,
  sectionIndexLabel = '04. Guest Feedback Ledger',
}: FeedbackLedgerSectionProps) {
  const { era } = useTimeMachine();
  const prefersReduced = useReducedMotion();

  const decodedRecords = useMemo(() => decodeAndSortFeedback(rawRecords), [rawRecords]);
  const summary = useMemo(() => calculateFeedbackSummary(decodedRecords), [decodedRecords]);

  const [authorName, setAuthorName] = useState(player?.name || '');
  const [rating, setRating] = useState<number>(5);
  const [commentText, setCommentText] = useState('');
  const [reverseEncode, setReverseEncode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);

  const moodMeta =
    summary.mood === 'happy'
      ? { label: 'HAPPY', threshold: 'Average >= 4.0', Icon: Smile, accent: 'text-[#E8D6B5]' }
      : summary.mood === 'neutral'
        ? { label: 'NEUTRAL', threshold: '3.0 to 3.9', Icon: Meh, accent: 'text-[#D9C5A0]' }
        : { label: 'SAD', threshold: 'Average < 3.0', Icon: Frown, accent: 'text-[#E44235]' };

  const MoodIcon = moodMeta.Icon;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) {
      setError('Please enter a review comment before posting.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const avatarIdx = ((decodedRecords.length % 5) + 1) as 1 | 2 | 3 | 4 | 5;
      const rawEncoded = encodeFeedbackInput(
        rating,
        commentText,
        `/avatars/avatar-${avatarIdx}.svg`,
        reverseEncode,
      );
      const res = await casinoApi.submitFeedback(
        (authorName || player?.name || 'Fest Guest').trim(),
        rawEncoded,
      );
      onRecordsUpdated(res.records);
      setCommentText('');
      setReverseEncode(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetSample = async () => {
    setSubmitting(true);
    setError(null);
    try {
      const res = await casinoApi.resetFeedback();
      onRecordsUpdated(res.records);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset ledger.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="feedback-ledger"
      className="space-y-6"
      aria-labelledby="feedback-ledger-heading"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-[#A9B5BC]">
            {sectionIndexLabel}
          </p>
          <h2
            id="feedback-ledger-heading"
            className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-[#E8D6B5]"
          >
            Decoded Reviews &amp; Mascot Sentiment
          </h2>
        </div>

        <MagneticButton
          type="button"
          variant="secondary"
          size="sm"
          disabled={submitting}
          onClick={handleResetSample}
          data-mascot-hint="Restore the original five encoded guest reviews so you can re-verify the 3.8/5 Neutral baseline."
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset 5 Sample Reviews
        </MagneticButton>
      </div>

      {/* Average Rating + Distribution + Mascot Overall Mood + Review Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <PhysicsCard
          className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-6"
          tiltStrength={3.5}
          magneticStrength={2}
          accentGlow={summary.mood === 'sad' ? 'red' : 'champagne'}
          data-mascot-hint="This average is computed live from every Roman-numeral review—and directly drives my overall platform mood!"
        >
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-[#A9B5BC]">
                Live Platform Average
              </p>
              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="font-mono-num text-4xl sm:text-5xl font-bold text-[#E8D6B5]">
                  {summary.averageRating.toFixed(1)}
                </span>
                <span className="font-mono-num text-lg text-[#A9B5BC]">/ 5.0</span>
              </div>
              <div className="mt-2 flex items-center gap-1.5" aria-label={`Average ${summary.averageRating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((star) => {
                  const filled = star <= Math.round(summary.averageRating);
                  return (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        filled
                          ? 'fill-[#E8D6B5] text-[#E8D6B5]'
                          : 'text-[#A9B5BC]/35'
                      }`}
                    />
                  );
                })}
                <span className="ml-2 text-xs font-mono-num text-[#A9B5BC]">
                  {summary.totalReviews} {summary.totalReviews === 1 ? 'Review' : 'Reviews'}
                </span>
              </div>
            </div>

            <div
              className="rounded-xl border border-white/[0.14] bg-white/[0.04] px-4 py-3 min-w-[180px]"
              data-mascot-hint="My overall mood updates automatically: Happy at 4.0+, Neutral between 3.0 and 3.9, and Sad below 3.0."
            >
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#A9B5BC]">
                Barnaby Overall Mood
              </p>
              <div className={`mt-1.5 flex items-center gap-2 font-display text-lg font-semibold ${moodMeta.accent}`}>
                <MoodIcon className="w-5 h-5" />
                <span>{moodMeta.label}</span>
              </div>
              <p className="mt-0.5 text-[11px] font-mono-num text-[#A9B5BC]">
                Rule: {moodMeta.threshold}
              </p>
            </div>
          </div>

          {/* Custom-built CSS Rating Distribution Bar (no chart libraries) */}
          <div className="space-y-2 pt-4 border-t border-white/[0.09]">
            {([5, 4, 3, 2, 1] as const).map((starLevel) => {
              const count = summary.distribution[starLevel];
              const pct =
                summary.totalReviews > 0 ? Math.round((count / summary.totalReviews) * 100) : 0;
              return (
                <div key={starLevel} className="flex items-center gap-3 text-xs">
                  <span className="font-mono-num w-8 text-[#A9B5BC]">{starLevel}★</span>
                  <div className="flex-1 h-2 rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        starLevel >= 4
                          ? 'bg-[#E8D6B5]'
                          : starLevel === 3
                            ? 'bg-[#A9B5BC]'
                            : 'bg-[#E44235]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono-num w-6 text-right text-[#E8D6B5]">{count}</span>
                </div>
              );
            })}
          </div>
        </PhysicsCard>

        {/* Submit Encoded Review Form */}
        <PhysicsCard
          className="lg:col-span-5 p-6 sm:p-7"
          tiltStrength={3.5}
          magneticStrength={2}
          accentGlow="silver"
        >
          <form onSubmit={handleSubmit} className="space-y-4 h-full flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-[#A9B5BC]">
                  Add Entry
                </p>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#E8D6B5]">
                  Post Guest Feedback
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="feedback-author" className="block text-xs text-[#A9B5BC]">
                    Guest Name
                  </label>
                  <input
                    id="feedback-author"
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder={player?.name || 'Your name'}
                    data-mascot-hint="Enter the display name shown on your decoded feedback card."
                    className="w-full rounded-xl bg-black/35 border border-white/[0.15] px-3.5 py-2 text-sm text-[#E8D6B5] placeholder:text-[#A9B5BC]/50 focus:outline-none focus:border-[#E8D6B5]/55"
                  />
                </div>

                <div className="space-y-1">
                  <span className="block text-xs text-[#A9B5BC]">Roman Rating (I–V)</span>
                  <div
                    className="flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.12]"
                    data-mascot-hint="Select a Roman numeral rating out of V—it shifts the average and my overall mood live!"
                  >
                    {[
                      { num: 1, roman: 'I' },
                      { num: 2, roman: 'II' },
                      { num: 3, roman: 'III' },
                      { num: 4, roman: 'IV' },
                      { num: 5, roman: 'V' },
                    ].map((opt) => (
                      <button
                        key={opt.num}
                        type="button"
                        onClick={() => setRating(opt.num)}
                        aria-pressed={rating === opt.num}
                        className={`flex-1 py-1.5 rounded-lg font-mono-num text-xs font-semibold transition-colors cursor-pointer ${
                          rating === opt.num
                            ? 'bg-[#E8D6B5] text-[#11100F]'
                            : 'text-[#A9B5BC] hover:text-[#E8D6B5]'
                        }`}
                      >
                        {opt.roman}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="feedback-comment" className="block text-xs text-[#A9B5BC]">
                  Review Comment
                </label>
                <textarea
                  id="feedback-comment"
                  rows={2}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Share how the tables, liquid glass, or Madame Prism treated you..."
                  data-mascot-hint="Write your honest thoughts—I read every review and reply personally."
                  className="w-full rounded-xl bg-black/35 border border-white/[0.15] px-3.5 py-2 text-sm text-[#E8D6B5] placeholder:text-[#A9B5BC]/50 focus:outline-none focus:border-[#E8D6B5]/55 resize-none"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[#A9B5BC] cursor-pointer">
                <input
                  type="checkbox"
                  checked={reverseEncode}
                  onChange={(e) => setReverseEncode(e.target.checked)}
                  className="accent-[#E8D6B5]"
                />
                Store comment backwards to test mirror-script decoding
              </label>

              {error && (
                <p role="alert" className="text-xs text-[#E44235]">
                  {error}
                </p>
              )}
            </div>

            <MagneticButton
              type="submit"
              variant="primary"
              size="md"
              disabled={submitting}
              className="w-full"
            >
              <Send className="w-3.5 h-3.5" />
              {submitting ? 'Encoding & Posting...' : 'Publish to Feedback Ledger'}
            </MagneticButton>
          </form>
        </PhysicsCard>
      </div>

      {/* Decoded Review Cards (Sorted Newest First in IST) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {decodedRecords.map((item, idx) => {
          const isCardHovered = hoveredCardId === item.id;
          return (
            <motion.div
              key={item.id}
              layout
              initial={prefersReduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: Math.min(idx * 0.04, 0.2) }}
              onMouseEnter={() => setHoveredCardId(item.id)}
              onMouseLeave={() => setHoveredCardId((cur) => (cur === item.id ? null : cur))}
            >
              <PhysicsCard
                tiltStrength={4}
                magneticStrength={2}
                accentGlow={item.rating <= 2 ? 'red' : item.rating >= 4 ? 'champagne' : 'silver'}
                className="relative p-6 h-full flex flex-col justify-between gap-4 overflow-hidden"
              >
                {/* Subtle Liquid Distortion Aura on Review Card Hover (text remains crisp above it) */}
                {era === 'now' && !prefersReduced && (
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute -inset-4 transition-opacity duration-500 ${
                      isCardHovered ? 'opacity-40' : 'opacity-10'
                    }`}
                    style={{
                      filter: 'url(#card-liquid-ripple)',
                      background:
                        item.rating <= 2
                          ? 'radial-gradient(circle at 80% 20%, rgba(228,66,53,0.22), transparent 55%)'
                          : 'radial-gradient(circle at 80% 20%, rgba(232,214,181,0.22), transparent 55%)',
                    }}
                  />
                )}

                <div className="relative z-10 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <AvatarWithFallback src={item.photoUrl} name={item.authorName} />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#E8D6B5] truncate">
                          {item.authorName}
                        </p>
                        <p
                          className="text-xs font-mono-num text-[#A9B5BC] truncate"
                          data-mascot-hint="Converted from raw Unix seconds into Indian Standard Time (IST, UTC+5:30)."
                        >
                          {item.istDate}
                        </p>
                      </div>
                    </div>

                    {/* Roman Numeral -> 5 Star Rating */}
                    <div
                      className="text-right shrink-0"
                      data-mascot-hint={`Decoded from Roman numeral "${item.romanRating}" into ${item.rating} out of 5 stars.`}
                    >
                      <div className="flex items-center gap-0.5 justify-end">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3.5 h-3.5 ${
                              star <= item.rating
                                ? 'fill-[#E8D6B5] text-[#E8D6B5]'
                                : 'text-[#A9B5BC]/30'
                            }`}
                          />
                        ))}
                      </div>
                      <p className="mt-1 font-mono-num text-[11px] text-[#A9B5BC]">
                        {item.romanRating} · {item.rating}/5
                      </p>
                    </div>
                  </div>

                  {/* Decoded Comment */}
                  <div
                    className="space-y-1.5"
                    data-mascot-hint={
                      item.wasReversed
                        ? 'This guest note arrived backwards—I automatically reversed its characters while preserving punctuation and spaces.'
                        : 'Decoded directly from the structured rating;timestamp;photo;comment ledger.'
                    }
                  >
                    <p className="text-sm text-[#E8D6B5]/95 leading-relaxed">
                      &ldquo;{item.comment}&rdquo;
                    </p>
                    {item.wasReversed && (
                      <p className="text-[11px] text-[#A9B5BC]/80">
                        Mirror-script detected &amp; restored
                      </p>
                    )}
                  </div>
                </div>

                {/* Individual Mascot Reaction to this Specific Review */}
                <div
                  className="relative z-10 pt-3.5 border-t border-white/[0.09] space-y-1"
                  data-mascot-hint="That is my individual reaction to this specific review—kept separate from my overall mood."
                >
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[#A9B5BC]">
                    Barnaby&apos;s Take
                  </p>
                  <p className="text-xs text-[#D9C5A0] leading-relaxed">
                    {item.mascotReaction}
                  </p>
                </div>
              </PhysicsCard>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
