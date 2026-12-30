import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import type { AnswersMap, QuizQuestion } from '../types';

interface QuizPlayerProps {
  questions: QuizQuestion[];
  answers: AnswersMap;
  onSelectAnswer: (questionId: string, optionId: string) => void;
  onComplete: () => void;
  onCancel?: () => void;
  badgeText?: string;
  finishLabel?: string;
}

export function QuizPlayer({
  questions,
  answers,
  onSelectAnswer,
  onComplete,
  onCancel,
  badgeText,
  finishLabel = 'Finish Quiz',
}: QuizPlayerProps) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [error, setError] = useState<string | null>(null);

  const current = questions[index];
  const selected = answers[current.id];
  const total = questions.length;
  const isFirst = index === 0;
  const isLast = index === total - 1;
  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;
  const progressPct = Math.round(((index + 1) / total) * 100);

  const goNext = () => {
    if (!selected) {
      setError('Pick an option to keep going! ✨');
      return;
    }
    setError(null);
    if (isLast) {
      onComplete();
    } else {
      setDirection('next');
      setIndex((i) => Math.min(i + 1, total - 1));
    }
  };

  const goBack = () => {
    setError(null);
    if (isFirst) {
      onCancel?.();
    } else {
      setDirection('prev');
      setIndex((i) => Math.max(i - 1, 0));
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const num = Number(e.key);
      if (num >= 1 && num <= 4) {
        const opt = current.options[num - 1];
        if (opt) {
          onSelectAnswer(current.id, opt.id);
          setError(null);
        }
      } else if (e.key === 'Enter' && selected) {
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="max-w-xl mx-auto px-4 py-6 sm:py-10">
      {/* Top badge & progress */}
      <div className="mb-5">
        <div className="flex items-center justify-between text-xs sm:text-sm font-semibold mb-2.5">
          <span className="inline-flex items-center gap-1.5 text-purple-700 dark:text-purple-300">
            {badgeText && (
              <span className="px-2.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-500/20 text-purple-700 dark:text-purple-200">
                {badgeText}
              </span>
            )}
          </span>
          <span className="text-slate-600 dark:text-slate-400">
            Question <strong className="text-slate-900 dark:text-white">{index + 1}</strong> of {total}
          </span>
        </div>

        <div className="h-3 w-full rounded-full bg-purple-100 dark:bg-white/10 overflow-hidden shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 via-purple-500 to-sky-500 transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex justify-between mt-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <span>{answeredCount} of {total} answered</span>
          <span>{progressPct}%</span>
        </div>
      </div>

      {/* Question Card */}
      <div
        key={current.id}
        className={`rounded-3xl bg-white/90 dark:bg-[#151326]/90 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-xl shadow-purple-500/10 dark:shadow-black/40 p-6 sm:p-8 ${
          direction === 'next' ? 'animate-slide-next' : 'animate-slide-prev'
        }`}
      >
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-fuchsia-100 via-purple-100 to-sky-100 dark:from-fuchsia-500/20 dark:via-purple-500/20 dark:to-sky-500/20 text-4xl mb-4 shadow-sm">
            {current.emoji}
          </div>
          <h2 className="font-display text-2xl sm:text-[28px] leading-snug font-bold text-slate-900 dark:text-white">
            {current.prompt}
          </h2>
        </div>

        {/* 4 Option Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {current.options.map((opt, idx) => {
            const isSelected = selected === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onSelectAnswer(current.id, opt.id);
                  setError(null);
                }}
                className={`relative group flex items-center gap-3.5 p-4 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer active:scale-[0.98] ${
                  isSelected
                    ? 'border-fuchsia-500 bg-gradient-to-r from-fuchsia-500/10 via-purple-500/10 to-sky-500/10 dark:from-fuchsia-500/20 dark:via-purple-500/20 dark:to-sky-500/20 shadow-md shadow-fuchsia-500/15'
                    : 'border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.04] hover:border-purple-300 dark:hover:border-purple-400/50 hover:bg-purple-50/50 dark:hover:bg-white/[0.08]'
                }`}
              >
                <span className="text-2xl shrink-0 select-none group-hover:scale-110 transition-transform">
                  {opt.emoji}
                </span>
                <span className={`font-semibold text-base flex-1 ${
                  isSelected ? 'text-purple-900 dark:text-white' : 'text-slate-800 dark:text-slate-100'
                }`}>
                  {opt.label}
                </span>
                <span className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${
                  isSelected
                    ? 'bg-gradient-to-r from-fuchsia-500 to-purple-600 text-white scale-100'
                    : 'border-2 border-slate-300 dark:border-white/20 text-transparent text-[10px] font-bold'
                }`}>
                  {isSelected ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : idx + 1}
                </span>
              </button>
            );
          })}
        </div>

        {error && (
          <p className="mt-4 text-center text-sm font-semibold text-rose-600 dark:text-rose-400 animate-pop-in">
            {error}
          </p>
        )}

        {/* Navigation Buttons */}
        <div className="mt-7 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goBack}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl font-semibold text-sm sm:text-base bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            {isFirst ? 'Exit' : 'Back'}
          </button>

          <button
            type="button"
            onClick={goNext}
            className={`inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl font-bold text-sm sm:text-base transition-all cursor-pointer shadow-lg ${
              selected
                ? 'bg-gradient-to-r from-fuchsia-500 via-purple-600 to-sky-500 hover:brightness-110 text-white shadow-purple-500/30 active:scale-[0.98]'
                : 'bg-slate-200 dark:bg-white/10 text-slate-500 dark:text-slate-400 shadow-none'
            }`}
          >
            {isLast ? finishLabel : 'Next'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <p className="hidden sm:block text-center text-[11px] text-slate-400 dark:text-slate-500 mt-4">
          Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono">1</kbd>–<kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono">4</kbd> to pick an answer and <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono">Enter</kbd> for next
        </p>
      </div>
    </div>
  );
}
