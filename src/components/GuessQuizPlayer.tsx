import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Brain, Check, Heart } from 'lucide-react';
import type { AnswersMap, QuizQuestion } from '../types';

interface GuessQuizPlayerProps {
  creatorName: string;
  questions: QuizQuestion[];
  predictions: AnswersMap;
  answers: AnswersMap;
  onSelectPrediction: (questionId: string, optionId: string) => void;
  onSelectAnswer: (questionId: string, optionId: string) => void;
  onComplete: () => void;
  onCancel?: () => void;
}

function getPredictPrompt(question: QuizQuestion, creatorName: string): string {
  switch (question.id) {
    case 'ice_cream':
      return `What do you think ${creatorName}'s favourite ice cream flavour is?`;
    case 'season':
      return `What do you think ${creatorName}'s favourite season is?`;
    case 'weekend':
      return `What do you think ${creatorName}'s ideal weekend is?`;
    case 'food':
      return `What do you think ${creatorName}'s favourite food is?`;
    case 'vacation':
      return `What's ${creatorName}'s preferred vacation?`;
    case 'drink':
      return `What's ${creatorName}'s go-to drink?`;
    case 'time_of_day':
      return `Which person do you think ${creatorName} is?`;
    case 'movie_genre':
      return `Which movie genre does ${creatorName} pick first?`;
    case 'pet':
      return `What's ${creatorName}'s dream pet?`;
    case 'superpower':
      return `Which superpower would ${creatorName} pick?`;
    case 'music':
      return `What's ${creatorName}'s favourite music vibe?`;
    case 'texting':
      return `How do you think ${creatorName} replies to messages?`;
    case 'sweet_snack':
      return `What's ${creatorName}'s midnight craving?`;
    case 'social_app':
      return `Which app steals most of ${creatorName}'s screen time?`;
    case 'hangout':
      return `What's ${creatorName}'s favourite way to hang out?`;
    case 'color':
      return `What's ${creatorName}'s signature colour vibe?`;
    case 'spending':
      return `If ${creatorName} wins sudden free cash, first move?`;
    case 'mood_lifter':
      return `What cheers ${creatorName} up instantly?`;
    default:
      return `What do you think ${creatorName} picked for "${question.short}"?`;
  }
}

function getOwnPrompt(question: QuizQuestion): string {
  switch (question.id) {
    case 'ice_cream':
      return `What's YOUR favourite ice cream flavour?`;
    case 'season':
      return `What's YOUR favourite season?`;
    case 'weekend':
      return `What's YOUR ideal weekend?`;
    case 'food':
      return `What's YOUR favourite food?`;
    case 'vacation':
      return `What's YOUR preferred vacation?`;
    case 'drink':
      return `What's YOUR go-to drink?`;
    case 'time_of_day':
      return `Which person are YOU?`;
    case 'movie_genre':
      return `What kind of movie do YOU pick first?`;
    case 'pet':
      return `Pick YOUR dream pet!`;
    case 'superpower':
      return `Which superpower would YOU pick?`;
    case 'music':
      return `What's YOUR favourite music vibe?`;
    case 'texting':
      return `How do YOU reply to messages?`;
    case 'sweet_snack':
      return `Pick YOUR midnight craving!`;
    case 'social_app':
      return `Which app steals most of YOUR screen time?`;
    case 'hangout':
      return `Best way for YOU to hang out with friends?`;
    case 'color':
      return `Pick YOUR signature colour vibe!`;
    case 'spending':
      return `YOU suddenly win free cash. First move?`;
    case 'mood_lifter':
      return `What cheers YOU up instantly?`;
    default:
      return question.prompt;
  }
}

export function GuessQuizPlayer({
  creatorName,
  questions,
  predictions,
  answers,
  onSelectPrediction,
  onSelectAnswer,
  onComplete,
  onCancel,
}: GuessQuizPlayerProps) {
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState<'predict' | 'own'>('predict');
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [error, setError] = useState<string | null>(null);

  const current = questions[index];
  const total = questions.length;
  const isFirst = index === 0;
  const isLast = index === total - 1;

  const selectedPrediction = predictions[current.id];
  const selectedOwn = answers[current.id];
  const activeSelection = step === 'predict' ? selectedPrediction : selectedOwn;

  const completedPairs = questions.filter((q) => Boolean(predictions[q.id] && answers[q.id])).length;
  const progressUnits = index * 2 + (step === 'own' ? 2 : 1);
  const progressPct = Math.round((progressUnits / (total * 2)) * 100);

  const handleSelect = (optionId: string) => {
    setError(null);
    if (step === 'predict') {
      onSelectPrediction(current.id, optionId);
    } else {
      onSelectAnswer(current.id, optionId);
    }
  };

  const goNext = () => {
    if (step === 'predict') {
      if (!selectedPrediction) {
        setError(`Guess what ${creatorName} picked first! 🧠`);
        return;
      }
      setError(null);
      setDirection('next');
      setStep('own');
      return;
    }

    if (!selectedOwn) {
      setError('Pick YOUR own answer to continue! ❤️');
      return;
    }

    setError(null);
    if (isLast) {
      onComplete();
    } else {
      setDirection('next');
      setIndex((i) => Math.min(i + 1, total - 1));
      setStep('predict');
    }
  };

  const goBack = () => {
    setError(null);
    if (step === 'own') {
      setDirection('prev');
      setStep('predict');
    } else if (isFirst) {
      onCancel?.();
    } else {
      setDirection('prev');
      setIndex((i) => Math.max(i - 1, 0));
      setStep('own');
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const num = Number(e.key);
      if (num >= 1 && num <= 4) {
        const opt = current.options[num - 1];
        if (opt) handleSelect(opt.id);
      } else if (e.key === 'Enter' && activeSelection) {
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const isPredict = step === 'predict';

  return (
    <div className="max-w-xl mx-auto px-4 py-6 sm:py-10">
      {/* Top badge & progress */}
      <div className="mb-5">
        <div className="flex items-center justify-between text-xs sm:text-sm font-semibold mb-2.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200">
            <Brain className="w-3.5 h-3.5" />
            Guess &amp; Compare Mode
          </span>
          <span className="text-slate-600 dark:text-slate-400">
            Question <strong className="text-slate-900 dark:text-white">{index + 1}</strong> of {total}
          </span>
        </div>

        <div className="h-3 w-full rounded-full bg-purple-100 dark:bg-white/10 overflow-hidden shadow-inner">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-fuchsia-500 transition-all duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="flex justify-between mt-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <span>{completedPairs} of {total} completed</span>
          <span>{progressPct}%</span>
        </div>
      </div>

      {/* Stepper tabs */}
      <div className="grid grid-cols-2 gap-2.5 mb-4">
        <button
          type="button"
          onClick={() => {
            setDirection('prev');
            setStep('predict');
            setError(null);
          }}
          className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold border-2 transition-all cursor-pointer ${
            isPredict
              ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/20 text-indigo-800 dark:text-indigo-100 shadow-sm'
              : 'border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400'
          }`}
        >
          <Brain className="w-4 h-4 shrink-0" />
          <span className="truncate">1. Guess {creatorName}</span>
          {selectedPrediction && (
            <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3] shrink-0" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            if (!selectedPrediction) {
              setError(`Guess what ${creatorName} picked first! 🧠`);
              return;
            }
            setDirection('next');
            setStep('own');
            setError(null);
          }}
          className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold border-2 transition-all cursor-pointer ${
            !isPredict
              ? 'border-fuchsia-500 bg-fuchsia-50 dark:bg-fuchsia-500/20 text-fuchsia-800 dark:text-fuchsia-100 shadow-sm'
              : 'border-slate-200/80 dark:border-white/10 bg-white/60 dark:bg-white/[0.04] text-slate-600 dark:text-slate-400'
          }`}
        >
          <Heart className="w-4 h-4 shrink-0" />
          <span className="truncate">2. Your Answer</span>
          {selectedOwn && (
            <Check className="w-3.5 h-3.5 text-emerald-500 stroke-[3] shrink-0" />
          )}
        </button>
      </div>

      {/* Question Card */}
      <div
        key={`${current.id}-${step}`}
        className={`rounded-3xl bg-white/90 dark:bg-[#151326]/90 backdrop-blur-xl border shadow-xl p-6 sm:p-8 ${
          isPredict
            ? 'border-indigo-200/80 dark:border-indigo-400/25 shadow-indigo-500/10'
            : 'border-fuchsia-200/80 dark:border-fuchsia-400/25 shadow-fuchsia-500/10'
        } ${direction === 'next' ? 'animate-slide-next' : 'animate-slide-prev'}`}
      >
        <div className="text-center mb-6">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-3 ${
              isPredict
                ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300'
                : 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/20 dark:text-fuchsia-300'
            }`}
          >
            {isPredict ? (
              <>
                <Brain className="w-3.5 h-3.5" />
                Step 1 · Predict {creatorName}&apos;s Answer
              </>
            ) : (
              <>
                <Heart className="w-3.5 h-3.5" />
                Step 2 · Pick Your Own Answer
              </>
            )}
          </div>

          <div className="flex justify-center mb-3">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-fuchsia-100 via-purple-100 to-sky-100 dark:from-fuchsia-500/20 dark:via-purple-500/20 dark:to-sky-500/20 text-3xl shadow-sm">
              {current.emoji}
            </div>
          </div>

          <h2 className="font-display text-2xl sm:text-[26px] leading-snug font-bold text-slate-900 dark:text-white">
            {isPredict ? getPredictPrompt(current, creatorName) : getOwnPrompt(current)}
          </h2>
        </div>

        {/* 4 Option Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {current.options.map((opt, idx) => {
            const isSelected = activeSelection === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelect(opt.id)}
                className={`relative group flex items-center gap-3.5 p-4 rounded-2xl border-2 text-left transition-all duration-200 cursor-pointer active:scale-[0.98] ${
                  isSelected
                    ? isPredict
                      ? 'border-indigo-500 bg-indigo-500/10 dark:bg-indigo-500/20 shadow-md shadow-indigo-500/15'
                      : 'border-fuchsia-500 bg-fuchsia-500/10 dark:bg-fuchsia-500/20 shadow-md shadow-fuchsia-500/15'
                    : 'border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.04] hover:border-purple-300 dark:hover:border-purple-400/50 hover:bg-purple-50/50 dark:hover:bg-white/[0.08]'
                }`}
              >
                <span className="text-2xl shrink-0 select-none group-hover:scale-110 transition-transform">
                  {opt.emoji}
                </span>
                <span
                  className={`font-semibold text-base flex-1 ${
                    isSelected
                      ? 'text-slate-900 dark:text-white'
                      : 'text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {opt.label}
                </span>
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${
                    isSelected
                      ? isPredict
                        ? 'bg-indigo-600 text-white'
                        : 'bg-fuchsia-600 text-white'
                      : 'border-2 border-slate-300 dark:border-white/20 text-transparent text-[10px] font-bold'
                  }`}
                >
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
            {isFirst && isPredict ? 'Exit' : 'Back'}
          </button>

          <button
            type="button"
            onClick={goNext}
            className={`inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl font-bold text-sm sm:text-base transition-all cursor-pointer shadow-lg ${
              activeSelection
                ? isPredict
                  ? 'bg-gradient-to-r from-indigo-500 to-purple-600 hover:brightness-110 text-white shadow-indigo-500/30 active:scale-[0.98]'
                  : 'bg-gradient-to-r from-fuchsia-500 via-purple-600 to-sky-500 hover:brightness-110 text-white shadow-purple-500/30 active:scale-[0.98]'
                : 'bg-slate-200 dark:bg-white/10 text-slate-500 dark:text-slate-400 shadow-none'
            }`}
          >
            {isPredict ? 'Next: Your Answer' : isLast ? 'See Both Scores' : 'Next Question'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <p className="hidden sm:block text-center text-[11px] text-slate-400 dark:text-slate-500 mt-4">
          Tip: Press <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono">1</kbd>–<kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono">4</kbd> to pick and <kbd className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 font-mono">Enter</kbd> to continue
        </p>
      </div>
    </div>
  );
}
