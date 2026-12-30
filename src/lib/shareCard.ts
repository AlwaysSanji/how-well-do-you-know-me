import type { QuizResult } from '../types';
import { getKnowledgeTier, getScoreTier } from './scoring';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawScoreRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  pct: number,
  colorA: string,
  colorB: string
) {
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';

  // Background track
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  // Foreground progress arc
  const grad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  grad.addColorStop(0, colorA);
  grad.addColorStop(1, colorB);
  ctx.beginPath();
  ctx.strokeStyle = grad;
  ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * Math.max(0, Math.min(100, pct))) / 100);
  ctx.stroke();
}

export async function generateShareCardDataUrl(result: QuizResult): Promise<string> {
  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  // Ensure fonts are ready if loaded
  try {
    await document.fonts.ready;
  } catch {
    // ignore
  }

  // Deep vibrant gradient background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#140c2e');
  bg.addColorStop(0.5, '#2b1354');
  bg.addColorStop(1, '#0e2a4c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft glowing orbs
  const orb1 = ctx.createRadialGradient(180, 220, 10, 180, 220, 420);
  orb1.addColorStop(0, 'rgba(232, 121, 249, 0.35)');
  orb1.addColorStop(1, 'rgba(232, 121, 249, 0)');
  ctx.fillStyle = orb1;
  ctx.fillRect(0, 0, width, height);

  const orb2 = ctx.createRadialGradient(900, 1100, 10, 900, 1100, 460);
  orb2.addColorStop(0, 'rgba(56, 189, 248, 0.30)');
  orb2.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = orb2;
  ctx.fillRect(0, 0, width, height);

  // Main glass card
  roundRect(ctx, 64, 72, width - 128, height - 144, 52);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.stroke();

  // Brand badge
  roundRect(ctx, width / 2 - 235, 130, 470, 56, 28);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  ctx.fillStyle = '#e9d5ff';
  ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✨ HOW WELL DO YOU KNOW ME? ✨', width / 2, 167);

  // Participants names
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 62px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  const namesLine = `${result.friendName}  ×  ${result.creatorName}`;
  ctx.fillText(namesLine.slice(0, 30), width / 2, 285);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.8)';
  ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    result.knowledgeScore !== null ? 'Two-Score Friendship Challenge' : 'Friendship Compatibility Result',
    width / 2,
    336
  );

  const compatTier = getScoreTier(result.compatibility);
  const knowledgeTier =
    result.knowledgeScore !== null ? getKnowledgeTier(result.knowledgeScore) : null;

  if (result.knowledgeScore !== null && knowledgeTier) {
    // Dual score cards side-by-side
    const cardW = 420;
    const cardH = 540;
    const gap = 36;
    const startX = (width - (cardW * 2 + gap)) / 2;
    const startY = 415;

    // Left: Compatibility
    roundRect(ctx, startX, startY, cardW, cardH, 36);
    ctx.fillStyle = 'rgba(236, 72, 153, 0.14)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
    ctx.stroke();

    ctx.fillStyle = '#fbcfe8';
    ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('❤️ COMPATIBILITY', startX + cardW / 2, startY + 62);

    drawScoreRing(ctx, startX + cardW / 2, startY + 235, 112, result.compatibility, '#f472b6', '#e879f9');
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 84px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`${result.compatibility}%`, startX + cardW / 2, startY + 260);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 26px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(compatTier.title, startX + cardW / 2, startY + 425);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `${result.matchingCount} / ${result.totalQuestions} matched`,
      startX + cardW / 2,
      startY + 474
    );

    // Right: Friendship Knowledge
    const rightX = startX + cardW + gap;
    roundRect(ctx, rightX, startY, cardW, cardH, 36);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.35)';
    ctx.stroke();

    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 24px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('🧠 KNOWLEDGE', rightX + cardW / 2, startY + 62);

    drawScoreRing(ctx, rightX + cardW / 2, startY + 235, 112, result.knowledgeScore, '#38bdf8', '#818cf8');
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 84px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`${result.knowledgeScore}%`, rightX + cardW / 2, startY + 260);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 24px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(knowledgeTier.title, rightX + cardW / 2, startY + 425);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.font = '600 22px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(
      `${result.correctPredictions ?? 0} / ${result.totalQuestions} guessed right`,
      rightX + cardW / 2,
      startY + 474
    );
  } else {
    // Classic single centered score card
    roundRect(ctx, 180, 415, width - 360, 540, 40);
    ctx.fillStyle = 'rgba(236, 72, 153, 0.14)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.35)';
    ctx.stroke();

    ctx.fillStyle = '#fbcfe8';
    ctx.font = '700 30px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText('❤️ COMPATIBILITY', width / 2, 490);

    drawScoreRing(ctx, width / 2, 680, 130, result.compatibility, '#f472b6', '#38bdf8');
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 98px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`${result.compatibility}%`, width / 2, 710);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 34px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(compatTier.title, width / 2, 870);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.font = '600 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillText(`${result.matchingCount} / ${result.totalQuestions} answers matched`, width / 2, 916);
  }

  // Highlight fun takeaway line
  ctx.fillStyle = '#f1f5f9';
  ctx.font = '600 30px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    result.knowledgeScore !== null
      ? 'Think you know me better? Take the quiz!'
      : 'How well do we actually match? Try it!',
    width / 2,
    1068
  );

  // Pill CTA with branding
  roundRect(ctx, width / 2 - 280, 1110, 560, 72, 36);
  const pillGrad = ctx.createLinearGradient(width / 2 - 280, 0, width / 2 + 280, 0);
  pillGrad.addColorStop(0, '#d946ef');
  pillGrad.addColorStop(0.5, '#8b5cf6');
  pillGrad.addColorStop(1, '#0ea5e9');
  ctx.fillStyle = pillGrad;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 28px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Know Me? · Share Your Score', width / 2, 1156);

  ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
  ctx.font = '500 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(window.location.host, width / 2, 1228);

  return canvas.toDataURL('image/png');
}

export async function dataUrlToFile(dataUrl: string, filename: string): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], filename, { type: 'image/png' });
}

export function triggerDownload(dataUrl: string, filename: string): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
