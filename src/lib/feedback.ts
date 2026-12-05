import type {
  DecodedFeedbackRecord,
  FeedbackMood,
  FeedbackSummary,
  RawFeedbackRecord,
} from '../types/casino.ts';

export const INITIAL_RAW_FEEDBACK_RECORDS: RawFeedbackRecord[] = [
  {
    id: 'fb_01',
    authorName: 'Aarav Mehta',
    raw: "V;1775232900;L2F2YXRhcnMvYXZhdGFyLTEuc3Zn;!nohtakcah elohw eht elots retnab weivretni s'msirP emadaM dna sdrac ssalg diuqil ehT",
  },
  {
    id: 'fb_02',
    authorName: 'Rhea Kapoor',
    raw: 'IV;1775225400;L2F2YXRhcnMvYXZhdGFyLTIuc3Zn;Blackjack dealt cleanly and the 1999 Time Machine mode made our whole table laugh.',
  },
  {
    id: 'fb_03',
    authorName: 'Kabir Nair',
    raw: 'III;1775218200;L2F2YXRhcnMvYXZhdGFyLTMuc3Zn;Roulette payouts feel crisp, though that runaway button tested my patience three times.',
  },
  {
    id: 'fb_04',
    authorName: 'Sanya Verma',
    raw: 'V;1775211000;L2F2YXRhcnMvYXZhdGFyLTQuc3Zn;Barnaby noticed I switched tabs and gave me grief for ten seconds. Best mascot on campus.',
  },
  {
    id: 'fb_05',
    authorName: 'Devansh Joshi',
    raw: 'II;1775203800;L2F2YXRhcnMvYXZhdGFyLTUuc3Zn;Dice Vault wiped half my virtual bankroll in two rolls and Madame Prism fired me.',
  },
];

const ROMAN_TO_NUMBER: Record<string, { value: number; roman: 'I' | 'II' | 'III' | 'IV' | 'V' }> = {
  I: { value: 1, roman: 'I' },
  II: { value: 2, roman: 'II' },
  III: { value: 3, roman: 'III' },
  IV: { value: 4, roman: 'IV' },
  V: { value: 5, roman: 'V' },
};

const NUMBER_TO_ROMAN: Record<number, 'I' | 'II' | 'III' | 'IV' | 'V'> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
};

const COMMON_ENGLISH_WORDS = new Set([
  'the',
  'and',
  'is',
  'was',
  'are',
  'for',
  'that',
  'this',
  'with',
  'you',
  'my',
  'our',
  'i',
  'in',
  'on',
  'of',
  'to',
  'a',
  'good',
  'great',
  'best',
  'bad',
  'fun',
  'love',
  'loved',
  'stole',
  'liquid',
  'glass',
  'cards',
  'card',
  'table',
  'casino',
  'chips',
  'game',
  'games',
  'whole',
  'interview',
  'night',
  'time',
  'mood',
  'owl',
  'mascot',
  'button',
  'nice',
  'made',
  'very',
  'but',
  'not',
]);

function countEnglishHits(text: string): number {
  const words = text.toLowerCase().match(/[a-z']+/g) || [];
  let score = 0;
  for (const word of words) {
    if (COMMON_ENGLISH_WORDS.has(word)) {
      score += 1;
    }
  }
  return score;
}

export function decodeCommentText(rawComment: string): { comment: string; wasReversed: boolean } {
  const trimmed = rawComment.trim();
  if (!trimmed) {
    return { comment: '', wasReversed: false };
  }

  const reversed = [...trimmed].reverse().join('');
  let forwardScore = countEnglishHits(trimmed) * 2;
  let reversedScore = countEnglishHits(reversed) * 2;

  if (/^[.!?]/.test(trimmed) && /[A-Za-z]$/.test(trimmed)) {
    reversedScore += 3;
  }
  if (/^[A-Za-z]/.test(trimmed) && /[.!?]$/.test(trimmed)) {
    forwardScore += 2;
  }

  if (reversedScore > forwardScore && reversedScore >= 2) {
    return { comment: reversed, wasReversed: true };
  }
  return { comment: trimmed, wasReversed: false };
}

export function decodeBase64PhotoUrl(encoded: string): string | null {
  const clean = encoded.trim();
  if (!clean) return null;
  try {
    const decoded = atob(clean).trim();
    if (
      decoded.startsWith('https://') ||
      decoded.startsWith('http://') ||
      decoded.startsWith('/avatars/') ||
      decoded.startsWith('/src/assets/') ||
      decoded.startsWith('data:image/')
    ) {
      return decoded;
    }
    return null;
  } catch {
    return null;
  }
}

export function formatUnixSecondsToIST(unixSeconds: number): string | null {
  if (!Number.isFinite(unixSeconds) || unixSeconds <= 0) {
    return null;
  }
  const date = new Date(unixSeconds * 1000);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  const formatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return `${formatted} IST`;
}

export function generateMascotReaction(
  rating: number,
  comment: string,
  wasReversed: boolean,
  authorName: string,
): string {
  const lower = comment.toLowerCase();
  const firstName = authorName.split(' ')[0] || 'Guest';

  if (wasReversed) {
    return `Decoded your mirror-script, ${firstName}! Glad the liquid glass and Prism banter won you over.`;
  }
  if (lower.includes('barnaby') || lower.includes('mascot') || lower.includes('tab')) {
    return `Guilty as charged, ${firstName}. Nothing gets past my monocle on this floor!`;
  }
  if (lower.includes('runaway') || lower.includes('button')) {
    return `To be fair, ${firstName}, that button runs from me too. Good thing roulette paid nicely!`;
  }
  if (lower.includes('blackjack') || lower.includes('1999') || lower.includes('time machine')) {
    return `A 1999 Blackjack session? Now that is elite taste, ${firstName}.`;
  }
  if (lower.includes('dice') || lower.includes('fired') || lower.includes('wiped')) {
    return `Ouch—Dice Vault variance and Madame Prism in one night, ${firstName}? Take a breather at Blackjack.`;
  }
  if (lower.includes('roulette')) {
    return rating >= 4
      ? `Crimson or black, ${firstName}, that wheel treats poised players well.`
      : `Careful chasing zero on the wheel, ${firstName}—odds stay sharp around here.`;
  }
  if (lower.includes('baccarat')) {
    return `Banker or Player, ${firstName}? Even Punto Banco respects calm stakes.`;
  }

  if (rating >= 4) {
    return `Splendid review, ${firstName}! The Beashts raises a champagne flute to your stack.`;
  }
  if (rating === 3) {
    return `Measured and fair, ${firstName}. Half-satisfied guests keep our pit bosses sharp.`;
  }
  return `Tough night on the velvet, ${firstName}. Let's turn that luck around on the next shoe.`;
}

export function decodeSingleFeedbackRecord(item: RawFeedbackRecord): DecodedFeedbackRecord | null {
  if (!item || typeof item.raw !== 'string') return null;

  const firstSep = item.raw.indexOf(';');
  const secondSep = firstSep >= 0 ? item.raw.indexOf(';', firstSep + 1) : -1;
  const thirdSep = secondSep >= 0 ? item.raw.indexOf(';', secondSep + 1) : -1;

  if (firstSep < 0 || secondSep < 0 || thirdSep < 0) {
    return null;
  }

  const rawRating = item.raw.slice(0, firstSep).trim().toUpperCase();
  const rawTimestamp = item.raw.slice(firstSep + 1, secondSep).trim();
  const rawPhoto = item.raw.slice(secondSep + 1, thirdSep).trim();
  const rawComment = item.raw.slice(thirdSep + 1);

  const parsedRoman = ROMAN_TO_NUMBER[rawRating];
  if (!parsedRoman) return null;

  const timestamp = Number(rawTimestamp);
  const istDate = formatUnixSecondsToIST(timestamp);
  if (!istDate) return null;

  const { comment, wasReversed } = decodeCommentText(rawComment);
  if (!comment) return null;

  const photoUrl = decodeBase64PhotoUrl(rawPhoto);
  const authorName = (item.authorName || 'Fest Guest').trim();
  const mascotReaction = generateMascotReaction(
    parsedRoman.value,
    comment,
    wasReversed,
    authorName,
  );

  return {
    id: item.id,
    authorName,
    romanRating: parsedRoman.roman,
    rating: parsedRoman.value,
    timestamp,
    istDate,
    photoUrl,
    comment,
    wasReversed,
    mascotReaction,
  };
}

export function decodeAndSortFeedback(rawRecords: RawFeedbackRecord[]): DecodedFeedbackRecord[] {
  const decoded: DecodedFeedbackRecord[] = [];
  for (const record of rawRecords) {
    const parsed = decodeSingleFeedbackRecord(record);
    if (parsed) {
      decoded.push(parsed);
    }
  }
  return decoded.sort((a, b) => b.timestamp - a.timestamp);
}

export function deriveMascotMoodFromAverage(averageRating: number): FeedbackMood {
  if (averageRating >= 4.0) return 'happy';
  if (averageRating >= 3.0) return 'neutral';
  return 'sad';
}

export function calculateFeedbackSummary(records: DecodedFeedbackRecord[]): FeedbackSummary {
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  if (records.length === 0) {
    return {
      averageRating: 3.0,
      totalReviews: 0,
      mood: 'neutral',
      distribution,
    };
  }

  let sum = 0;
  for (const rec of records) {
    sum += rec.rating;
    const key = Math.min(5, Math.max(1, rec.rating)) as 1 | 2 | 3 | 4 | 5;
    distribution[key] += 1;
  }

  const averageRating = Math.round((sum / records.length) * 10) / 10;
  return {
    averageRating,
    totalReviews: records.length,
    mood: deriveMascotMoodFromAverage(averageRating),
    distribution,
  };
}

export function encodeFeedbackInput(
  rating: number,
  comment: string,
  photoPath: string,
  reverseText = false,
): string {
  const clamped = Math.min(5, Math.max(1, Math.round(rating)));
  const roman = NUMBER_TO_ROMAN[clamped] || 'III';
  const unixSeconds = Math.floor(Date.now() / 1000);
  const encodedPhoto = btoa(photoPath || '/avatars/avatar-1.svg');
  const cleanComment = comment.trim().replace(/[\r\n]+/g, ' ');
  const finalComment = reverseText ? [...cleanComment].reverse().join('') : cleanComment;
  return `${roman};${unixSeconds};${encodedPhoto};${finalComment}`;
}
