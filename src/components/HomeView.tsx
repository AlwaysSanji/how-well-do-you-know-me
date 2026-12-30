import { ArrowRight, Lock, Share2, Sparkles, Trophy, Users } from 'lucide-react';
import type { SavedCreatorQuiz } from '../lib/storage';

interface HomeViewProps {
  totalQuestions: number;
  myQuizzes: SavedCreatorQuiz[];
  onStartCreate: () => void;
  onOpenLeaderboard: (quizId: string) => void;
}

export function HomeView({
  totalQuestions,
  myQuizzes,
  onStartCreate,
  onOpenLeaderboard,
}: HomeViewProps) {
  return (
    <div className="max-w-3xl mx-auto px-4 py-10 sm:py-16">
      {/* Hero */}
      <div className="text-center animate-slide-up">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/80 dark:bg-white/10 border border-purple-200/80 dark:border-white/10 text-xs sm:text-sm font-bold text-purple-700 dark:text-purple-200 shadow-sm mb-6">
          <Sparkles className="w-4 h-4 text-fuchsia-500" />
          {totalQuestions} fun questions · 100% free &amp; private
        </div>

        <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08] mb-5">
          How Well Do You{' '}
          <span className="bg-gradient-to-r from-fuchsia-500 via-purple-600 to-sky-500 dark:from-fuchsia-400 dark:via-purple-300 dark:to-sky-400 bg-clip-text text-transparent">
            Know Me?
          </span>
        </h1>

        <p className="text-base sm:text-xl text-slate-600 dark:text-slate-300 max-w-xl mx-auto mb-8 leading-relaxed">
          Answer {totalQuestions} quick, fun favourites, grab your unique shareable link, and see which of your friends knows you best! 💜
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mb-12">
          <button
            type="button"
            onClick={onStartCreate}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl font-display font-bold text-lg text-white bg-gradient-to-r from-fuchsia-500 via-purple-600 to-sky-500 hover:brightness-110 shadow-xl shadow-purple-500/30 transition-all cursor-pointer active:scale-[0.98]"
          >
            Create Your Quiz
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>

        {/* Fun floating emoji preview strip */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 mb-14 select-none">
          {['🍦 Chocolate', '🌧️ Rainy', '🍛 Biryani', '🏖️ Beach', '🎮 Gaming', '🦉 Night owl'].map(
            (chip, i) => (
              <span
                key={chip}
                style={{ animationDelay: `${i * 0.15}s` }}
                className="px-3.5 py-2 rounded-2xl bg-white/80 dark:bg-white/[0.06] border border-purple-200/60 dark:border-white/10 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 shadow-sm"
              >
                {chip}
              </span>
            )
          )}
        </div>
      </div>

      {/* How it works */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        {[
          {
            icon: <Sparkles className="w-5 h-5" />,
            emoji: '1️⃣',
            title: 'Answer 18 questions',
            desc: 'Pick your favourite ice cream, food, weekend vibe, and more.',
            color: 'from-fuchsia-500 to-pink-500',
          },
          {
            icon: <Share2 className="w-5 h-5" />,
            emoji: '2️⃣',
            title: 'Share your link',
            desc: 'Send your unique link to unlimited friends on WhatsApp or Instagram.',
            color: 'from-purple-500 to-indigo-500',
          },
          {
            icon: <Trophy className="w-5 h-5" />,
            emoji: '3️⃣',
            title: 'Compare & rank',
            desc: 'See exact compatibility %, answer comparisons, and a live leaderboard.',
            color: 'from-sky-500 to-cyan-500',
          },
        ].map((step) => (
          <div
            key={step.title}
            className="rounded-3xl bg-white/85 dark:bg-[#151326]/85 backdrop-blur-xl border border-purple-200/60 dark:border-white/10 p-5 shadow-md shadow-purple-500/5"
          >
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${step.color} text-white flex items-center justify-center mb-3 shadow-sm`}>
              {step.icon}
            </div>
            <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white mb-1">
              {step.title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {step.desc}
            </p>
          </div>
        ))}
      </div>

      {/* Privacy pill */}
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 mb-10">
        <span className="inline-flex items-center gap-1.5">
          <Lock className="w-4 h-4 text-emerald-500" />
          Answers stay hidden until friends submit
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Users className="w-4 h-4 text-sky-500" />
          Unlimited friends per quiz
        </span>
      </div>

      {/* Saved creator quizzes */}
      {myQuizzes.length > 0 && (
        <div
          id="my-quizzes"
          className="rounded-3xl bg-white/90 dark:bg-[#151326]/90 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-xl shadow-purple-500/10 p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500" />
              Your Created Quizzes
            </h2>
          </div>

          <div className="space-y-2.5">
            {myQuizzes.map((quiz) => (
              <div
                key={quiz.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50/80 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10"
              >
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 dark:text-white truncate">
                    {quiz.creatorName}&apos;s Quiz
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                    /quiz/{quiz.id} ·{' '}
                    {new Date(quiz.createdAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenLeaderboard(quiz.id)}
                  className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-700 text-white transition-colors cursor-pointer"
                >
                  Open
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
