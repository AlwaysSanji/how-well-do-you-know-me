import { useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, PlusCircle, Trophy } from 'lucide-react';
import { getShareUrl, getWhatsAppShareUrl } from '../lib/scoring';

interface ShareCardProps {
  quizId: string;
  creatorName: string;
  onViewLeaderboard: () => void;
  onCreateAnother: () => void;
  onPreviewFriendLink: () => void;
}

export function ShareCard({
  quizId,
  creatorName,
  onViewLeaderboard,
  onCreateAnother,
  onPreviewFriendLink,
}: ShareCardProps) {
  const [copied, setCopied] = useState(false);
  const shareUrl = getShareUrl(quizId);
  const whatsappUrl = getWhatsAppShareUrl(quizId, creatorName);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-8 sm:py-12">
      <div className="rounded-3xl bg-white/90 dark:bg-[#151326]/90 backdrop-blur-xl border border-purple-200/70 dark:border-white/10 shadow-xl shadow-purple-500/15 p-6 sm:p-8 text-center animate-pop-in">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-gradient-to-br from-emerald-100 via-teal-100 to-sky-100 dark:from-emerald-500/20 dark:via-teal-500/20 dark:to-sky-500/20 text-5xl mb-4 animate-float-slow">
          🎉
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white mb-2">
          Your quiz is live, {creatorName}!
        </h1>
        <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base mb-6">
          Share this unique link with unlimited friends. Their answers stay separate and your answers stay hidden until they submit! 🔒
        </p>

        {/* Shareable link box */}
        <div className="rounded-2xl bg-purple-50/90 dark:bg-white/[0.06] border border-purple-200/80 dark:border-white/10 p-3 mb-4 flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            aria-label="Shareable quiz link"
            onClick={(e) => e.currentTarget.select()}
            className="flex-1 min-w-0 bg-transparent px-2 py-1.5 text-sm font-mono font-medium text-purple-900 dark:text-purple-200 focus:outline-none truncate"
          />
          <button
            type="button"
            onClick={handleCopy}
            className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold transition-all cursor-pointer ${
              copied
                ? 'bg-emerald-500 text-white'
                : 'bg-purple-600 hover:bg-purple-700 text-white'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy Link
              </>
            )}
          </button>
        </div>

        {/* Share buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl font-bold text-white bg-[#25D366] hover:bg-[#1ebe5d] shadow-lg shadow-emerald-500/25 transition-all active:scale-[0.98]"
          >
            <MessageCircle className="w-5 h-5 fill-current" />
            Share on WhatsApp
          </a>

          <button
            type="button"
            onClick={onViewLeaderboard}
            className="inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl font-bold text-white bg-gradient-to-r from-fuchsia-500 via-purple-600 to-sky-500 hover:brightness-110 shadow-lg shadow-purple-500/25 transition-all cursor-pointer active:scale-[0.98]"
          >
            <Trophy className="w-5 h-5" />
            View Leaderboard
          </button>
        </div>

        <div className="pt-5 border-t border-slate-200/70 dark:border-white/10 flex flex-wrap items-center justify-center gap-4 text-sm font-semibold">
          <button
            type="button"
            onClick={onPreviewFriendLink}
            className="inline-flex items-center gap-1.5 text-purple-600 dark:text-purple-300 hover:underline cursor-pointer"
          >
            <ExternalLink className="w-4 h-4" />
            Open friend view
          </button>
          <span className="text-slate-300 dark:text-white/20">•</span>
          <button
            type="button"
            onClick={onCreateAnother}
            className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            Create another quiz
          </button>
        </div>
      </div>
    </div>
  );
}
