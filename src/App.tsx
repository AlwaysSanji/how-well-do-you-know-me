import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Brain, Heart, Loader2, Lock, Sparkles, Trophy, Users } from 'lucide-react';
import { GuessQuizPlayer } from './components/GuessQuizPlayer';
import { HomeView } from './components/HomeView';
import { LeaderboardView } from './components/LeaderboardView';
import { NameStep } from './components/NameStep';
import { Navbar } from './components/Navbar';
import { QuizPlayer } from './components/QuizPlayer';
import { ResultView } from './components/ResultView';
import { ShareCard } from './components/ShareCard';
import { QUESTIONS } from './data/questions';
import {
  createQuiz,
  deleteQuiz,
  fetchQuizLeaderboard,
  fetchQuizPublic,
  fetchQuizResult,
  submitQuizAttempt,
} from './lib/api';
import { getMyQuizzes, removeCreatorQuiz, saveCreatorQuiz, type SavedCreatorQuiz } from './lib/storage';
import type {
  AnswersMap,
  CreatedQuiz,
  LeaderboardData,
  QuizMode,
  QuizPublicInfo,
  QuizResult,
} from './types';

type Route =
  | { view: 'home' }
  | { view: 'create' }
  | { view: 'quiz'; quizId: string }
  | { view: 'leaderboard'; quizId: string }
  | { view: 'result'; quizId: string; submissionId: string };

function parseRoute(pathname: string): Route {
  const resultMatch = pathname.match(/^\/quiz\/([A-Za-z0-9_-]+)\/result\/([A-Za-z0-9_-]+)\/?$/);
  if (resultMatch) {
    return { view: 'result', quizId: resultMatch[1], submissionId: resultMatch[2] };
  }
  const lbMatch = pathname.match(/^\/quiz\/([A-Za-z0-9_-]+)\/leaderboard\/?$/);
  if (lbMatch) {
    return { view: 'leaderboard', quizId: lbMatch[1] };
  }
  const quizMatch = pathname.match(/^\/quiz\/([A-Za-z0-9_-]+)\/?$/);
  if (quizMatch) {
    return { view: 'quiz', quizId: quizMatch[1] };
  }
  if (pathname === '/create' || pathname === '/create/') {
    return { view: 'create' };
  }
  return { view: 'home' };
}

export function App() {
  const [darkMode, setDarkMode] = useState(() =>
    document.documentElement.classList.contains('dark')
  );
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.pathname));
  const [myQuizzes, setMyQuizzes] = useState<SavedCreatorQuiz[]>(() => getMyQuizzes());

  // Creator flow state
  const [createPhase, setCreatePhase] = useState<'questions' | 'name' | 'share'>('questions');
  const [creatorAnswers, setCreatorAnswers] = useState<AnswersMap>({});
  const [createdQuiz, setCreatedQuiz] = useState<CreatedQuiz | null>(null);

  // Friend flow state
  const [quizInfo, setQuizInfo] = useState<QuizPublicInfo | null>(null);
  const [friendMode, setFriendMode] = useState<QuizMode>('guess');
  const [friendPhase, setFriendPhase] = useState<'intro' | 'questions' | 'name' | 'result'>('intro');
  const [friendPredictions, setFriendPredictions] = useState<AnswersMap>({});
  const [friendAnswers, setFriendAnswers] = useState<AnswersMap>({});
  const [result, setResult] = useState<QuizResult | null>(null);

  // Leaderboard state
  const [leaderboard, setLeaderboard] = useState<LeaderboardData | null>(null);

  // Shared async status
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const navigate = useCallback((path: string, replace = false) => {
    if (replace) {
      window.history.replaceState({}, '', path);
    } else {
      window.history.pushState({}, '', path);
    }
    setRoute(parseRoute(path));
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname));
      setError(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem('hwdykm_theme', next ? 'dark' : 'light');
    } catch {
      // ignore
    }
  };

  // Load route data
  useEffect(() => {
    let active = true;

    if (route.view === 'quiz') {
      setLoading(true);
      setError(null);
      setQuizInfo(null);
      setFriendMode('guess');
      setFriendPhase('intro');
      setFriendPredictions({});
      setFriendAnswers({});
      setResult(null);

      fetchQuizPublic(route.quizId)
        .then((info) => {
          if (active) setQuizInfo(info);
        })
        .catch((err) => {
          if (active) setError(err instanceof Error ? err.message : 'Could not load quiz.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else if (route.view === 'leaderboard') {
      setLoading(true);
      setError(null);
      setLeaderboard(null);

      fetchQuizLeaderboard(route.quizId)
        .then((data) => {
          if (active) setLeaderboard(data);
        })
        .catch((err) => {
          if (active) setError(err instanceof Error ? err.message : 'Could not load leaderboard.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else if (route.view === 'result') {
      setLoading(true);
      setError(null);
      setResult(null);

      fetchQuizResult(route.quizId, route.submissionId)
        .then((data) => {
          if (active) setResult(data);
        })
        .catch((err) => {
          if (active) setError(err instanceof Error ? err.message : 'Could not load result.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
    };
  }, [route]);

  const startCreate = () => {
    setCreatorAnswers({});
    setCreatedQuiz(null);
    setCreatePhase('questions');
    setError(null);
    navigate('/create');
  };

  const handleSaveCreatorQuiz = async (name: string) => {
    setSubmitting(true);
    setError(null);
    try {
      const created = await createQuiz(name, creatorAnswers);
      saveCreatorQuiz({
        id: created.id,
        creatorName: created.creatorName,
        creatorToken: created.creatorToken,
        createdAt: created.createdAt,
      });
      setMyQuizzes(getMyQuizzes());
      setCreatedQuiz(created);
      setCreatePhase('share');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save quiz.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitFriendAnswers = async (name: string) => {
    if (route.view !== 'quiz') return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await submitQuizAttempt(route.quizId, name, friendAnswers, {
        mode: friendMode,
        predictions: friendMode === 'guess' ? friendPredictions : null,
      });
      setResult(res);
      setFriendPhase('result');
      navigate(`/quiz/${res.quizId}/result/${res.submissionId}`, true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit answers.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRefreshLeaderboard = async () => {
    if (route.view !== 'leaderboard') return;
    setRefreshing(true);
    try {
      const data = await fetchQuizLeaderboard(route.quizId);
      setLeaderboard(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not refresh leaderboard.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleDeleteQuiz = async () => {
    if (route.view !== 'leaderboard') return;
    await deleteQuiz(route.quizId);
    removeCreatorQuiz(route.quizId);
    setMyQuizzes(getMyQuizzes());
    navigate('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-playful-light transition-colors duration-300">
      <Navbar
        darkMode={darkMode}
        onToggleTheme={toggleTheme}
        onGoHome={() => navigate('/')}
        myQuizzesCount={myQuizzes.length}
        onGoMyQuizzes={() => {
          navigate('/');
          setTimeout(() => {
            document.getElementById('my-quizzes')?.scrollIntoView({ behavior: 'smooth' });
          }, 100);
        }}
      />

      <main className="flex-1">
        {/* Global loading state for fetched routes */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-24 px-4 text-center">
            <Loader2 className="w-10 h-10 text-purple-600 dark:text-purple-400 animate-spin mb-3" />
            <p className="font-semibold text-slate-600 dark:text-slate-300">Loading quiz...</p>
          </div>
        )}

        {/* Global error state for fetched routes */}
        {!loading && error && (route.view === 'quiz' || route.view === 'leaderboard' || route.view === 'result') && friendPhase !== 'name' && (
          <div className="max-w-md mx-auto px-4 py-16 text-center">
            <div className="rounded-3xl bg-white/90 dark:bg-[#151326]/90 border border-rose-200/80 dark:border-rose-400/20 p-8 shadow-xl">
              <div className="text-5xl mb-4">😕</div>
              <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mb-2">
                Oops! Something&apos;s missing
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">{error}</p>
              <button
                type="button"
                onClick={startCreate}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-white bg-gradient-to-r from-fuchsia-500 via-purple-600 to-sky-500 shadow-lg shadow-purple-500/25 cursor-pointer"
              >
                Create Your Own Quiz
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Home View */}
        {route.view === 'home' && (
          <HomeView
            totalQuestions={QUESTIONS.length}
            myQuizzes={myQuizzes}
            onStartCreate={startCreate}
            onOpenLeaderboard={(id) => navigate(`/quiz/${id}/leaderboard`)}
          />
        )}

        {/* Creator Flow */}
        {route.view === 'create' && createPhase === 'questions' && (
          <QuizPlayer
            questions={QUESTIONS}
            answers={creatorAnswers}
            badgeText="Creating your quiz"
            finishLabel="Save & Get Link"
            onSelectAnswer={(qId, optId) =>
              setCreatorAnswers((prev) => ({ ...prev, [qId]: optId }))
            }
            onComplete={() => setCreatePhase('name')}
            onCancel={() => navigate('/')}
          />
        )}

        {route.view === 'create' && createPhase === 'name' && (
          <NameStep
            emoji="✨"
            title="Almost done!"
            subtitle="Enter your name or nickname so your friends know whose quiz they're taking."
            placeholder="Your name or nickname"
            buttonLabel="Generate Shareable Link"
            loading={submitting}
            error={error}
            onSubmit={handleSaveCreatorQuiz}
            onBack={() => setCreatePhase('questions')}
          />
        )}

        {route.view === 'create' && createPhase === 'share' && createdQuiz && (
          <ShareCard
            quizId={createdQuiz.id}
            creatorName={createdQuiz.creatorName}
            onViewLeaderboard={() => navigate(`/quiz/${createdQuiz.id}/leaderboard`)}
            onPreviewFriendLink={() => navigate(`/quiz/${createdQuiz.id}`)}
            onCreateAnother={startCreate}
          />
        )}

        {/* Friend Flow */}
        {!loading && route.view === 'quiz' && quizInfo && friendPhase === 'intro' && (
          <div className="max-w-lg mx-auto px-4 py-10 sm:py-16">
            <div className="rounded-3xl bg-white/90 dark:bg-[#151326]/90 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-xl shadow-purple-500/15 p-7 sm:p-10 text-center animate-pop-in">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-fuchsia-100 via-purple-100 to-sky-100 dark:from-fuchsia-500/20 dark:via-purple-500/20 dark:to-sky-500/20 text-5xl mb-5 animate-float-slow">
                💜
              </div>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-200 mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                {quizInfo.totalQuestions} fun questions
              </span>

              <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-2.5 leading-tight">
                {quizInfo.creatorName}&apos;s Quiz
              </h1>
              <p className="text-base sm:text-lg font-medium text-slate-600 dark:text-slate-300 mb-6">
                Let&apos;s see how much you two have in common!
              </p>

              <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400 mb-7">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-emerald-500" />
                  Answers hidden until you submit
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-sky-500" />
                  {quizInfo.submissionsCount}{' '}
                  {quizInfo.submissionsCount === 1 ? 'friend played' : 'friends played'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 text-left mb-6">
                <button
                  type="button"
                  onClick={() => setFriendMode('guess')}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
                    friendMode === 'guess'
                      ? 'border-indigo-500 bg-indigo-50/90 dark:bg-indigo-500/15 shadow-md shadow-indigo-500/15'
                      : 'border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.03] hover:border-indigo-300'
                  }`}
                >
                  <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center shrink-0">
                    <Brain className="w-5 h-5" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                        Guess {quizInfo.creatorName}&apos;s Answer
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-indigo-600 text-white">
                        2 Scores
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Predict their answer, then pick yours. Get both ❤️ Compatibility &amp; 🧠 Knowledge scores!
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setFriendMode('classic')}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
                    friendMode === 'classic'
                      ? 'border-fuchsia-500 bg-fuchsia-50/90 dark:bg-fuchsia-500/15 shadow-md shadow-fuchsia-500/15'
                      : 'border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.03] hover:border-fuchsia-300'
                  }`}
                >
                  <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-pink-500 to-fuchsia-600 text-white flex items-center justify-center shrink-0">
                    <Heart className="w-5 h-5" />
                  </span>
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                      Quick Match Mode
                    </span>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Just answer for yourself and see your ❤️ Compatibility percentage.
                    </p>
                  </div>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setFriendPhase('questions')}
                className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-2xl font-display font-bold text-lg text-white bg-gradient-to-r from-fuchsia-500 via-purple-600 to-sky-500 hover:brightness-110 shadow-xl shadow-purple-500/30 transition-all cursor-pointer active:scale-[0.98] mb-4"
              >
                {friendMode === 'guess' ? 'Start 2-Score Challenge' : 'Start Quick Quiz'}
                <ArrowRight className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => navigate(`/quiz/${quizInfo.id}/leaderboard`)}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-600 dark:text-purple-300 hover:underline cursor-pointer"
              >
                <Trophy className="w-4 h-4" />
                View Leaderboard
              </button>
            </div>
          </div>
        )}

        {!loading && route.view === 'quiz' && quizInfo && friendPhase === 'questions' && friendMode === 'guess' && (
          <GuessQuizPlayer
            creatorName={quizInfo.creatorName}
            questions={quizInfo.questions}
            predictions={friendPredictions}
            answers={friendAnswers}
            onSelectPrediction={(qId, optId) =>
              setFriendPredictions((prev) => ({ ...prev, [qId]: optId }))
            }
            onSelectAnswer={(qId, optId) =>
              setFriendAnswers((prev) => ({ ...prev, [qId]: optId }))
            }
            onComplete={() => setFriendPhase('name')}
            onCancel={() => setFriendPhase('intro')}
          />
        )}

        {!loading && route.view === 'quiz' && quizInfo && friendPhase === 'questions' && friendMode === 'classic' && (
          <QuizPlayer
            questions={quizInfo.questions}
            answers={friendAnswers}
            badgeText={`${quizInfo.creatorName}'s quiz`}
            finishLabel="See Compatibility"
            onSelectAnswer={(qId, optId) =>
              setFriendAnswers((prev) => ({ ...prev, [qId]: optId }))
            }
            onComplete={() => setFriendPhase('name')}
            onCancel={() => setFriendPhase('intro')}
          />
        )}

        {!loading && route.view === 'quiz' && quizInfo && friendPhase === 'name' && (
          <NameStep
            emoji="🎯"
            title="Ready for the reveal?"
            subtitle={`Enter your name to calculate your compatibility with ${quizInfo.creatorName}!`}
            placeholder="Your name or nickname"
            buttonLabel="Reveal My Score"
            loading={submitting}
            error={error}
            onSubmit={handleSubmitFriendAnswers}
            onBack={() => setFriendPhase('questions')}
          />
        )}

        {/* Result View */}
        {!loading && result && route.view === 'result' && (
          <ResultView
            result={result}
            onViewLeaderboard={() => navigate(`/quiz/${result.quizId}/leaderboard`)}
            onCreateOwn={startCreate}
          />
        )}

        {/* Leaderboard View */}
        {!loading && leaderboard && route.view === 'leaderboard' && (
          <LeaderboardView
            data={leaderboard}
            refreshing={refreshing}
            onRefresh={handleRefreshLeaderboard}
            onOpenResult={(submissionId) =>
              navigate(`/quiz/${leaderboard.quizId}/result/${submissionId}`)
            }
            onTakeQuiz={() => navigate(`/quiz/${leaderboard.quizId}`)}
            onDeleteQuiz={handleDeleteQuiz}
          />
        )}
      </main>

      <footer className="py-6 text-center text-xs font-medium text-slate-500 dark:text-slate-400">
        Made for laughs, memories &amp; friendly debates 💜 · How Well Do You Know Me?
      </footer>
    </div>
  );
}
