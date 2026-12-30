import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { del, get, list, put } from '@vercel/blob';

const QUESTIONS_PATH = path.join(process.cwd(), 'shared', 'questions.json');
const QUESTIONS = JSON.parse(fs.readFileSync(QUESTIONS_PATH, 'utf-8'));

function makeId(bytes = 8, length = 10) {
  return crypto.randomBytes(bytes).toString('base64url').replace(/[-_]/g, '').slice(0, length);
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Creator-Token');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 64 * 1024) {
        reject(new Error('Request payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

function cleanName(value, label = 'Name') {
  if (typeof value !== 'string') throw new Error(`${label} is required.`);
  const trimmed = value.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 1) throw new Error(`Please enter your ${label.toLowerCase()}.`);
  if (trimmed.length > 40) throw new Error(`${label} must be 40 characters or fewer.`);
  return trimmed;
}

function validateAnswers(answers) {
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
    throw new Error('Answers must be provided for all questions.');
  }
  const normalized = {};
  for (const q of QUESTIONS) {
    const val = answers[q.id];
    const valid = q.options.some((opt) => opt.id === val);
    if (!valid) throw new Error(`Please answer: "${q.prompt}"`);
    normalized[q.id] = val;
  }
  return normalized;
}

function buildComparison(creatorAnswers, friendAnswers, friendPredictions = null) {
  let matchingCount = 0;
  let correctPredictions = 0;
  const hasPredictions = Boolean(friendPredictions && typeof friendPredictions === 'object');

  const comparisons = QUESTIONS.map((q) => {
    const creatorOptId = creatorAnswers[q.id];
    const friendOptId = friendAnswers[q.id];
    const predictedOptId = hasPredictions ? friendPredictions[q.id] : null;
    const creatorOpt = q.options.find((o) => o.id === creatorOptId);
    const friendOpt = q.options.find((o) => o.id === friendOptId);
    const predictedOpt = predictedOptId ? q.options.find((o) => o.id === predictedOptId) : null;
    const isMatch = creatorOptId === friendOptId;
    const isPredictionCorrect = hasPredictions ? predictedOptId === creatorOptId : null;
    if (isMatch) matchingCount += 1;
    if (isPredictionCorrect) correctPredictions += 1;

    return {
      questionId: q.id,
      short: q.short,
      prompt: q.prompt,
      emoji: q.emoji,
      creatorOptionId: creatorOptId,
      creatorLabel: creatorOpt ? creatorOpt.label : 'Unknown',
      creatorEmoji: creatorOpt ? creatorOpt.emoji : '',
      friendOptionId: friendOptId,
      friendLabel: friendOpt ? friendOpt.label : 'Unknown',
      friendEmoji: friendOpt ? friendOpt.emoji : '',
      predictedOptionId: predictedOptId,
      predictedLabel: predictedOpt ? predictedOpt.label : null,
      predictedEmoji: predictedOpt ? predictedOpt.emoji : null,
      isMatch,
      isPredictionCorrect,
    };
  });

  const totalQuestions = QUESTIONS.length;
  const differentCount = totalQuestions - matchingCount;
  const compatibility = Math.round((matchingCount / totalQuestions) * 100);
  const wrongPredictions = hasPredictions ? totalQuestions - correctPredictions : null;
  const knowledgeScore = hasPredictions
    ? Math.round((correctPredictions / totalQuestions) * 100)
    : null;

  return {
    matchingCount,
    differentCount,
    correctPredictions: hasPredictions ? correctPredictions : null,
    wrongPredictions,
    totalQuestions,
    compatibility,
    knowledgeScore,
    comparisons,
  };
}

function verifyCreator(quiz, req) {
  const token = req.headers['x-creator-token'];
  if (!token || typeof token !== 'string') return false;
  const candidateHash = hashToken(token);
  const expectedBuf = Buffer.from(quiz.creatorTokenHash, 'hex');
  const actualBuf = Buffer.from(candidateHash, 'hex');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

async function readBlobJson(pathname) {
  const result = await get(pathname, { access: 'private' });
  if (!result || result.statusCode !== 200 || !result.stream) return null;
  const text = await new Response(result.stream).text();
  return JSON.parse(text);
}

async function writeBlobJson(pathname, data, overwrite = false) {
  await put(pathname, JSON.stringify(data), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: overwrite,
  });
}

async function listSubmissions(quizId) {
  const prefix = `submissions/${quizId}/`;
  const listed = await list({ prefix });
  const items = await Promise.all(
    listed.blobs.map(async (blob) => {
      try {
        return { pathname: blob.pathname, data: await readBlobJson(blob.pathname) };
      } catch {
        return null;
      }
    })
  );
  return items.filter((item) => item && item.data);
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Creator-Token');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `https://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  try {
    // GET /api/health
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { status: 'ok', storage: 'vercel-blob', totalQuestions: QUESTIONS.length });
    }

    // GET /api/questions
    if (req.method === 'GET' && pathname === '/api/questions') {
      return sendJson(res, 200, { questions: QUESTIONS });
    }

    // POST /api/quizzes
    if (req.method === 'POST' && pathname === '/api/quizzes') {
      const body = await readJsonBody(req);
      const creatorName = cleanName(body.creatorName, 'Name');
      const answers = validateAnswers(body.answers);

      const id = makeId(9, 10);
      const creatorToken = crypto.randomBytes(24).toString('base64url');
      const creatorTokenHash = hashToken(creatorToken);
      const createdAt = new Date().toISOString();

      await writeBlobJson(`quizzes/${id}.json`, {
        id,
        creatorName,
        creatorTokenHash,
        answers,
        totalQuestions: QUESTIONS.length,
        createdAt,
      });

      return sendJson(res, 201, {
        id,
        creatorName,
        creatorToken,
        totalQuestions: QUESTIONS.length,
        createdAt,
      });
    }

    // GET / DELETE /api/quizzes/:id
    const quizMatch = pathname.match(/^\/api\/quizzes\/([A-Za-z0-9_-]{6,32})$/);
    if (quizMatch) {
      const quizId = quizMatch[1];
      const quiz = await readBlobJson(`quizzes/${quizId}.json`);
      if (!quiz) {
        return sendJson(res, 404, { error: 'Quiz not found. It may have been deleted or the link is invalid.' });
      }

      if (req.method === 'GET') {
        const listed = await list({ prefix: `submissions/${quizId}/` });
        return sendJson(res, 200, {
          id: quiz.id,
          creatorName: quiz.creatorName,
          totalQuestions: quiz.totalQuestions,
          submissionsCount: listed.blobs.length,
          createdAt: quiz.createdAt,
          isCreator: verifyCreator(quiz, req),
          questions: QUESTIONS,
        });
      }

      if (req.method === 'DELETE') {
        if (!verifyCreator(quiz, req)) {
          return sendJson(res, 403, { error: 'Only the quiz creator can delete this quiz.' });
        }
        const listed = await list({ prefix: `submissions/${quizId}/` });
        const pathsToDelete = [`quizzes/${quizId}.json`, ...listed.blobs.map((b) => b.pathname)];
        await del(pathsToDelete);
        return sendJson(res, 200, { deleted: true, id: quizId });
      }
    }

    // POST /api/quizzes/:id/submit
    const submitMatch = pathname.match(/^\/api\/quizzes\/([A-Za-z0-9_-]{6,32})\/submit$/);
    if (req.method === 'POST' && submitMatch) {
      const quizId = submitMatch[1];
      const quiz = await readBlobJson(`quizzes/${quizId}.json`);
      if (!quiz) {
        return sendJson(res, 404, { error: 'Quiz not found. It may have been deleted.' });
      }

      const body = await readJsonBody(req);
      const friendName = cleanName(body.friendName, 'Name');
      const mode = body.mode === 'guess' || body.predictions ? 'guess' : 'classic';
      const friendAnswers = validateAnswers(body.answers);
      const friendPredictions = mode === 'guess' ? validateAnswers(body.predictions) : null;

      const {
        matchingCount,
        differentCount,
        correctPredictions,
        wrongPredictions,
        totalQuestions,
        compatibility,
        knowledgeScore,
        comparisons,
      } = buildComparison(quiz.answers, friendAnswers, friendPredictions);

      const submissionId = makeId(10, 12);
      const createdAt = new Date().toISOString();

      await writeBlobJson(`submissions/${quizId}/${submissionId}.json`, {
        id: submissionId,
        quizId,
        friendName,
        mode,
        answers: friendAnswers,
        predictions: friendPredictions,
        matchingCount,
        differentCount,
        correctPredictions,
        wrongPredictions,
        totalQuestions,
        compatibility,
        knowledgeScore,
        createdAt,
      });

      return sendJson(res, 201, {
        submissionId,
        quizId,
        mode,
        creatorName: quiz.creatorName,
        friendName,
        matchingCount,
        differentCount,
        correctPredictions,
        wrongPredictions,
        totalQuestions,
        compatibility,
        knowledgeScore,
        createdAt,
        comparisons,
      });
    }

    // GET /api/quizzes/:id/leaderboard
    const leaderboardMatch = pathname.match(/^\/api\/quizzes\/([A-Za-z0-9_-]{6,32})\/leaderboard$/);
    if (req.method === 'GET' && leaderboardMatch) {
      const quizId = leaderboardMatch[1];
      const quiz = await readBlobJson(`quizzes/${quizId}.json`);
      if (!quiz) {
        return sendJson(res, 404, { error: 'Quiz not found. It may have been deleted.' });
      }

      const items = await listSubmissions(quizId);
      const sorted = items
        .map((i) => i.data)
        .sort((a, b) => {
          if (b.compatibility !== a.compatibility) return b.compatibility - a.compatibility;
          const kb = b.knowledgeScore ?? -1;
          const ka = a.knowledgeScore ?? -1;
          if (kb !== ka) return kb - ka;
          return String(a.createdAt).localeCompare(String(b.createdAt));
        });

      return sendJson(res, 200, {
        quizId: quiz.id,
        creatorName: quiz.creatorName,
        totalQuestions: quiz.totalQuestions,
        createdAt: quiz.createdAt,
        isCreator: verifyCreator(quiz, req),
        entries: sorted.map((row, idx) => ({
          rank: idx + 1,
          submissionId: row.id,
          friendName: row.friendName,
          mode: row.mode || 'classic',
          matchingCount: row.matchingCount,
          differentCount: row.differentCount,
          correctPredictions: row.correctPredictions ?? null,
          wrongPredictions: row.wrongPredictions ?? null,
          totalQuestions: row.totalQuestions,
          compatibility: row.compatibility,
          knowledgeScore: row.knowledgeScore ?? null,
          createdAt: row.createdAt,
        })),
      });
    }

    // GET /api/quizzes/:id/results/:submissionId
    const resultMatch = pathname.match(/^\/api\/quizzes\/([A-Za-z0-9_-]{6,32})\/results\/([A-Za-z0-9_-]{6,32})$/);
    if (req.method === 'GET' && resultMatch) {
      const [, quizId, submissionId] = resultMatch;
      const quiz = await readBlobJson(`quizzes/${quizId}.json`);
      if (!quiz) return sendJson(res, 404, { error: 'Quiz not found.' });

      const submission = await readBlobJson(`submissions/${quizId}/${submissionId}.json`);
      if (!submission) return sendJson(res, 404, { error: 'Result not found.' });

      const { comparisons } = buildComparison(
        quiz.answers,
        submission.answers,
        submission.predictions ?? null
      );

      return sendJson(res, 200, {
        submissionId: submission.id,
        quizId: quiz.id,
        mode: submission.mode || 'classic',
        creatorName: quiz.creatorName,
        friendName: submission.friendName,
        matchingCount: submission.matchingCount,
        differentCount: submission.differentCount,
        correctPredictions: submission.correctPredictions ?? null,
        wrongPredictions: submission.wrongPredictions ?? null,
        totalQuestions: submission.totalQuestions,
        compatibility: submission.compatibility,
        knowledgeScore: submission.knowledgeScore ?? null,
        createdAt: submission.createdAt,
        comparisons,
      });
    }

    return sendJson(res, 404, { error: 'API endpoint not found.' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Something went wrong.';
    return sendJson(res, 400, { error: message });
  }
}
