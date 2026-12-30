import rawQuestions from '../../shared/questions.json';
import type { AnswersMap, ComparisonItem, QuizQuestion } from '../types';

export const QUESTIONS: QuizQuestion[] = rawQuestions as QuizQuestion[];

export function buildComparisonFromAnswers(
  creatorAnswers: AnswersMap,
  friendAnswers: AnswersMap,
  friendPredictions: AnswersMap | null = null
): {
  matchingCount: number;
  differentCount: number;
  correctPredictions: number | null;
  wrongPredictions: number | null;
  totalQuestions: number;
  compatibility: number;
  knowledgeScore: number | null;
  comparisons: ComparisonItem[];
} {
  let matchingCount = 0;
  let correctPredictions = 0;
  const hasPredictions = Boolean(friendPredictions);

  const comparisons: ComparisonItem[] = QUESTIONS.map((q) => {
    const creatorOptionId = creatorAnswers[q.id];
    const friendOptionId = friendAnswers[q.id];
    const predictedOptionId = hasPredictions ? (friendPredictions?.[q.id] ?? null) : null;
    const creatorOpt = q.options.find((o) => o.id === creatorOptionId);
    const friendOpt = q.options.find((o) => o.id === friendOptionId);
    const predictedOpt = predictedOptionId
      ? q.options.find((o) => o.id === predictedOptionId)
      : null;
    const isMatch = creatorOptionId === friendOptionId;
    const isPredictionCorrect = hasPredictions ? predictedOptionId === creatorOptionId : null;
    if (isMatch) matchingCount += 1;
    if (isPredictionCorrect) correctPredictions += 1;
    return {
      questionId: q.id,
      short: q.short,
      prompt: q.prompt,
      emoji: q.emoji,
      creatorOptionId,
      creatorLabel: creatorOpt?.label ?? 'Unknown',
      creatorEmoji: creatorOpt?.emoji ?? '',
      friendOptionId,
      friendLabel: friendOpt?.label ?? 'Unknown',
      friendEmoji: friendOpt?.emoji ?? '',
      predictedOptionId,
      predictedLabel: predictedOpt?.label ?? null,
      predictedEmoji: predictedOpt?.emoji ?? null,
      isMatch,
      isPredictionCorrect,
    };
  });
  const totalQuestions = QUESTIONS.length;
  const differentCount = totalQuestions - matchingCount;
  const compatibility = Math.round((matchingCount / totalQuestions) * 100);
  const wrongPredictions = hasPredictions ? totalQuestions - correctPredictions : null;
  const knowledgeScore = hasPredictions
    ? Math.round((correctPredictions / totalQuestions) * 100)
    : null;
  return {
    matchingCount,
    differentCount,
    correctPredictions: hasPredictions ? correctPredictions : null,
    wrongPredictions,
    totalQuestions,
    compatibility,
    knowledgeScore,
    comparisons,
  };
}
