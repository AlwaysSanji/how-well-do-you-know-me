const CREATOR_TOKENS_KEY = 'hwdykm_creator_tokens';
const MY_QUIZZES_KEY = 'hwdykm_my_quizzes';

export interface SavedCreatorQuiz {
  id: string;
  creatorName: string;
  creatorToken: string;
  createdAt: string;
}

export function saveCreatorQuiz(quiz: SavedCreatorQuiz): void {
  try {
    const tokens = getCreatorTokensMap();
    tokens[quiz.id] = quiz.creatorToken;
    localStorage.setItem(CREATOR_TOKENS_KEY, JSON.stringify(tokens));

    const list = getMyQuizzes().filter((q) => q.id !== quiz.id);
    list.unshift(quiz);
    localStorage.setItem(MY_QUIZZES_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    // ignore storage errors
  }
}

export function getCreatorTokensMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(CREATOR_TOKENS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getCreatorToken(quizId: string): string | null {
  return getCreatorTokensMap()[quizId] ?? null;
}

export function getMyQuizzes(): SavedCreatorQuiz[] {
  try {
    const raw = localStorage.getItem(MY_QUIZZES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function removeCreatorQuiz(quizId: string): void {
  try {
    const tokens = getCreatorTokensMap();
    delete tokens[quizId];
    localStorage.setItem(CREATOR_TOKENS_KEY, JSON.stringify(tokens));

    const list = getMyQuizzes().filter((q) => q.id !== quizId);
    localStorage.setItem(MY_QUIZZES_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}
