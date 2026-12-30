import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'quiz.db');
const QUESTIONS_PATH = path.join(ROOT_DIR, 'shared', 'questions.json');

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';

// Load canonical questions
const QUESTIONS = JSON.parse(fs.readFileSync(QUESTIONS_PATH, 'utf-8'));
const QUESTION_MAP = new Map(QUESTIONS.map((q) => [q.id, q]));

// Ensure data directory exists and initialize SQLite database
fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec(`PRAGMA journal_mode = WAL;`);
db.exec(`PRAGMA foreign_keys = ON;`);

db.exec(`
  CREATE TABLE IF NOT EXISTS quizzes (
    id TEXT PRIMARY KEY,
    creator_name TEXT NOT NULL,
    creator_token_hash TEXT NOT NULL,
    answers_json TEXT NOT NULL,
    total_questions INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS submissions (
    id TEXT PRIMARY KEY,
    quiz_id TEXT NOT NULL,
    friend_name TEXT NOT NULL,
    mode TEXT NOT NULL DEFAULT 'classic',
    answers_json TEXT NOT NULL,
    predictions_json TEXT,
    matching_count INTEGER NOT NULL,
    different_count INTEGER NOT NULL,
    correct_predictions INTEGER,
    wrong_predictions INTEGER,
    total_questions INTEGER NOT NULL,
    compatibility INTEGER NOT NULL,
    knowledge_score INTEGER,
    created_at TEXT NOT NULL,
    FOREIGN KEY (quiz_id) REFERENCES quizzes(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_submissions_quiz_id
    ON submissions(quiz_id, compatibility DESC, created_at ASC);
`);

// Safe migrations for existing databases created before Guess Mode
const existingCols = new Set(
  db.prepare(`PRAGMA table_info(submissions)`).all().map((c) => c.name)
);
const migrations = [
  ['mode', `ALTER TABLE submissions ADD COLUMN mode TEXT NOT NULL DEFAULT 'classic'`],
  ['predictions_json', `ALTER TABLE submissions ADD COLUMN predictions_json TEXT`],
  ['correct_predictions', `ALTER TABLE submissions ADD COLUMN correct_predictions INTEGER`],
  ['wrong_predictions', `ALTER TABLE submissions ADD COLUMN wrong_predictions INTEGER`],
  ['knowledge_score', `ALTER TABLE submissions ADD COLUMN knowledge_score INTEGER`],
];
for (const [col, sql] of migrations) {
  if (!existingCols.has(col)) {
    db.exec(sql);
  }
}

// Helpers
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function makeId(bytes = 8, length = 10) {
  return crypto.randomBytes(bytes).toString('base64url').replace(/[-_]/g, '').slice(0, length);
}

function makeUniqueQuizId() {
  for (let i = 0; i < 10; i++) {
    const candidate = makeId(9, 10);
    if (candidate.length === 10) {
      const existing = db.prepare('SELECT 1 FROM quizzes WHERE id = ?').get(candidate);
      if (!existing) return candidate;
    }
  }
  return crypto.randomUUID().replace(/-/g, '').slice(0, 12);
}

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, X-Creator-Token',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

function readJsonBody(req) {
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
  if (typeof value !== 'string') {
    throw new Error(`${label} is required.`);
  }
  const trimmed = value.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 1) {
    throw new Error(`Please enter your ${label.toLowerCase()}.`);
  }
  if (trimmed.length > 40) {
    throw new Error(`${label} must be 40 characters or fewer.`);
  }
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
    if (!valid) {
      throw new Error(`Please answer: "${q.prompt}"`);
    }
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

function verifyCreator(quizRow, req) {
  const token = req.headers['x-creator-token'];
  if (!token || typeof token !== 'string') return false;
  const candidateHash = hashToken(token);
  const expectedBuf = Buffer.from(quizRow.creator_token_hash, 'hex');
  const actualBuf = Buffer.from(candidateHash, 'hex');
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

function serveStatic(req, res, pathname) {
  if (!fs.existsSync(DIST_DIR)) {
    res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Frontend build not found. Run `npm run build` first.');
    return;
  }

  const safePath = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '');
  let filePath = path.join(DIST_DIR, safePath);

  if (!path.extname(filePath) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, X-Creator-Token',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    });
    res.end();
    return;
  }

  try {
    // GET /api/health
    if (req.method === 'GET' && pathname === '/api/health') {
      return sendJson(res, 200, { status: 'ok', totalQuestions: QUESTIONS.length });
    }

    // GET /api/questions
    if (req.method === 'GET' && pathname === '/api/questions') {
      return sendJson(res, 200, { questions: QUESTIONS });
    }

    // POST /api/quizzes - create a new quiz
    if (req.method === 'POST' && pathname === '/api/quizzes') {
      const body = await readJsonBody(req);
      const creatorName = cleanName(body.creatorName, 'Name');
      const answers = validateAnswers(body.answers);

      const id = makeUniqueQuizId();
      const creatorToken = crypto.randomBytes(24).toString('base64url');
      const creatorTokenHash = hashToken(creatorToken);
      const createdAt = new Date().toISOString();

      db.prepare(`
        INSERT INTO quizzes (id, creator_name, creator_token_hash, answers_json, total_questions, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(id, creatorName, creatorTokenHash, JSON.stringify(answers), QUESTIONS.length, createdAt);

      return sendJson(res, 201, {
        id,
        creatorName,
        creatorToken,
        totalQuestions: QUESTIONS.length,
        createdAt,
      });
    }

    // Match /api/quizzes/:id
    const quizMatch = pathname.match(/^\/api\/quizzes\/([A-Za-z0-9_-]{6,32})$/);
    if (quizMatch) {
      const quizId = quizMatch[1];
      const quiz = db.prepare('SELECT id, creator_name, creator_token_hash, total_questions, created_at FROM quizzes WHERE id = ?').get(quizId);

      if (!quiz) {
        return sendJson(res, 404, { error: 'Quiz not found. It may have been deleted or the link is invalid.' });
      }

      // GET /api/quizzes/:id - public metadata only (NEVER returns creator answers!)
      if (req.method === 'GET') {
        const countRow = db.prepare('SELECT COUNT(*) AS count FROM submissions WHERE quiz_id = ?').get(quizId);
        const isCreator = verifyCreator(quiz, req);
        return sendJson(res, 200, {
          id: quiz.id,
          creatorName: quiz.creator_name,
          totalQuestions: quiz.total_questions,
          submissionsCount: Number(countRow?.count || 0),
          createdAt: quiz.created_at,
          isCreator,
          questions: QUESTIONS,
        });
      }

      // DELETE /api/quizzes/:id - creator-only deletion
      if (req.method === 'DELETE') {
        if (!verifyCreator(quiz, req)) {
          return sendJson(res, 403, { error: 'Only the quiz creator can delete this quiz.' });
        }
        db.prepare('DELETE FROM quizzes WHERE id = ?').run(quizId);
        return sendJson(res, 200, { deleted: true, id: quizId });
      }
    }

    // POST /api/quizzes/:id/submit - friend submits answers
    const submitMatch = pathname.match(/^\/api\/quizzes\/([A-Za-z0-9_-]{6,32})\/submit$/);
    if (req.method === 'POST' && submitMatch) {
      const quizId = submitMatch[1];
      const quiz = db.prepare('SELECT id, creator_name, answers_json, total_questions, created_at FROM quizzes WHERE id = ?').get(quizId);
      if (!quiz) {
        return sendJson(res, 404, { error: 'Quiz not found. It may have been deleted.' });
      }

      const body = await readJsonBody(req);
      const friendName = cleanName(body.friendName, 'Name');
      const mode = body.mode === 'guess' || body.predictions ? 'guess' : 'classic';
      const friendAnswers = validateAnswers(body.answers);
      const friendPredictions = mode === 'guess' ? validateAnswers(body.predictions) : null;
      const creatorAnswers = JSON.parse(quiz.answers_json);

      const {
        matchingCount,
        differentCount,
        correctPredictions,
        wrongPredictions,
        totalQuestions,
        compatibility,
        knowledgeScore,
        comparisons,
      } = buildComparison(creatorAnswers, friendAnswers, friendPredictions);

      const submissionId = makeId(10, 12);
      const createdAt = new Date().toISOString();

      db.prepare(`
        INSERT INTO submissions (
          id, quiz_id, friend_name, mode, answers_json, predictions_json,
          matching_count, different_count, correct_predictions, wrong_predictions,
          total_questions, compatibility, knowledge_score, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        submissionId,
        quizId,
        friendName,
        mode,
        JSON.stringify(friendAnswers),
        friendPredictions ? JSON.stringify(friendPredictions) : null,
        matchingCount,
        differentCount,
        correctPredictions,
        wrongPredictions,
        totalQuestions,
        compatibility,
        knowledgeScore,
        createdAt
      );

      return sendJson(res, 201, {
        submissionId,
        quizId,
        mode,
        creatorName: quiz.creator_name,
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
      const quiz = db.prepare('SELECT id, creator_name, creator_token_hash, total_questions, created_at FROM quizzes WHERE id = ?').get(quizId);
      if (!quiz) {
        return sendJson(res, 404, { error: 'Quiz not found. It may have been deleted.' });
      }

      const isCreator = verifyCreator(quiz, req);
      const rows = db.prepare(`
        SELECT id, friend_name, mode, matching_count, different_count,
               correct_predictions, wrong_predictions, total_questions,
               compatibility, knowledge_score, created_at
        FROM submissions
        WHERE quiz_id = ?
        ORDER BY compatibility DESC, COALESCE(knowledge_score, -1) DESC, matching_count DESC, created_at ASC
      `).all(quizId);

      return sendJson(res, 200, {
        quizId: quiz.id,
        creatorName: quiz.creator_name,
        totalQuestions: quiz.total_questions,
        createdAt: quiz.created_at,
        isCreator,
        entries: rows.map((row, idx) => ({
          rank: idx + 1,
          submissionId: row.id,
          friendName: row.friend_name,
          mode: row.mode || 'classic',
          matchingCount: row.matching_count,
          differentCount: row.different_count,
          correctPredictions: row.correct_predictions ?? null,
          wrongPredictions: row.wrong_predictions ?? null,
          totalQuestions: row.total_questions,
          compatibility: row.compatibility,
          knowledgeScore: row.knowledge_score ?? null,
          createdAt: row.created_at,
        })),
      });
    }

    // GET /api/quizzes/:id/results/:submissionId
    const resultMatch = pathname.match(/^\/api\/quizzes\/([A-Za-z0-9_-]{6,32})\/results\/([A-Za-z0-9_-]{6,32})$/);
    if (req.method === 'GET' && resultMatch) {
      const [, quizId, submissionId] = resultMatch;
      const quiz = db.prepare('SELECT id, creator_name, answers_json, total_questions FROM quizzes WHERE id = ?').get(quizId);
      if (!quiz) {
        return sendJson(res, 404, { error: 'Quiz not found.' });
      }
      const submission = db.prepare(`
        SELECT id, friend_name, mode, answers_json, predictions_json,
               matching_count, different_count, correct_predictions, wrong_predictions,
               total_questions, compatibility, knowledge_score, created_at
        FROM submissions
        WHERE id = ? AND quiz_id = ?
      `).get(submissionId, quizId);
      if (!submission) {
        return sendJson(res, 404, { error: 'Result not found.' });
      }

      const creatorAnswers = JSON.parse(quiz.answers_json);
      const friendAnswers = JSON.parse(submission.answers_json);
      const friendPredictions = submission.predictions_json
        ? JSON.parse(submission.predictions_json)
        : null;
      const { comparisons } = buildComparison(creatorAnswers, friendAnswers, friendPredictions);

      return sendJson(res, 200, {
        submissionId: submission.id,
        quizId: quiz.id,
        mode: submission.mode || 'classic',
        creatorName: quiz.creator_name,
        friendName: submission.friend_name,
        matchingCount: submission.matching_count,
        differentCount: submission.different_count,
        correctPredictions: submission.correct_predictions ?? null,
        wrongPredictions: submission.wrong_predictions ?? null,
        totalQuestions: submission.total_questions,
        compatibility: submission.compatibility,
        knowledgeScore: submission.knowledge_score ?? null,
        createdAt: submission.created_at,
        comparisons,
      });
    }

    if (pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'API endpoint not found.' });
    }

    serveStatic(req, res, pathname);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Something went wrong.';
    const status = message.includes('too large') ? 413 : 400;
    return sendJson(res, status, { error: message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`How Well Do You Know Me? server running at http://localhost:${PORT}`);
});
