import { EMOJI_PICTIONARY_QUESTIONS } from './emojiQuestions.js';
import { RIDDLE_QUESTIONS } from './riddleQuestions.js';
import { SKRIBBL_WORDS } from './skribblWords.js';
import { TRIVIA_QUESTIONS } from './triviaQuestions.js';
import {
  EmojiPictionaryQuestion,
  QuestionDifficulty,
  RiddleQuestion,
  SkribblWord,
  TriviaQuestion,
  WhoSaidItQuestion,
} from './types.js';
import { WHO_SAID_IT_QUESTIONS } from './whoSaidItQuestions.js';

export * from './types.js';
export {
  TRIVIA_QUESTIONS,
  RIDDLE_QUESTIONS,
  WHO_SAID_IT_QUESTIONS,
  EMOJI_PICTIONARY_QUESTIONS,
  SKRIBBL_WORDS,
};

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Picks up to `count` items from `pool`, prioritizing items seen by the fewest players
 * (ideally 0 players). Ties are broken randomly via Fisher-Yates shuffle.
 */
function pickUnseenItems<T>(
  pool: T[],
  getId: (item: T) => string,
  count: number,
  seenByPlayer: Set<string>[] = []
): T[] {
  const shuffled = shuffle(pool);
  if (seenByPlayer.length === 0) {
    return shuffled.slice(0, Math.min(count, shuffled.length));
  }

  const scored = shuffled.map((item) => {
    const id = getId(item);
    let seenCount = 0;
    for (const set of seenByPlayer) {
      if (set.has(id)) seenCount += 1;
    }
    return { item, seenCount };
  });

  scored.sort((a, b) => a.seenCount - b.seenCount);
  return scored.slice(0, Math.min(count, scored.length)).map((s) => s.item);
}

function filterByDifficulty<T extends { difficulty: QuestionDifficulty }>(
  pool: T[],
  difficulty?: QuestionDifficulty
): T[] {
  if (!difficulty) return pool;
  const filtered = pool.filter((item) => item.difficulty === difficulty);
  return filtered.length > 0 ? filtered : pool;
}

export function pickRandomTrivia(
  count: number,
  seenByPlayer: Set<string>[] = [],
  difficulty?: QuestionDifficulty
): TriviaQuestion[] {
  return pickUnseenItems(
    filterByDifficulty(TRIVIA_QUESTIONS, difficulty),
    (q) => q.id,
    count,
    seenByPlayer
  );
}

export function pickRandomRiddles(
  count: number,
  seenByPlayer: Set<string>[] = [],
  difficulty?: QuestionDifficulty
): RiddleQuestion[] {
  return pickUnseenItems(
    filterByDifficulty(RIDDLE_QUESTIONS, difficulty),
    (q) => q.id,
    count,
    seenByPlayer
  );
}

export function pickRandomWhoSaidIt(
  count: number,
  seenByPlayer: Set<string>[] = [],
  difficulty?: QuestionDifficulty
): WhoSaidItQuestion[] {
  return pickUnseenItems(
    filterByDifficulty(WHO_SAID_IT_QUESTIONS, difficulty),
    (q) => q.id,
    count,
    seenByPlayer
  );
}

export function pickRandomEmojiPictionary(
  count: number,
  seenByPlayer: Set<string>[] = [],
  difficulty?: QuestionDifficulty
): EmojiPictionaryQuestion[] {
  return pickUnseenItems(
    filterByDifficulty(EMOJI_PICTIONARY_QUESTIONS, difficulty),
    (q) => q.id,
    count,
    seenByPlayer
  );
}

export function pickSkribblWordChoices(
  usedWords: Set<string>,
  count = 3,
  seenByPlayer: Set<string>[] = []
): SkribblWord[] {
  const available = SKRIBBL_WORDS.filter((w) => !usedWords.has(w.word));
  const pool = available.length >= count ? available : SKRIBBL_WORDS;
  return pickUnseenItems(pool, (w) => w.word, count, seenByPlayer);
}
