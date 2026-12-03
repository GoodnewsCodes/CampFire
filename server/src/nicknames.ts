const ADJECTIVES = [
  'Brave',
  'Faithful',
  'Graceful',
  'Radiant',
  'Humble',
  'Blessed',
  'Valiant',
  'Fierce',
  'Noble',
];

const BIBLICAL_NAMES = [
  'Goodnews',
  'Precious',
  'Vanessa',
  'Praise',
  'Favour',
  'Miracle',
  'Divine',
  'Godsman',
];

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generateFaithNickname(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const name = BIBLICAL_NAMES[Math.floor(Math.random() * BIBLICAL_NAMES.length)];
  return `${adj}${name}`;
}

export function generateFaithNicknameBatch(count = 4): string[] {
  const safeCount = Math.min(count, ADJECTIVES.length, BIBLICAL_NAMES.length);
  const shuffledAdj = shuffle(ADJECTIVES);
  const shuffledNames = shuffle(BIBLICAL_NAMES);

  const batch: string[] = [];
  for (let i = 0; i < safeCount; i++) {
    batch.push(`${shuffledAdj[i]}${shuffledNames[i]}`);
  }
  return batch;
}
