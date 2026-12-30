import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { buildComparisonFromAnswers, QUESTIONS } from '../data/questions';
import type {
  AnswersMap,
  CreatedQuiz,
  LeaderboardData,
  QuizMode,
  QuizPublicInfo,
  QuizResult,
} from '../types';
import { getCreatorToken } from './storage';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

const useSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let supabase: SupabaseClient | null = null;
if (useSupabase && SUPABASE_URL && SUPABASE_ANON_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

function randomId(length = 10): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join('');
}

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function createQuiz(creatorName: string, answers: AnswersMap): Promise<CreatedQuiz> {
  if (supabase) {
    const id = randomId(10);
    const creatorToken = randomId(32);
    const { data, error } = await supabase.rpc('create_quiz', {
      p_id: id,
      p_creator_name: creatorName,
      p_creator_token: creatorToken,
      p_answers: answers,
      p_total_questions: QUESTIONS.length,
    });
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      creatorName: data.creatorName,
      creatorToken,
      totalQuestions: data.totalQuestions,
      createdAt: data.createdAt,
    };
  }

  return apiFetch<CreatedQuiz>('/api/quizzes', {
    method: 'POST',
    body: JSON.stringify({ creatorName, answers }),
  });
}

export async function fetchQuizPublic(quizId: string): Promise<QuizPublicInfo> {
  if (supabase) {
    const { data, error } = await supabase.rpc('get_quiz_public', { p_quiz_id: quizId });
    if (error) throw new Error(error.message);
    if (!data) throw new Error('Quiz not found. It may have been deleted or the link is invalid.');
    return {
      id: data.id,
      creatorName: data.creatorName,
      totalQuestions: data.totalQuestions,
      submissionsCount: data.submissionsCount ?? 0,
      createdAt: data.createdAt,
      isCreator: Boolean(getCreatorToken(quizId)),
      questions: QUESTIONS,
    };
  }

  const token = getCreatorToken(quizId);
  return apiFetch<QuizPublicInfo>(`/api/quizzes/${encodeURIComponent(quizId)}`, {
    headers: token ? { 'X-Creator-Token': token } : undefined,
  });
}

export async function submitQuizAttempt(
  quizId: string,
  friendName: string,
  answers: AnswersMap,
  options?: { mode?: QuizMode; predictions?: AnswersMap | null }
): Promise<QuizResult> {
  const mode: QuizMode = options?.mode ?? (options?.predictions ? 'guess' : 'classic');
  const predictions = mode === 'guess' ? (options?.predictions ?? null) : null;

  if (supabase) {
    const submissionId = randomId(12);
    const { data, error } = await supabase.rpc('submit_quiz_attempt', {
      p_submission_id: submissionId,
      p_quiz_id: quizId,
      p_friend_name: friendName,
      p_answers: answers,
      p_predictions: predictions,
      p_mode: mode,
    });
    if (error) throw new Error(error.message);
    const built = buildComparisonFromAnswers(
      data.creatorAnswers,
      data.friendAnswers,
      data.friendPredictions ?? null
    );
    return {
      submissionId: data.submissionId,
      quizId: data.quizId,
      mode: data.mode ?? mode,
      creatorName: data.creatorName,
      friendName: data.friendName,
      createdAt: data.createdAt,
      ...built,
    };
  }

  return apiFetch<QuizResult>(`/api/quizzes/${encodeURIComponent(quizId)}/submit`, {
    method: 'POST',
    body: JSON.stringify({ friendName, mode, answers, predictions }),
  });
}

export async function fetchQuizLeaderboard(quizId: string): Promise<LeaderboardData> {
  if (supabase) {
    const { data, error } = await supabase.rpc('get_quiz_leaderboard', { p_quiz_id: quizId });
    if (error) throw new Error(error.message);
    if (!data) throw new Error('Quiz not found. It may have been deleted.');
    return {
      quizId: data.quizId,
      creatorName: data.creatorName,
      totalQuestions: data.totalQuestions,
      createdAt: data.createdAt,
      isCreator: Boolean(getCreatorToken(quizId)),
      entries: data.entries ?? [],
    };
  }

  const token = getCreatorToken(quizId);
  return apiFetch<LeaderboardData>(`/api/quizzes/${encodeURIComponent(quizId)}/leaderboard`, {
    headers: token ? { 'X-Creator-Token': token } : undefined,
  });
}

export async function fetchQuizResult(quizId: string, submissionId: string): Promise<QuizResult> {
  return apiFetch<QuizResult>(
    `/api/quizzes/${encodeURIComponent(quizId)}/results/${encodeURIComponent(submissionId)}`
  );
}

export async function deleteQuiz(quizId: string): Promise<void> {
  const token = getCreatorToken(quizId);
  if (!token) {
    throw new Error('Only the quiz creator can delete this quiz.');
  }

  if (supabase) {
    const { data, error } = await supabase.rpc('delete_quiz_by_token', {
      p_quiz_id: quizId,
      p_creator_token: token,
    });
    if (error) throw new Error(error.message);
    if (!data) throw new Error('Could not delete quiz. Creator authorization failed.');
    return;
  }

  await apiFetch(`/api/quizzes/${encodeURIComponent(quizId)}`, {
    method: 'DELETE',
    headers: { 'X-Creator-Token': token },
  });
}

export function isSupabaseMode(): boolean {
  return useSupabase;
}
