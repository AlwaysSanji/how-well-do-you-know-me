import { Moon, Sun, Sparkles, Trophy } from 'lucide-react';

interface NavbarProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  onGoHome: () => void;
  onGoMyQuizzes?: () => void;
  myQuizzesCount: number;
}

export function Navbar({
  darkMode,
  onToggleTheme,
  onGoHome,
  onGoMyQuizzes,
  myQuizzesCount,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 w-full backdrop-blur-md bg-white/70 dark:bg-[#0b0a14]/70 border-b border-purple-200/50 dark:border-white/10">
      <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <button
          onClick={onGoHome}
          className="flex items-center gap-2.5 group cursor-pointer focus:outline-none"
          aria-label="Go to home"
        >
          <span className="w-9 h-9 rounded-2xl bg-gradient-to-br from-fuchsia-500 via-purple-500 to-sky-500 flex items-center justify-center text-white shadow-md shadow-purple-500/25 group-hover:scale-105 transition-transform">
            <Sparkles className="w-5 h-5" />
          </span>
          <span className="font-display font-bold text-lg sm:text-xl tracking-tight bg-gradient-to-r from-fuchsia-600 via-purple-600 to-sky-600 dark:from-fuchsia-400 dark:via-purple-300 dark:to-sky-400 bg-clip-text text-transparent">
            Know Me?
          </span>
        </button>

        <div className="flex items-center gap-2">
          {myQuizzesCount > 0 && onGoMyQuizzes && (
            <button
              onClick={onGoMyQuizzes}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs sm:text-sm font-semibold bg-purple-100/80 hover:bg-purple-200/80 text-purple-700 dark:bg-purple-500/20 dark:hover:bg-purple-500/30 dark:text-purple-200 transition-colors cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              <span className="hidden sm:inline">My Quizzes</span>
              <span className="px-1.5 py-0.5 rounded-full text-[11px] bg-purple-600 text-white dark:bg-purple-400 dark:text-slate-950 font-bold leading-none">
                {myQuizzesCount}
              </span>
            </button>
          )}

          <button
            onClick={onToggleTheme}
            className="w-10 h-10 rounded-full flex items-center justify-center bg-white/80 hover:bg-purple-50 dark:bg-white/10 dark:hover:bg-white/20 border border-purple-200/60 dark:border-white/10 text-slate-700 dark:text-amber-300 transition-all cursor-pointer shadow-sm"
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
          </button>
        </div>
      </div>
    </header>
  );
}
