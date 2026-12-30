import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Brain,
  CheckCircle2,
  Download,
  Heart,
  Image as ImageIcon,
  Loader2,
  MessageCircle,
  PlusCircle,
  Share2,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { getKnowledgeTier, getResultWhatsAppUrl, getScoreTier } from '../lib/scoring';
import { dataUrlToFile, generateShareCardDataUrl, triggerDownload } from '../lib/shareCard';
import type { QuizResult } from '../types';

interface ResultViewProps {
  result: QuizResult;
  onViewLeaderboard: () => void;
  onCreateOwn: () => void;
}

function ScoreRing({
  value,
  label,
  emoji,
  gradientId,
  colorA,
  colorB,
  subtext,
  tierTitle,
  tierMessage,
  badgeClass,
}: {
  value: number;
  label: string;
  emoji: string;
  gradientId: string;
  colorA: string;
  colorB: string;
  subtext: string;
  tierTitle: string;
  tierMessage: string;
  badgeClass: string;
}) {
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (value / 100) * circumference;

  return (
    <div className="rounded-3xl bg-slate-50/80 dark:bg-white/[0.04] border border-purple-200/60 dark:border-white/10 p-5 flex flex-col items-center text-center">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-3">
        {emoji} {label}
      </p>

      <div className="relative inline-flex items-center justify-center mb-3.5">
        <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140">
          <circle
            cx="70"
            cy="70"
            r={radius}
            stroke="currentColor"
            strokeWidth="12"
            fill="none"
            className="text-purple-100 dark:text-white/10"
          />
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colorA} />
              <stop offset="100%" stopColor={colorB} />
            </linearGradient>
          </defs>
          <circle
            cx="70"
            cy="70"
            r={radius}
            stroke={`url(#${gradientId})`}
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={strokeOffset}
            style={{ transition: 'stroke-dashoffset 80ms linear' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-4xl font-bold text-slate-900 dark:text-white leading-none">
            {value}%
          </span>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1">
            {subtext}
          </span>
        </div>
      </div>

      <span
        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold border mb-2 ${badgeClass}`}
      >
        {tierTitle}
      </span>
      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-[230px]">
        {tierMessage}
      </p>
    </div>
  );
}

export function ResultView({ result, onViewLeaderboard, onCreateOwn }: ResultViewProps) {
  const isGuessMode = result.mode === 'guess' && result.knowledgeScore !== null;
  const [displayCompat, setDisplayCompat] = useState(0);
  const [displayKnowledge, setDisplayKnowledge] = useState(0);
  const [filter, setFilter] = useState<'all' | 'match' | 'diff' | 'pred_ok' | 'pred_no'>('all');

  // Shareable image card state
  const [cardOpen, setCardOpen] = useState(false);
  const [cardUrl, setCardUrl] = useState<string | null>(null);
  const [generatingCard, setGeneratingCard] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const compatTier = getScoreTier(result.compatibility);
  const knowledgeTier = isGuessMode ? getKnowledgeTier(result.knowledgeScore!) : null;

  useEffect(() => {
    const targetCompat = result.compatibility;
    const targetKnowledge = result.knowledgeScore ?? 0;
    const duration = 1100;
    const start = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayCompat(Math.round(eased * targetCompat));
      if (isGuessMode) {
        setDisplayKnowledge(Math.round(eased * targetKnowledge));
      }
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };
    frameId = requestAnimationFrame(tick);

    const celebrate =
      compatTier.confetti || Boolean(knowledgeTier && knowledgeTier.confetti);
    if (celebrate) {
      const timer = setTimeout(() => {
        confetti({
          particleCount: 85,
          spread: 75,
          origin: { y: 0.52 },
        });
      }, 300);
      return () => {
        cancelAnimationFrame(frameId);
        clearTimeout(timer);
      };
    }

    return () => cancelAnimationFrame(frameId);
  }, [result.compatibility, result.knowledgeScore, isGuessMode, compatTier.confetti, knowledgeTier]);

  const handleOpenShareCard = async () => {
    setCardOpen(true);
    setShareNote(null);
    if (cardUrl) return;
    setGeneratingCard(true);
    try {
      const url = await generateShareCardDataUrl(result);
      setCardUrl(url);
    } catch {
      setShareNote('Could not generate share card image.');
    } finally {
      setGeneratingCard(false);
    }
  };

  const handleDownloadCard = () => {
    if (!cardUrl) return;
    const safeName = `${result.friendName}-and-${result.creatorName}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    triggerDownload(cardUrl, `know-me-${safeName}.png`);
    setShareNote('Image saved! Post it to your Instagram Story or WhatsApp Status ✨');
  };

  const handleNativeShareCard = async () => {
    if (!cardUrl) return;
    try {
      const file = await dataUrlToFile(cardUrl, 'know-me-result.png');
      const shareText = isGuessMode
        ? `${result.friendName} × ${result.creatorName} — ❤️ Compatibility: ${result.compatibility}% | 🧠 Knowledge: ${result.knowledgeScore}%`
        : `${result.friendName} × ${result.creatorName} — ❤️ Compatibility: ${result.compatibility}%`;
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'How Well Do You Know Me?',
          text: shareText,
        });
        return;
      }
      handleDownloadCard();
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        handleDownloadCard();
      }
    }
  };

  const filteredComparisons = result.comparisons.filter((item) => {
    if (filter === 'match') return item.isMatch;
    if (filter === 'diff') return !item.isMatch;
    if (filter === 'pred_ok') return item.isPredictionCorrect === true;
    if (filter === 'pred_no') return item.isPredictionCorrect === false;
    return true;
  });

  const whatsappUrl = getResultWhatsAppUrl(
    result.quizId,
    result.creatorName,
    result.friendName,
    result.compatibility,
    result.knowledgeScore
  );

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-10 space-y-6">
      {/* Combined Results Hero */}
      <div className="rounded-3xl bg-white/90 dark:bg-[#151326]/90 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-xl shadow-purple-500/15 p-6 sm:p-8 text-center animate-pop-in">
        <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-purple-600 dark:text-purple-300 mb-1.5">
          {result.friendName} × {result.creatorName}
        </p>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-6">
          {isGuessMode ? 'Your Two-Score Results! 🎉' : `Your Compatibility: ${result.compatibility}% ❤️`}
        </h1>

        {/* Score Rings Grid */}
        <div
          className={`grid gap-4 mb-6 ${
            isGuessMode ? 'grid-cols-1 sm:grid-cols-2' : 'max-w-sm mx-auto grid-cols-1'
          }`}
        >
          <ScoreRing
            value={displayCompat}
            label="Compatibility"
            emoji="❤️"
            gradientId="compatRingGrad"
            colorA="#ec4899"
            colorB="#d946ef"
            subtext={`${result.matchingCount}/${result.totalQuestions} matched`}
            tierTitle={compatTier.title}
            tierMessage={compatTier.message}
            badgeClass={compatTier.badgeClass}
          />

          {isGuessMode && knowledgeTier && (
            <ScoreRing
              value={displayKnowledge}
              label="How Well You Know Them"
              emoji="🧠"
              gradientId="knowledgeRingGrad"
              colorA="#0ea5e9"
              colorB="#6366f1"
              subtext={`${result.correctPredictions ?? 0}/${result.totalQuestions} guessed right`}
              tierTitle={knowledgeTier.title}
              tierMessage={knowledgeTier.message}
              badgeClass={knowledgeTier.badgeClass}
            />
          )}
        </div>

        {/* Summary pills */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 mb-6 text-xs sm:text-sm font-bold">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-400/25">
            <Heart className="w-4 h-4 fill-current" />
            {result.matchingCount} Match · {result.differentCount} Different
          </span>

          {isGuessMode && (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-sky-50 dark:bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-200/80 dark:border-sky-400/25">
              <Brain className="w-4 h-4" />
              {result.correctPredictions ?? 0} Right · {result.wrongPredictions ?? 0} Wrong Guesses
            </span>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={handleOpenShareCard}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl font-bold text-sm text-white bg-gradient-to-r from-pink-500 via-fuchsia-500 to-indigo-500 hover:brightness-110 shadow-lg shadow-fuchsia-500/25 transition-all cursor-pointer active:scale-[0.98]"
          >
            <ImageIcon className="w-4.5 h-4.5" />
            Share Results Card
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl font-bold text-sm text-white bg-[#25D366] hover:bg-[#1ebe5d] shadow-md shadow-emerald-500/25 transition-all"
          >
            <MessageCircle className="w-4.5 h-4.5 fill-current" />
            WhatsApp
          </a>

          <button
            type="button"
            onClick={onViewLeaderboard}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl font-bold text-sm text-purple-700 dark:text-purple-200 bg-purple-100 hover:bg-purple-200 dark:bg-purple-500/20 dark:hover:bg-purple-500/30 transition-colors cursor-pointer"
          >
            <Trophy className="w-4.5 h-4.5" />
            Leaderboard
          </button>

          <button
            type="button"
            onClick={onCreateOwn}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl font-bold text-sm text-white bg-gradient-to-r from-fuchsia-500 via-purple-600 to-sky-500 hover:brightness-110 shadow-md shadow-purple-500/25 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4.5 h-4.5" />
            Create Your Own
          </button>
        </div>
      </div>

      {/* Detailed Question-by-Question Comparison */}
      <div className="rounded-3xl bg-white/90 dark:bg-[#151326]/90 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-xl shadow-purple-500/10 p-5 sm:p-7 animate-slide-up">
        <div className="flex flex-col gap-3 mb-5">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              Question-by-Question Breakdown
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {isGuessMode
                ? `See ${result.creatorName}'s original answer, your guess, and your own pick`
                : 'Every question side by side'}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {([
              { id: 'all', label: `All (${result.totalQuestions})` },
              ...(isGuessMode
                ? [
                    { id: 'pred_ok' as const, label: `Guessed Right (${result.correctPredictions ?? 0})` },
                    { id: 'pred_no' as const, label: `Missed (${result.wrongPredictions ?? 0})` },
                  ]
                : []),
              { id: 'match', label: `Match (${result.matchingCount})` },
              { id: 'diff', label: `Different (${result.differentCount})` },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  filter === tab.id
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Responsive Card Grid for Guess Mode (clean on mobile & desktop!) */}
        {isGuessMode ? (
          <div className="space-y-3">
            {filteredComparisons.map((item) => (
              <div
                key={item.questionId}
                className="rounded-2xl bg-slate-50/80 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div className="font-bold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span>{item.emoji}</span>
                    <span>{item.short}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.isPredictionCorrect ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-400/30">
                        <Brain className="w-3 h-3" />
                        Guess Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/30">
                        <XCircle className="w-3 h-3" />
                        Guess Wrong
                      </span>
                    )}

                    {item.isMatch ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30">
                        <CheckCircle2 className="w-3 h-3" />
                        Match
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-400/30">
                        <XCircle className="w-3 h-3" />
                        Different
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs sm:text-sm">
                  <div className="rounded-xl bg-white dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/10 px-3 py-2">
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
                      {result.creatorName}&apos;s Answer
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {item.creatorEmoji} {item.creatorLabel}
                    </span>
                  </div>

                  <div
                    className={`rounded-xl border px-3 py-2 ${
                      item.isPredictionCorrect
                        ? 'bg-sky-50/70 dark:bg-sky-500/10 border-sky-200/80 dark:border-sky-400/25'
                        : 'bg-amber-50/70 dark:bg-amber-500/10 border-amber-200/80 dark:border-amber-400/25'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">
                      Your Prediction
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {item.predictedEmoji} {item.predictedLabel}
                    </span>
                  </div>

                  <div
                    className={`rounded-xl border px-3 py-2 ${
                      item.isMatch
                        ? 'bg-emerald-50/70 dark:bg-emerald-500/10 border-emerald-200/80 dark:border-emerald-400/25'
                        : 'bg-rose-50/70 dark:bg-rose-500/10 border-rose-200/80 dark:border-rose-400/25'
                    }`}
                  >
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-0.5">
                      Your Answer
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {item.friendEmoji} {item.friendLabel}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-left border-separate border-spacing-y-2">
              <thead>
                <tr className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="pb-1 px-3">Question</th>
                  <th className="pb-1 px-3">{result.creatorName}</th>
                  <th className="pb-1 px-3">{result.friendName}</th>
                  <th className="pb-1 px-3 text-right">Result</th>
                </tr>
              </thead>
              <tbody>
                {filteredComparisons.map((item) => (
                  <tr
                    key={item.questionId}
                    className={`rounded-2xl transition-colors ${
                      item.isMatch
                        ? 'bg-emerald-50/80 dark:bg-emerald-500/10'
                        : 'bg-rose-50/70 dark:bg-rose-500/10'
                    }`}
                  >
                    <td className="py-3 px-3 rounded-l-2xl text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100">
                      <span className="mr-1.5">{item.emoji}</span>
                      {item.short}
                    </td>
                    <td className="py-3 px-3 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200">
                      <span className="mr-1">{item.creatorEmoji}</span>
                      {item.creatorLabel}
                    </td>
                    <td className="py-3 px-3 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200">
                      <span className="mr-1">{item.friendEmoji}</span>
                      {item.friendLabel}
                    </td>
                    <td className="py-3 px-3 rounded-r-2xl text-right whitespace-nowrap">
                      {item.isMatch ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Match
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-400/30">
                          <XCircle className="w-3.5 h-3.5" />
                          Different
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filteredComparisons.length === 0 && (
          <p className="text-center py-8 text-sm font-medium text-slate-500 dark:text-slate-400">
            No questions in this filter yet.
          </p>
        )}
      </div>

      {/* Shareable Results Card Modal */}
      {cardOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          onClick={() => setCardOpen(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#151326] border border-purple-200/60 dark:border-white/15 shadow-2xl p-5 animate-pop-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">
                Shareable Results Card ✨
              </h3>
              <button
                type="button"
                onClick={() => setCardOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/20 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden bg-slate-900 aspect-[4/5] flex items-center justify-center mb-4 border border-white/10">
              {generatingCard ? (
                <div className="flex flex-col items-center text-white/80 gap-2">
                  <Loader2 className="w-8 h-8 animate-spin" />
                  <span className="text-xs font-semibold">Generating card...</span>
                </div>
              ) : cardUrl ? (
                <img
                  src={cardUrl}
                  alt="Shareable friendship quiz results card"
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-xs text-rose-300 px-4 text-center">{shareNote}</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 mb-2.5">
              <button
                type="button"
                disabled={!cardUrl}
                onClick={handleNativeShareCard}
                className="inline-flex items-center justify-center gap-1.5 py-3 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-fuchsia-500 via-purple-600 to-sky-500 hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                Share
              </button>

              <button
                type="button"
                disabled={!cardUrl}
                onClick={handleDownloadCard}
                className="inline-flex items-center justify-center gap-1.5 py-3 rounded-2xl text-sm font-bold bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-900 dark:text-white disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-2xl text-xs font-bold text-white bg-[#25D366] hover:bg-[#1ebe5d]"
            >
              <MessageCircle className="w-4 h-4 fill-current" />
              Share Score on WhatsApp
            </a>

            {shareNote && cardUrl && (
              <p className="text-center text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-2.5">
                {shareNote}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
