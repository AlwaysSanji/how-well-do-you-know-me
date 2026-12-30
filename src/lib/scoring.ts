export interface ScoreTier {
  title: string;
  emoji: string;
  message: string;
  gradient: string;
  badgeClass: string;
  confetti: boolean;
}

export function getScoreTier(percentage: number): ScoreTier {
  if (percentage >= 90) {
    return {
      title: 'Perfect Soul Connection ❤️',
      emoji: '❤️',
      message: 'Practically reading each other’s minds—this friendship is legendary!',
      gradient: 'from-fuchsia-500 via-pink-500 to-rose-500',
      badgeClass: 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-400/30',
      confetti: true,
    };
  }
  if (percentage >= 75) {
    return {
      title: 'You Two Are So Alike!',
      emoji: '👯',
      message: 'Same vibes, same taste, elite friendship energy.',
      gradient: 'from-emerald-500 via-teal-400 to-cyan-400',
      badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/30',
      confetti: true,
    };
  }
  if (percentage >= 50) {
    return {
      title: 'Good Chemistry!',
      emoji: '✨',
      message: 'You match on lots of favourites with just enough fun surprises.',
      gradient: 'from-violet-500 via-purple-500 to-pink-500',
      badgeClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-400/30',
      confetti: true,
    };
  }
  if (percentage >= 25) {
    return {
      title: 'Opposites Attract!',
      emoji: '🎭',
      message: 'Totally different picks—you definitely keep each other entertained!',
      gradient: 'from-amber-500 via-orange-500 to-rose-500',
      badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/30',
      confetti: false,
    };
  }
  return {
    title: 'Are You Even Friends? 😂',
    emoji: '😂',
    message: 'Almost zero overlap! You two urgently need a hangout to compare notes.',
    gradient: 'from-rose-500 via-pink-500 to-orange-400',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/30',
    confetti: false,
  };
}

export function getKnowledgeTier(percentage: number): ScoreTier {
  if (percentage >= 90) {
    return {
      title: 'You Know Them Inside Out!',
      emoji: '🧠',
      message: 'Unreal intuition! You nailed almost every single prediction.',
      gradient: 'from-sky-500 via-indigo-500 to-violet-500',
      badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-400/30',
      confetti: true,
    };
  }
  if (percentage >= 75) {
    return {
      title: 'Best Friend Material!',
      emoji: '🌟',
      message: 'You clearly pay attention—gold-medal friendship knowledge!',
      gradient: 'from-cyan-500 via-sky-500 to-blue-500',
      badgeClass: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-400/30',
      confetti: true,
    };
  }
  if (percentage >= 50) {
    return {
      title: 'You Know Them Pretty Well!',
      emoji: '👏',
      message: 'Solid guesses! A few curveballs slipped past you.',
      gradient: 'from-indigo-500 via-purple-500 to-sky-500',
      badgeClass: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-400/30',
      confetti: false,
    };
  }
  if (percentage >= 25) {
    return {
      title: 'You Need To Talk More!',
      emoji: '💬',
      message: 'Some wild guesses there—time for a proper catch-up chat!',
      gradient: 'from-amber-500 via-orange-500 to-pink-500',
      badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/30',
      confetti: false,
    };
  }
  return {
    title: 'Who Are You Again? 😂',
    emoji: '🫠',
    message: 'Plot twist—did you guess with your eyes closed?',
    gradient: 'from-rose-500 via-red-500 to-orange-500',
    badgeClass: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/30',
    confetti: false,
  };
}

export function getShareUrl(quizId: string): string {
  return `${window.location.origin}/quiz/${quizId}`;
}

export function getWhatsAppShareUrl(quizId: string, creatorName: string): string {
  const url = getShareUrl(quizId);
  const text = `Hey! 👋 I just made a "How Well Do You Know Me?" quiz. Guess my favourites AND see our compatibility score! 💜🧠\n${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function getResultWhatsAppUrl(
  quizId: string,
  creatorName: string,
  friendName: string,
  compatibility: number,
  knowledgeScore: number | null = null
): string {
  const url = getShareUrl(quizId);
  const text =
    knowledgeScore !== null
      ? `I (${friendName}) took ${creatorName}'s "How Well Do You Know Me?" challenge!\n❤️ Compatibility: ${compatibility}%\n🧠 How Well I Know Them: ${knowledgeScore}%\nCan you beat my score? 🔥\n${url}`
      : `I (${friendName}) got ${compatibility}% compatibility with ${creatorName} on "How Well Do You Know Me?"! 🔥 Can you beat my score?\n${url}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
