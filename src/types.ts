export interface QuizOption {
  id: string;
  label: string;
  emoji: string;
}

export interface QuizQuestion {
  id: string;
  short: string;
  prompt: string;
  emoji: string;
  options: QuizOption[];
}

export type AnswersMap = Record<string, string>;

export type QuizMode = 'classic' | 'guess';

export interface ComparisonItem {
  questionId: string;
  short: string;
  prompt: string;
  emoji: string;
  creatorOptionId: string;
  creatorLabel: string;
  creatorEmoji: string;
  friendOptionId: string;
  friendLabel: string;
  friendEmoji: string;
  predictedOptionId: string | null;
  predictedLabel: string | null;
  predictedEmoji: string | null;
  isMatch: boolean;
  isPredictionCorrect: boolean | null;
}

export interface CreatedQuiz {
  id: string;
  creatorName: string;
  creatorToken: string;
  totalQuestions: number;
  createdAt: string;
}

export interface QuizPublicInfo {
  id: string;
  creatorName: string;
  totalQuestions: number;
  submissionsCount: number;
  createdAt: string;
  isCreator: boolean;
  questions: QuizQuestion[];
}

export interface QuizResult {
  submissionId: string;
  quizId: string;
  mode: QuizMode;
  creatorName: string;
  friendName: string;
  matchingCount: number;
  differentCount: number;
  correctPredictions: number | null;
  wrongPredictions: number | null;
  totalQuestions: number;
  compatibility: number;
  knowledgeScore: number | null;
  createdAt: string;
  comparisons: ComparisonItem[];
}

export interface LeaderboardEntry {
  rank: number;
  submissionId: string;
  friendName: string;
  mode: QuizMode;
  matchingCount: number;
  differentCount: number;
  correctPredictions: number | null;
  wrongPredictions: number | null;
  totalQuestions: number;
  compatibility: number;
  knowledgeScore: number | null;
  createdAt: string;
}

export interface LeaderboardData {
  quizId: string;
  creatorName: string;
  totalQuestions: number;
  createdAt: string;
  isCreator: boolean;
  entries: LeaderboardEntry[];
}
