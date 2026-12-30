import { useState, type FormEvent } from 'react';
import { ArrowLeft, Loader2, Sparkles } from 'lucide-react';

interface NameStepProps {
  emoji: string;
  title: string;
  subtitle: string;
  placeholder: string;
  buttonLabel: string;
  loading: boolean;
  error: string | null;
  onSubmit: (name: string) => void;
  onBack: () => void;
}

export function NameStep({
  emoji,
  title,
  subtitle,
  placeholder,
  buttonLabel,
  loading,
  error,
  onSubmit,
  onBack,
}: NameStepProps) {
  const [name, setName] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned) {
      setLocalError('Please enter your name or nickname!');
      return;
    }
    if (cleaned.length > 40) {
      setLocalError('Keep it under 40 characters please.');
      return;
    }
    setLocalError(null);
    onSubmit(cleaned);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10 sm:py-14">
      <div className="rounded-3xl bg-white/90 dark:bg-[#151326]/90 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-xl shadow-purple-500/10 p-7 sm:p-9 text-center animate-pop-in">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-fuchsia-100 via-purple-100 to-sky-100 dark:from-fuchsia-500/20 dark:via-purple-500/20 dark:to-sky-500/20 text-5xl mb-5 shadow-sm">
          {emoji}
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">
          {title}
        </h2>
        <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base mb-6">
          {subtitle}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="text-left">
            <label htmlFor="player-name" className="sr-only">
              Name or nickname
            </label>
            <input
              id="player-name"
              type="text"
              autoFocus
              maxLength={40}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setLocalError(null);
              }}
              placeholder={placeholder}
              className="w-full px-5 py-4 rounded-2xl text-center text-lg font-semibold bg-slate-50 dark:bg-white/[0.06] border-2 border-purple-200/80 dark:border-white/15 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-fuchsia-500 focus:ring-4 focus:ring-fuchsia-500/15 transition-all"
            />
          </div>

          {(localError || error) && (
            <p className="text-sm font-semibold text-rose-600 dark:text-rose-400">
              {localError || error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 py-4 rounded-2xl font-bold text-base bg-gradient-to-r from-fuchsia-500 via-purple-600 to-sky-500 hover:brightness-110 disabled:opacity-60 text-white shadow-lg shadow-purple-500/30 transition-all cursor-pointer active:scale-[0.98]"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                {buttonLabel}
              </>
            )}
          </button>
        </form>

        <button
          type="button"
          onClick={onBack}
          disabled={loading}
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-purple-600 dark:text-slate-400 dark:hover:text-purple-300 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to questions
        </button>
      </div>
    </div>
  );
}
