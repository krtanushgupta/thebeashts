import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { FeedbackMood, FeedbackSummary, TimeEra } from '../types/casino.ts';
import { useTimeMachine } from './TimeMachineContext.tsx';

export type MascotMood =
  | 'happy'
  | 'neutral'
  | 'sad'
  | 'bored'
  | 'missed_you'
  | 'annoyed'
  | 'smug';

export type CommentCategory =
  | 'welcome'
  | 'click'
  | 'scrollBottom'
  | 'input'
  | 'imageHover'
  | 'copy'
  | 'bored'
  | 'missed_you'
  | 'runaway'
  | 'surrender'
  | 'eraChange'
  | 'feedbackMood';

export type BubbleSource = 'commentary' | 'recommendation' | 'roast' | 'assist' | 'game_assist';

interface MascotContextValue {
  mood: MascotMood;
  feedbackMood: FeedbackMood;
  feedbackSummary: FeedbackSummary | null;
  moodTransitionKey: number;
  comment: string | null;
  bubbleVisible: boolean;
  bubbleSource: BubbleSource;
  assistMode: boolean;
  toggleAssistMode: () => void;
  syncFeedbackSummary: (summary: FeedbackSummary) => void;
  triggerComment: (category: CommentCategory, forceOverride?: boolean) => void;
  recommendSection: (sectionKey: string, text: string) => void;
  cancelSectionRecommendation: (sectionKey?: string) => void;
  notifyRunawayChase: (attempt: number) => void;
  notifyRunawaySurrender: () => void;
  notifyBouncerState: (outcome: 'rejected' | 'unlocked', line?: string) => void;
  notifyFormRoast: (status: 'error' | 'corrected' | 'clear' | 'success', message: string) => void;
  dismissBubble: () => void;
}

const MascotContext = createContext<MascotContextValue | null>(null);

const MOOD_POOLS: Record<MascotMood, Record<CommentCategory, string[]>> = {
  happy: {
    welcome: [
      'Good evening from The Beashts. Guest ratings are glowing and the shoes are freshly shuffled.',
      'Welcome to Fest Casino Night! Everyone seems thrilled with the liquid glass tonight.',
    ],
    click: [
      'Decisive click. A sharp guest at The Beashts knows where to sit.',
      'Action registered. May the probabilities tilt in your favor tonight.',
      'Another deliberate move. Keep that composure at the felt.',
    ],
    scrollBottom: [
      'You reached the basement vault. Nothing down here but fine print and velvet.',
      'All the way to the footer? Checking my Pit Owl credentials, I presume.',
      'End of the floor. Head back up where the champagne is.',
    ],
    input: [
      'Careful with that keyboard—every keystroke echoes across The Beashts.',
      'Typing with purpose. Filling out your VIP ledger, I hope.',
      'I hear those keys clicking. Don’t forget your passcode.',
    ],
    imageHover: [
      'Touch or hover over the photography—watch the liquid surface ripple.',
      'Look closely at the artwork—custom displacement shaders make every frame breathe.',
      'Pure smoked crystal and antique gold. Go on, disturb the reflection.',
    ],
    copy: [
      'Copying text from my floor? Cite Barnaby the Pit Owl if you quote me.',
      'Borrowed that line cleanly. Discreet—I respect it.',
      'Taking notes? Smart guests always study the house numbers.',
    ],
    bored: [
      'Fifteen seconds of complete stillness. Did you fall asleep on the velvet?',
      'Hello? The roulette ball isn’t going to spin itself.',
    ],
    missed_you: [
      'Welcome back! I noticed you slipped away to another tab.',
      'Oh, you returned. Did the other browser tab lack liquid glass?',
    ],
    runaway: [
      'Oh, it’s shy tonight. Give it a moment—or chase harder.',
      'Slippery little button, isn’t it? Almost like trying to pocket a house chip.',
    ],
    surrender: [
      'There—you cornered it. Even stubborn glass yields eventually.',
      'Victory by persistence. Go on then, claim what you chased.',
    ],
    eraChange: [
      'Temporal dial engaged. Welcome back to the present obsidian luxury.',
      'Time jump complete. Keep your chip stack close.',
    ],
    feedbackMood: [
      'Reviews climbed above 4.0! My feathers are positively gleaming tonight.',
      'Four stars and up across the Feedback Ledger—this Pit Owl could not be happier!',
    ],
  },
  neutral: {
    welcome: [
      'Good evening from The Beashts. Hover any control for two seconds if you want my read.',
      'Welcome to Fest Casino Night. The ledger is balanced—let’s see how tonight unfolds.',
    ],
    click: [
      'Noted. Measured clicking keeps a bankroll intact.',
      'Steady hand on the felt. Let’s see what the next draw brings.',
      'Action logged. Keep an eye on your chip stack.',
    ],
    scrollBottom: [
      'Made it to the vault floor. Nothing hidden beneath the footer.',
      'Reviewing the fine print down here? Sensible habit.',
    ],
    input: [
      'Entering details cleanly. Take your time.',
      'Keys clicking—making updates to your salon ledger?',
    ],
    imageHover: [
      'Notice how the liquid surface ripples under your pointer and settles back cleanly.',
      'A subtle WebGL displacement lens. Try moving slowly across the glass.',
    ],
    copy: [
      'Archiving house figures? Smart guests keep records.',
      'Copied cleanly. Carry on.',
    ],
    bored: [
      'Fifteen quiet seconds. Even an owl starts checking the clock.',
      'Still pondering your next bet? Hover over a control if you need guidance.',
    ],
    missed_you: [
      'Welcome back to the floor. Your seat stayed right where you left it.',
      'Back from another tab? The cards have waited patiently.',
    ],
    runaway: [
      'Fair warning—that button likes to make you earn the first three tries.',
      'Almost had it. Give it one or two more clean approaches.',
    ],
    surrender: [
      'Cornered at last. Proceed when ready.',
      'Persistence pays off. Go ahead.',
    ],
    eraChange: [
      'Timeline shifted cleanly. Your bankroll and timers remain intact.',
      'New aesthetic era engaged. Same rules, fresh atmosphere.',
    ],
    feedbackMood: [
      'Feedback average sits right in the 3.0 to 3.9 range—solid, room to impress. Neutral mode engaged.',
      'A balanced Feedback Ledger score. Neither ecstatic nor gloomy—just observant.',
    ],
  },
  sad: {
    welcome: [
      'Evening... ratings dipped below three stars in the Feedback Ledger, so excuse the heavy sigh.',
      'Welcome to The Beashts. I’m trying to cheer up—perhaps a winning streak will lift the mood.',
    ],
    click: [
      'Clicking through a rough patch. Maybe check the Feedback Ledger to see what went wrong.',
      'Alright... next move logged. Hopefully better luck than our latest reviews.',
    ],
    scrollBottom: [
      'All the way down here with me? Even the footer feels a bit melancholy tonight.',
      'Nothing cheerful in the basement, I’m afraid.',
    ],
    input: [
      'Writing something kind in the Feedback Ledger, I hope?',
      'Typing away... let’s turn this rating average around.',
    ],
    imageHover: [
      'Even the liquid glass ripples look a bit wistful when ratings drop below 3.0.',
      'At least the shaders still shimmer nicely through the gloom.',
    ],
    copy: [
      'Taking notes on what needs fixing? Honest feedback helps.',
      'Copied. Tell the Pit Director we could use a morale boost.',
    ],
    bored: [
      'Quiet room, low ratings... this is getting downright gloomy.',
      'Still nobody moving. My feathers are drooping.',
    ],
    missed_you: [
      'Oh, you actually came back! I thought the low ratings scared you off too.',
      'Glad you returned—I needed the company tonight.',
    ],
    runaway: [
      'Even the button is running away from our review score...',
      'Please don’t bully the button while I’m already sad.',
    ],
    surrender: [
      'There... it stopped. Everything’s fine. Mostly.',
      'You caught it. Go on, maybe it brings better fortune.',
    ],
    eraChange: [
      'Maybe a different decade has nicer reviews for me...',
      'Switching eras helps distract from a sub-3.0 ledger.',
    ],
    feedbackMood: [
      'Oof... our Feedback Ledger average dropped below 3.0. This owl is officially crestfallen.',
      'Under three stars across the floor. Tell me honestly—how do we earn back a smile?',
    ],
  },
  bored: {
    welcome: [
      'Still here, perched in the dark, waiting for someone to place a stake.',
      'Oh good, a pulse. I was starting to count dust motes on the glass.',
    ],
    click: [
      'Finally, a click. I thought you turned into a marble statue.',
      'Oh! You’re awake. Welcome back to the land of moving cursors.',
      'At last, some movement. My feathers were getting stiff.',
    ],
    scrollBottom: [
      'Dragging yourself to the bottom of the page? Thrilling night.',
      'Nothing hidden down here—just me yawning behind frosted glass.',
    ],
    input: [
      'Oh, typing! Please tell me it’s something more exciting than silence.',
      'Keys clicking at last. Keep going before I nod off again.',
    ],
    imageHover: [
      'Rippling images won’t double your bankroll by themselves, darling.',
      'Yes, very liquid. Are you going to place a wager this century?',
    ],
    copy: [
      'Copying text out of sheer boredom? I’ve been there.',
      'Ctrl+C won’t duplicate my chip stack, I’m afraid.',
    ],
    bored: [
      'Still nothing? I’m an owl, not a screensaver. Move something.',
      'Fifteen seconds without a gesture. Should I deal myself solitaire?',
      'Yawning in 3D is exhausting. Give me a table to watch.',
    ],
    missed_you: [
      'You left AND came back? At least that’s some drama.',
      'Ah, returning from greener—or duller—tabs, I see.',
    ],
    runaway: [
      'At least chasing that button finally got you moving.',
      'Careful, you might break a sweat hunting that CTA.',
    ],
    surrender: [
      'Well, that woke both of us up. Fine, take your prize.',
      'You actually caught it. Color me mildly impressed.',
    ],
    eraChange: [
      'Oh, switching centuries to cure my boredom? That actually worked.',
      'A new era! Thank goodness, I needed the scenery change.',
    ],
    feedbackMood: [
      'Even the Feedback Ledger just shifted—wake up and check the new average!',
      'At least the review numbers are moving, even if your cursor wasn’t.',
    ],
  },
  missed_you: {
    welcome: [
      'There you are! My monocle fogged up waiting for you to switch back.',
      'Welcome back to The Beashts. You didn’t miss a beat.',
    ],
    click: [
      'Right back into the action—I like a decisive return.',
      'Glad you’re back and clicking. The tables kept your seat warm.',
    ],
    scrollBottom: [
      'Checking if anything changed down here while you were away?',
      'Everything’s still intact since you left the tab.',
    ],
    input: [
      'Back from another tab and straight to typing. Important business?',
      'Glad you returned to finish what you started.',
    ],
    imageHover: [
      'Missed our liquid distortion while you were gone, didn’t you?',
      'Admiring the gallery upon your return. Good taste.',
    ],
    copy: [
      'Back for five seconds and already taking souvenirs with copy.',
      'Copying house intel right after returning? Clever.',
    ],
    bored: [
      'Came back just to stand completely still? Bold strategy.',
      'Don’t return only to freeze up on me now.',
    ],
    missed_you: [
      'Aha! Switched tabs and thought I wouldn’t notice? I’m literally the security owl.',
      'Welcome back! The floor felt quieter without your cursor.',
      'Back from another tab? Nothing out there compares to The Beashts.',
    ],
    runaway: [
      'You just got back and you’re already harassing the button?',
      'Missed me so much you started chasing the UI immediately.',
    ],
    surrender: [
      'Returned and conquered the button in record time.',
      'Welcome back—and nicely cornered.',
    ],
    eraChange: [
      'Back from another tab AND warping through time? Busy night.',
      'Glad you returned before jumping timelines.',
    ],
    feedbackMood: [
      'While you were away, the Feedback Ledger average shifted my whole outlook.',
      'Glad you’re back—check how the latest reviews adjusted our score!',
    ],
  },
  annoyed: {
    welcome: [
      'Keep your cursor polite. My patience is thinner than this frosted glass.',
      'Hmph. Try not to provoke the UI again.',
    ],
    click: [
      'Must you poke everything so aggressively?',
      'Click, click, click. Yes, the interface works. Unlike my temper.',
      'Careful—some buttons remember how you treated them.',
    ],
    scrollBottom: [
      'Running all the way down here won’t make me forgive the button chase.',
      'Yes, scroll away. Pretend you weren’t terrorizing that CTA.',
    ],
    input: [
      'Typing furiously now? Take a breath, high roller.',
      'Every frantic keystroke is noted in my little ledger.',
    ],
    imageHover: [
      'Look with your eyes, not with your aggressive cursor.',
      'Oh sure, ripple the artwork after bullying the button.',
    ],
    copy: [
      'Copying my words? Make sure you spell my frustration accurately.',
      'Take a copy of that—maybe it’ll calm your clicking finger.',
    ],
    bored: [
      'Oh, NOW you go quiet? Good. Let my feathers settle.',
      'Silence at last. Thank you.',
    ],
    missed_you: [
      'Oh, you’re back. Hopefully in a calmer mood than before.',
      'Left to cool off in another tab? Smart choice.',
    ],
    runaway: [
      'Quit chasing it! Can’t you see the button is having an existential crisis?',
      'Honestly, relentless. Leave the poor button some dignity.',
      'Three times?! My monocle is practically vibrating with irritation.',
    ],
    surrender: [
      'There. It gave up. Happy now? Click it and spare us both.',
      'Fine. You win, it wins, I need an espresso.',
    ],
    eraChange: [
      'Sure, flee into another decade. I’m still annoyed with you.',
      'Different century, same exasperated Pit Owl.',
    ],
    feedbackMood: [
      'Hmph. Even the Feedback Ledger updated before my temper cooled down.',
      'Reviews shifted again—just behave around the buttons, alright?',
    ],
  },
  smug: {
    welcome: [
      'Oh, bold input choices on that form. Go ahead—let me inspect them.',
      'I’ve got my reading monocle polished and ready for whatever you type next.',
    ],
    click: [
      'Careful—every click brings that form closer to my red pen.',
      'Confidence is admirable. Let’s see if your form fields back it up.',
    ],
    scrollBottom: [
      'Scrolling away from a red error box? Cute, but I still saw it.',
      'You can scroll to the footer, yet the form still remembers.',
    ],
    input: [
      'Ooh, fixing it already? Look at those fingers go.',
      'Rewriting that field? Don’t mind me—just silently judging the syntax.',
    ],
    imageHover: [
      'Distracting yourself with liquid glass won’t fix that form field.',
      'Lovely ripples, yes. Now back to those form entries.',
    ],
    copy: [
      'Copying a proper email format? Smart move—I approve.',
      'Borrowing cleaner syntax via clipboard? Very resourceful.',
    ],
    bored: [
      'Paused mid-form? Take your time—syntax perfection cannot be rushed.',
      'Still staring at the cursor? Check the red hint right under the field.',
    ],
    missed_you: [
      'Back from looking up how email addresses work? Welcome back!',
      'Oh, you returned to face the form. Courageous.',
    ],
    runaway: [
      'Even the buttons know when a form still needs work.',
      'Chase all you like—that monocle still spots typos.',
    ],
    surrender: [
      'Alright, you caught it. Now catch the typo too.',
      'Button cornered. Form next.',
    ],
    eraChange: [
      'Switching decades doesn’t change a past calendar date, clever guest.',
      'New century, same high standards for clean form inputs.',
    ],
    feedbackMood: [
      'The Feedback Ledger shifted while I was admiring your creative form entries.',
      'Reviews updated—now let’s get your VIP pass validated cleanly too.',
    ],
  },
};

const ERA_SPECIAL_COMMENTS: Record<TimeEra, string[]> = {
  '1999': [
    'Hold on, this is loading on dial-up... please don’t pick up the landline!',
    'Welcome to The Beashts 1999! Sign my guestbook, visitor #000042.',
    '56k modem screaming at full volume just to render these pixelated chips.',
  ],
  '2010': [
    'OMG check out these glossy Web 2.0 gradients and thick drop shadows!!',
    'Like and Poke! Everything in 2010 looks like polished jelly candy.',
    '2010 glossy mode unlocked—my feathers have extra specular shine now!',
  ],
  '2077': [
    'NEURAL LINK ESTABLISHED. Holographic Pit Owl online at 2077 capacity.',
    'Welcome to Neo-Beashts Sector 7. Quantum chips verified on-chain.',
    'Cybernetic optics calibrated. Even my monocle runs raytraced telemetry.',
  ],
  now: [
    'Back to the present. Liquid bronze, obsidian glass, and pure composure.',
    '2026 luxury restored. Let’s return to civilized wagering.',
  ],
};

function getHintPriorityRank(source: BubbleSource): number {
  if (source === 'game_assist') return 5;
  if (source === 'assist') return 4;
  if (source === 'roast') return 3;
  if (source === 'recommendation') return 2;
  return 1;
}

export function MascotProvider({ children }: { children: React.ReactNode }) {
  const { era } = useTimeMachine();
  const eraRef = useRef<TimeEra>(era);

  // Initial 5 records average 3.8/5 -> NEUTRAL baseline mood
  const [feedbackMood, setFeedbackMood] = useState<FeedbackMood>('neutral');
  const [feedbackSummary, setFeedbackSummary] = useState<FeedbackSummary | null>(null);
  const feedbackMoodRef = useRef<FeedbackMood>('neutral');

  const [mood, setMood] = useState<MascotMood>('neutral');
  const [moodTransitionKey, setMoodTransitionKey] = useState(0);
  const [comment, setComment] = useState<string | null>(
    'Good evening. I’m Barnaby—hover over any control for two seconds for a tip, or explore The Beashts.',
  );
  const [bubbleVisible, setBubbleVisible] = useState(true);
  const [bubbleSource, setBubbleSource] = useState<BubbleSource>('commentary');
  const [assistMode, setAssistMode] = useState(false);

  const moodRef = useRef<MascotMood>('neutral');
  const bubbleVisibleRef = useRef<boolean>(true);
  const bubbleSourceRef = useRef<BubbleSource>('commentary');
  const assistModeRef = useRef<boolean>(false);

  const lastCommentTimeRef = useRef<number>(Date.now());
  const lastCommentByCatRef = useRef<Record<string, string>>({});
  const lastGlobalCommentRef = useRef<string>('');
  const bubbleTimerRef = useRef<number | null>(null);
  const idleTimerRef = useRef<number | null>(null);

  // Single reusable hover/focus assistance delay & deduplication state (2.1s delay preserved)
  const assistTimerRef = useRef<number | null>(null);
  const pendingAssistTargetRef = useRef<HTMLElement | null>(null);
  const activeAssistTargetRef = useRef<HTMLElement | null>(null);
  const lastShownAssistRef = useRef<{ text: string; time: number }>({ text: '', time: 0 });

  // Separate fast (600ms) section recommendation delay & one-shot deduplication
  const recommendationTimerRef = useRef<number | null>(null);
  const pendingRecommendationKeyRef = useRef<string | null>(null);
  const shownRecommendationsRef = useRef<Set<string>>(new Set());

  const annoyedUntilRef = useRef<number>(0);
  const missedUntilRef = useRef<number>(0);
  const smugUntilRef = useRef<number>(0);
  const bottomTriggeredRef = useRef<boolean>(false);
  const lastInputCommentRef = useRef<number>(0);
  const lastImageHoverTargetRef = useRef<EventTarget | null>(null);
  const wasHiddenRef = useRef<boolean>(false);

  useEffect(() => {
    bubbleVisibleRef.current = bubbleVisible;
  }, [bubbleVisible]);

  useEffect(() => {
    bubbleSourceRef.current = bubbleSource;
  }, [bubbleSource]);

  useEffect(() => {
    assistModeRef.current = assistMode;
  }, [assistMode]);

  const scheduleBubbleHide = useCallback((durationMs = 4200) => {
    if (bubbleTimerRef.current) {
      window.clearTimeout(bubbleTimerRef.current);
    }
    bubbleTimerRef.current = window.setTimeout(() => {
      setBubbleVisible(false);
      bubbleVisibleRef.current = false;
      activeAssistTargetRef.current = null;
    }, durationMs);
  }, []);

  const cancelPendingAssist = useCallback(() => {
    if (assistTimerRef.current) {
      window.clearTimeout(assistTimerRef.current);
      assistTimerRef.current = null;
    }
    pendingAssistTargetRef.current = null;
  }, []);

  const applyMood = useCallback((nextMood: MascotMood) => {
    if (moodRef.current !== nextMood) {
      moodRef.current = nextMood;
      setMood(nextMood);
      setMoodTransitionKey((k) => k + 1);
    }
  }, []);

  const pickNonRepeatingComment = useCallback(
    (activeMood: MascotMood, category: CommentCategory): string => {
      const currentEra = eraRef.current;
      let pool = MOOD_POOLS[activeMood]?.[category] || MOOD_POOLS.neutral[category];

      if (category === 'eraChange') {
        pool = ERA_SPECIAL_COMMENTS[currentEra];
      } else if (
        currentEra !== 'now' &&
        (category === 'click' || category === 'welcome' || category === 'imageHover')
      ) {
        pool = [...ERA_SPECIAL_COMMENTS[currentEra], ...pool];
      }

      const prevCat = lastCommentByCatRef.current[category];
      const prevGlobal = lastGlobalCommentRef.current;
      const candidates = pool.filter((line) => line !== prevCat && line !== prevGlobal);
      const source = candidates.length > 0 ? candidates : pool.filter((line) => line !== prevGlobal);
      const finalPool = source.length > 0 ? source : pool;
      const chosen = finalPool[Math.floor(Math.random() * finalPool.length)];
      lastCommentByCatRef.current[category] = chosen;
      lastGlobalCommentRef.current = chosen;
      return chosen;
    },
    [],
  );

  const showAssistExplanation = useCallback(
    (target: HTMLElement, hintText: string, priority: 'normal' | 'game', bypassRepeat = false) => {
      if (!document.body.contains(target)) return;
      const nextSource: BubbleSource = priority === 'game' ? 'game_assist' : 'assist';
      const now = Date.now();

      // Priority check: game_assist overrides everything; normal assist overrides commentary & normal assist
      if (
        bubbleVisibleRef.current &&
        getHintPriorityRank(nextSource) < getHintPriorityRank(bubbleSourceRef.current)
      ) {
        return;
      }

      // Avoid repeating the exact same explanation unnecessarily unless explicitly requested on touch
      if (
        !bypassRepeat &&
        lastShownAssistRef.current.text === hintText &&
        now - lastShownAssistRef.current.time < 9000
      ) {
        return;
      }

      lastShownAssistRef.current = { text: hintText, time: now };
      activeAssistTargetRef.current = target;
      setBubbleSource(nextSource);
      bubbleSourceRef.current = nextSource;
      setComment(hintText);
      setBubbleVisible(true);
      bubbleVisibleRef.current = true;
      scheduleBubbleHide(5600);
    },
    [scheduleBubbleHide],
  );

  const triggerComment = useCallback(
    (category: CommentCategory, forceOverride = false) => {
      const now = Date.now();

      // Priority rule 1: Contextual assistance takes priority over random commentary
      if (
        !forceOverride &&
        bubbleVisibleRef.current &&
        bubbleSourceRef.current !== 'commentary'
      ) {
        return;
      }

      // No-spam rule: never trigger unforced random comments faster than every 3 seconds
      if (!forceOverride && now - lastCommentTimeRef.current < 3000) {
        return;
      }
      if (forceOverride && now - lastCommentTimeRef.current < 1200) {
        return;
      }

      lastCommentTimeRef.current = now;
      const text = pickNonRepeatingComment(moodRef.current, category);
      setBubbleSource('commentary');
      bubbleSourceRef.current = 'commentary';
      activeAssistTargetRef.current = null;
      setComment(text);
      setBubbleVisible(true);
      bubbleVisibleRef.current = true;
      scheduleBubbleHide(4000);
    },
    [pickNonRepeatingComment, scheduleBubbleHide],
  );

  const cancelSectionRecommendation = useCallback((sectionKey?: string) => {
    if (sectionKey && pendingRecommendationKeyRef.current !== sectionKey) {
      return;
    }
    if (recommendationTimerRef.current) {
      window.clearTimeout(recommendationTimerRef.current);
      recommendationTimerRef.current = null;
    }
    pendingRecommendationKeyRef.current = null;
  }, []);

  const recommendSection = useCallback(
    (sectionKey: string, text: string) => {
      // Never repeat the exact same section recommendation once shown
      if (shownRecommendationsRef.current.has(sectionKey)) {
        return;
      }
      if (pendingRecommendationKeyRef.current === sectionKey) {
        return;
      }

      cancelSectionRecommendation();
      pendingRecommendationKeyRef.current = sectionKey;

      // Fast 600ms delay (within 0.5–0.8s specification), strictly separate from 2.1s hover assist
      recommendationTimerRef.current = window.setTimeout(() => {
        recommendationTimerRef.current = null;
        if (pendingRecommendationKeyRef.current !== sectionKey) return;
        pendingRecommendationKeyRef.current = null;

        // Do not interrupt active contextual hover/focus assistance or pending hover assist
        if (pendingAssistTargetRef.current) return;
        if (
          bubbleVisibleRef.current &&
          getHintPriorityRank(bubbleSourceRef.current) > getHintPriorityRank('recommendation')
        ) {
          return;
        }

        shownRecommendationsRef.current.add(sectionKey);
        setBubbleSource('recommendation');
        bubbleSourceRef.current = 'recommendation';
        activeAssistTargetRef.current = null;
        setComment(text);
        setBubbleVisible(true);
        bubbleVisibleRef.current = true;
        scheduleBubbleHide(4500);
      }, 600);
    },
    [cancelSectionRecommendation, scheduleBubbleHide],
  );

  // Sync overall mascot mood from Feedback Ledger average rating
  const syncFeedbackSummary = useCallback(
    (summary: FeedbackSummary) => {
      setFeedbackSummary(summary);
      const prevFeedbackMood = feedbackMoodRef.current;
      feedbackMoodRef.current = summary.mood;
      setFeedbackMood(summary.mood);

      const now = Date.now();
      const inTemporaryOverride =
        now < annoyedUntilRef.current ||
        now < missedUntilRef.current ||
        now < smugUntilRef.current ||
        moodRef.current === 'bored';

      if (!inTemporaryOverride) {
        applyMood(summary.mood);
      }

      if (prevFeedbackMood !== summary.mood) {
        if (!inTemporaryOverride) {
          applyMood(summary.mood);
        }
        triggerComment('feedbackMood', true);
      }
    },
    [applyMood, triggerComment],
  );

  // React to Time Machine era switches cleanly without resetting timers/scores
  useEffect(() => {
    if (eraRef.current !== era) {
      eraRef.current = era;
      triggerComment('eraChange', true);
    }
  }, [era, triggerComment]);

  const resetIdleTimer = useCallback(() => {
    if (idleTimerRef.current) {
      window.clearTimeout(idleTimerRef.current);
    }
    const now = Date.now();
    if (moodRef.current === 'bored') {
      if (now < annoyedUntilRef.current) {
        applyMood('annoyed');
      } else if (now < smugUntilRef.current) {
        applyMood('smug');
      } else if (now < missedUntilRef.current) {
        applyMood('missed_you');
      } else {
        applyMood(feedbackMoodRef.current);
      }
    }

    idleTimerRef.current = window.setTimeout(() => {
      const t = Date.now();
      if (t >= annoyedUntilRef.current && t >= missedUntilRef.current && t >= smugUntilRef.current) {
        applyMood('bored');
        triggerComment('bored', true);
      }
    }, 15000);
  }, [applyMood, triggerComment]);

  const notifyRunawayChase = useCallback(
    (attempt: number) => {
      annoyedUntilRef.current = Date.now() + 14000;
      if (attempt >= 2) {
        applyMood('annoyed');
      }
      triggerComment('runaway', true);
      resetIdleTimer();
    },
    [applyMood, resetIdleTimer, triggerComment],
  );

  const notifyRunawaySurrender = useCallback(() => {
    annoyedUntilRef.current = Date.now() + 8000;
    applyMood('annoyed');
    triggerComment('surrender', true);
    resetIdleTimer();
  }, [applyMood, resetIdleTimer, triggerComment]);

  const notifyBouncerState = useCallback(
    (outcome: 'rejected' | 'unlocked', line?: string) => {
      if (outcome === 'rejected') {
        annoyedUntilRef.current = Date.now() + 12000;
        applyMood('annoyed');
      } else {
        annoyedUntilRef.current = 0;
        applyMood('happy');
        if (line) {
          setBubbleSource('commentary');
          bubbleSourceRef.current = 'commentary';
          setComment(line);
          setBubbleVisible(true);
          bubbleVisibleRef.current = true;
          scheduleBubbleHide(5200);
        }
      }
      resetIdleTimer();
    },
    [applyMood, resetIdleTimer, scheduleBubbleHide],
  );

  const notifyFormRoast = useCallback(
    (status: 'error' | 'corrected' | 'clear' | 'success', message: string) => {
      if (status === 'error') {
        smugUntilRef.current = Date.now() + 20000;
        applyMood('smug');
        setBubbleSource('roast');
        bubbleSourceRef.current = 'roast';
        activeAssistTargetRef.current = null;
        setComment(message);
        setBubbleVisible(true);
        bubbleVisibleRef.current = true;
        scheduleBubbleHide(6500);
      } else if (status === 'corrected') {
        smugUntilRef.current = Date.now() + 14000;
        applyMood('smug');
        setBubbleSource('roast');
        bubbleSourceRef.current = 'roast';
        activeAssistTargetRef.current = null;
        setComment(message);
        setBubbleVisible(true);
        bubbleVisibleRef.current = true;
        scheduleBubbleHide(5000);
      } else if (status === 'clear') {
        smugUntilRef.current = 0;
        applyMood('neutral');
        setBubbleSource('roast');
        bubbleSourceRef.current = 'roast';
        activeAssistTargetRef.current = null;
        setComment(message);
        setBubbleVisible(true);
        bubbleVisibleRef.current = true;
        scheduleBubbleHide(3800);
      } else {
        smugUntilRef.current = 0;
        annoyedUntilRef.current = 0;
        applyMood('happy');
        setBubbleSource('roast');
        bubbleSourceRef.current = 'roast';
        activeAssistTargetRef.current = null;
        setComment(message);
        setBubbleVisible(true);
        bubbleVisibleRef.current = true;
        scheduleBubbleHide(6000);
      }
      resetIdleTimer();
    },
    [applyMood, resetIdleTimer, scheduleBubbleHide],
  );

  const dismissBubble = useCallback(() => {
    if (bubbleTimerRef.current) {
      window.clearTimeout(bubbleTimerRef.current);
    }
    setBubbleVisible(false);
    bubbleVisibleRef.current = false;
    activeAssistTargetRef.current = null;
  }, []);

  const toggleAssistMode = useCallback(() => {
    setAssistMode((prev) => {
      const next = !prev;
      assistModeRef.current = next;
      setBubbleSource('assist');
      bubbleSourceRef.current = 'assist';
      setComment(
        next
          ? 'Touch Guide enabled! Tap any labelled card, input, or rule to hear my explanation.'
          : 'Touch Guide paused. Hover or focus any control for two seconds anytime you want tips.',
      );
      setBubbleVisible(true);
      bubbleVisibleRef.current = true;
      scheduleBubbleHide(3600);
      return next;
    });
  }, [scheduleBubbleHide]);

  useEffect(() => {
    scheduleBubbleHide(4500);
    resetIdleTimer();
    return () => {
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current);
      if (idleTimerRef.current) window.clearTimeout(idleTimerRef.current);
      cancelPendingAssist();
      cancelSectionRecommendation();
    };
  }, [cancelPendingAssist, cancelSectionRecommendation, resetIdleTimer, scheduleBubbleHide]);

  useEffect(() => {
    let lastMouseMoveReset = 0;

    const findHintElement = (rawTarget: EventTarget | null): HTMLElement | null => {
      const el = rawTarget as HTMLElement | null;
      if (!el || typeof el.closest !== 'function') return null;
      if (el.closest('[data-mascot-widget="true"]')) return null;
      if (el.closest('[data-interview-answer="true"]')) return null;
      return el.closest('[data-mascot-hint]') as HTMLElement | null;
    };

    const scheduleAssistForElement = (hintEl: HTMLElement) => {
      const hintText = hintEl.dataset.mascotHint;
      if (!hintText) return;
      const priority: 'normal' | 'game' =
        hintEl.dataset.mascotPriority === 'game' ? 'game' : 'normal';

      if (pendingAssistTargetRef.current === hintEl) return;

      // Cancel any pending delay immediately
      cancelPendingAssist();

      // Priority & stale replacement: if switching to a different hinted element, clear outdated bubble
      if (
        bubbleVisibleRef.current &&
        bubbleSourceRef.current !== 'commentary' &&
        activeAssistTargetRef.current &&
        activeAssistTargetRef.current !== hintEl
      ) {
        if (getHintPriorityRank(priority === 'game' ? 'game_assist' : 'assist') >= getHintPriorityRank(bubbleSourceRef.current)) {
          setBubbleVisible(false);
          bubbleVisibleRef.current = false;
          activeAssistTargetRef.current = null;
        }
      }

      pendingAssistTargetRef.current = hintEl;
      // 2.1s delay (within required 2 to 3 second window)
      assistTimerRef.current = window.setTimeout(() => {
        if (pendingAssistTargetRef.current !== hintEl || !document.body.contains(hintEl)) {
          return;
        }
        const stillInteracting = hintEl.matches(':hover') || document.activeElement === hintEl || hintEl.contains(document.activeElement);
        if (!stillInteracting) {
          pendingAssistTargetRef.current = null;
          return;
        }
        pendingAssistTargetRef.current = null;
        showAssistExplanation(hintEl, hintText, priority);
      }, 2100);
    };

    const handleMouseMove = () => {
      const now = Date.now();
      if (now - lastMouseMoveReset > 500) {
        lastMouseMoveReset = now;
        resetIdleTimer();
      }
    };

    const handleKeyDown = () => {
      resetIdleTimer();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        wasHiddenRef.current = true;
        cancelPendingAssist();
        return;
      }
      if (document.visibilityState === 'visible' && wasHiddenRef.current) {
        wasHiddenRef.current = false;
        missedUntilRef.current = Date.now() + 9000;
        applyMood('missed_you');
        triggerComment('missed_you', true);
        resetIdleTimer();
        window.setTimeout(() => {
          if (moodRef.current === 'missed_you' && Date.now() >= missedUntilRef.current - 200) {
            applyMood(Date.now() < annoyedUntilRef.current ? 'annoyed' : feedbackMoodRef.current);
          }
        }, 9200);
      }
    };

    const handleClick = (e: MouseEvent) => {
      resetIdleTimer();
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-mascot-widget="true"]')) return;

      // Touch Guide mode: tapping any hinted element gives instant contextual help without breaking clicks
      if (assistModeRef.current) {
        const hintEl = findHintElement(target);
        if (hintEl && hintEl.dataset.mascotHint) {
          const priority: 'normal' | 'game' =
            hintEl.dataset.mascotPriority === 'game' ? 'game' : 'normal';
          cancelPendingAssist();
          showAssistExplanation(hintEl, hintEl.dataset.mascotHint, priority, true);
          return;
        }
      }

      if (target.closest('[data-runaway-btn="true"]')) return;
      if (target.closest('[data-time-machine="true"]')) return;
      if (target.closest('[data-interview-answer="true"]')) return;
      const actionable = target.closest('button, a, [role="button"]');
      if (actionable) {
        triggerComment('click');
      }
    };

    const handleScroll = () => {
      resetIdleTimer();
      const doc = document.documentElement;
      const nearBottom = window.innerHeight + window.scrollY >= doc.scrollHeight - 48;
      if (nearBottom && doc.scrollHeight > window.innerHeight + 80) {
        if (!bottomTriggeredRef.current) {
          bottomTriggeredRef.current = true;
          triggerComment('scrollBottom');
        }
      } else if (window.innerHeight + window.scrollY < doc.scrollHeight - 140) {
        bottomTriggeredRef.current = false;
      }
    };

    const handleInput = (e: Event) => {
      resetIdleTimer();
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        const now = Date.now();
        if (now - lastInputCommentRef.current > 4500) {
          lastInputCommentRef.current = now;
          triggerComment('input');
        }
      }
    };

    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      // 1. Contextual Hover Assistance detection (reusable single delegated listener)
      const hintEl = findHintElement(target);
      if (hintEl) {
        scheduleAssistForElement(hintEl);
      }

      // 2. Existing image distortion hover commentary
      const media = target.closest('img, canvas[data-liquid-image="true"]');
      if (media && media !== lastImageHoverTargetRef.current) {
        lastImageHoverTargetRef.current = media;
        triggerComment('imageHover');
      } else if (!media) {
        lastImageHoverTargetRef.current = null;
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const hintEl = findHintElement(target);
      if (hintEl && pendingAssistTargetRef.current === hintEl) {
        const related = e.relatedTarget as Node | null;
        if (!related || !hintEl.contains(related)) {
          cancelPendingAssist();
        }
      }
    };

    const handleFocusIn = (e: FocusEvent) => {
      resetIdleTimer();
      const hintEl = findHintElement(e.target);
      if (hintEl) {
        scheduleAssistForElement(hintEl);
      }
    };

    const handleFocusOut = (e: FocusEvent) => {
      const hintEl = findHintElement(e.target);
      if (hintEl && pendingAssistTargetRef.current === hintEl) {
        const related = e.relatedTarget as Node | null;
        if (!related || !hintEl.contains(related)) {
          cancelPendingAssist();
        }
      }
    };

    const handleCopy = () => {
      resetIdleTimer();
      triggerComment('copy', true);
    };

    const handleDblClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || target.closest('button, input, [data-mascot-widget="true"]')) return;
      const selection = window.getSelection()?.toString().trim();
      if (selection && selection.length > 0) {
        triggerComment('copy');
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('keydown', handleKeyDown, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('touchstart', resetIdleTimer, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('click', handleClick);
    document.addEventListener('input', handleInput);
    document.addEventListener('mouseover', handleMouseOver);
    document.addEventListener('mouseout', handleMouseOut);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('dblclick', handleDblClick);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('touchstart', resetIdleTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('click', handleClick);
      document.removeEventListener('input', handleInput);
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseout', handleMouseOut);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('dblclick', handleDblClick);
    };
  }, [applyMood, cancelPendingAssist, resetIdleTimer, showAssistExplanation, triggerComment]);

  return (
    <MascotContext.Provider
      value={{
        mood,
        feedbackMood,
        feedbackSummary,
        moodTransitionKey,
        comment,
        bubbleVisible,
        bubbleSource,
        assistMode,
        toggleAssistMode,
        syncFeedbackSummary,
        triggerComment,
        recommendSection,
        cancelSectionRecommendation,
        notifyRunawayChase,
        notifyRunawaySurrender,
        notifyBouncerState,
        notifyFormRoast,
        dismissBubble,
      }}
    >
      {children}
    </MascotContext.Provider>
  );
}

export function useMascot() {
  const ctx = useContext(MascotContext);
  if (!ctx) {
    throw new Error('useMascot must be used inside MascotProvider');
  }
  return ctx;
}
