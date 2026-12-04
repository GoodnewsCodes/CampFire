export type QuestionDifficulty = 'easy' | 'medium' | 'hard';

export interface TriviaQuestion {
  id: string;
  category: 'Old Testament' | 'New Testament' | 'Parables & Miracles' | 'Heroes of Faith';
  difficulty: QuestionDifficulty;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  reference: string;
  funFact: string;
}

export interface RiddleQuestion {
  id: string;
  category: 'Who Am I?' | 'Place / Object' | 'Bible Event' | 'Character Edition';
  difficulty: QuestionDifficulty;
  clues: string[];
  answer: string;
  aliases: string[];
  reference: string;
  revealNote: string;
}

export interface WhoSaidItQuestion {
  id: string;
  difficulty: QuestionDifficulty;
  quote: string;
  answer: string;
  aliases: string[];
  reference: string;
}

export interface EmojiPictionaryQuestion {
  id: string;
  difficulty: QuestionDifficulty;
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
