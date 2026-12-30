import { useState } from 'react';
import {
  Check,
  ChevronRight,
  Copy,
  MessageCircle,
  Play,
  RefreshCw,
  Trash2,
  Trophy,
} from 'lucide-react';
import { getShareUrl, getWhatsAppShareUrl } from '../lib/scoring';
import type { LeaderboardData } from '../types';

interface LeaderboardViewProps {
  data: LeaderboardData;
  onRefresh: () => void;
  onOpenResult: (submissionId: string) => void;
  onTakeQuiz: () => void;
  onDeleteQuiz: () => Promise<void>;
  refreshing: boolean;
}

function getMedal(rank: number): string {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return `#${rank}`;
}

export function LeaderboardView({
  data,
  onRefresh,
  onOpenResult,
  onTakeQuiz,
  onDeleteQuiz,
  refreshing,
}: LeaderboardViewProps) {
  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const shareUrl = getShareUrl(data.quizId);
  const whatsappUrl = getWhatsAppShareUrl(data.quizId, data.creatorName);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDeleteQuiz();
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete quiz.');
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 sm:py-10 space-y-5">
      {/* Header card */}
      <div className="rounded-3xl bg-white/90 dark:bg-[#151326]/90 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-xl shadow-purple-500/10 p-6 sm:p-8 animate-pop-in">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-100 via-yellow-100 to-orange-100 dark:from-amber-500/20 dark:via-yellow-500/20 dark:to-orange-500/20 flex items-center justify-center text-3xl shrink-0">
              🏆
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white leading-tight">
                {data.creatorName}&apos;s Leaderboard
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {data.entries.length === 0
                  ? 'No friends have played yet'
                  : `${data.entries.length} ${data.entries.length === 1 ? 'friend has' : 'friends have'} taken this quiz`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Quick share row */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              copied
                ? 'bg-emerald-500 text-white'
                : 'bg-purple-600 hover:bg-purple-700 text-white'
            }`}
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Link Copied!' : 'Copy Share Link'}
          </button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-[#25D366] hover:bg-[#1ebe5d] transition-colors"
          >
            <MessageCircle className="w-4 h-4 fill-current" />
            WhatsApp
          </a>

          {!data.isCreator && (
            <button
              type="button"
              onClick={onTakeQuiz}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold text-purple-700 dark:text-purple-200 bg-purple-100 hover:bg-purple-200 dark:bg-purple-500/20 dark:hover:bg-purple-500/30 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Take This Quiz
            </button>
          )}
        </div>
      </div>

      {/* Rankings list */}
      <div className="rounded-3xl bg-white/90 dark:bg-[#151326]/90 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-xl shadow-purple-500/10 p-5 sm:p-6 animate-slide-up">
        {data.entries.length === 0 ? (
          <div className="text-center py-10 px-4">
            <div className="text-5xl mb-3">💌</div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-1.5">
              Waiting for your first friend!
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
              Send your quiz link on WhatsApp or Instagram and watch your friends climb the compatibility leaderboard.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.entries.map((entry) => (
              <button
                key={entry.submissionId}
                type="button"
                onClick={() => onOpenResult(entry.submissionId)}
                className="w-full group flex items-center gap-3.5 p-4 rounded-2xl bg-slate-50/80 hover:bg-purple-50/80 dark:bg-white/[0.04] dark:hover:bg-white/[0.08] border border-slate-200/70 dark:border-white/10 transition-all text-left cursor-pointer"
              >
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-display font-bold shrink-0 ${
                  entry.rank <= 3 ? 'text-2xl bg-amber-100/80 dark:bg-amber-500/15' : 'text-sm bg-slate-200/70 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                }`}>
                  {getMedal(entry.rank)}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-bold text-base text-slate-900 dark:text-white truncate">
                      {entry.friendName}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-pink-500/15 text-pink-700 dark:text-pink-300">
                        ❤️ {entry.compatibility}%
                      </span>
                      {entry.knowledgeScore !== null && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300">
                          🧠 {entry.knowledgeScore}%
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="h-2 rounded-full bg-purple-100 dark:bg-white/10 overflow-hidden mb-1">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 via-purple-500 to-sky-500"
                      style={{ width: `${entry.compatibility}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <span>
                      {entry.matchingCount} matched
                      {entry.correctPredictions !== null
                        ? ` · ${entry.correctPredictions} guessed right`
                        : ` · ${entry.differentCount} different`}
                    </span>
                    <span>
                      {new Date(entry.createdAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  </div>
                </div>

                <ChevronRight className="w-5 h-5 text-slate-400 group-hover:text-purple-600 dark:group-hover:text-purple-300 transition-colors shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Creator delete section */}
      {data.isCreator && (
        <div className="rounded-3xl bg-rose-50/70 dark:bg-rose-500/10 border border-rose-200/80 dark:border-rose-400/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-sm text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
              <Trash2 className="w-4 h-4" />
              Delete Quiz & All Responses
            </h3>
            <p className="text-xs text-rose-700/80 dark:text-rose-300/80 mt-0.5">
              Permanently removes this quiz link and every friend&apos;s submission.
            </p>
            {deleteError && (
              <p className="text-xs font-semibold text-rose-600 dark:text-rose-300 mt-1.5">
                {deleteError}
              </p>
            )}
          </div>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="shrink-0 px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
            >
              Delete Quiz
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-rose-700 hover:bg-rose-800 text-white cursor-pointer disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Yes, Delete Forever'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-white/10 text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
