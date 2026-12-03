export interface TriviaQuestion {
  id: string;
  category: 'Old Testament' | 'New Testament' | 'Parables & Miracles' | 'Heroes of Faith';
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  reference: string;
  funFact: string;
}

export interface RiddleQuestion {
  id: string;
  category: 'Who Am I?' | 'Place / Object' | 'Bible Event' | 'Character Edition';
  clues: string[];
  answer: string;
  aliases: string[];
  reference: string;
  revealNote: string;
}

export interface WhoSaidItQuestion {
  id: string;
  quote: string;
  answer: string;
  aliases: string[];
  reference: string;
}

export interface EmojiPictionaryQuestion {
  id: string;
  emojis: string;
  prompt: string;
  answer: string;
  aliases: string[];
  reference: string;
  revealNote: string;
}

export interface SkribblWord {
  word: string;
  category: 'Bible Story' | 'Person' | 'Symbol & Faith' | 'Object';
  reference: string;
}
