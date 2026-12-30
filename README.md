# How Well Do You Know Me? 💜

A modern, playful, mobile-first friendship quiz web app built with **React**, **TypeScript**, **Tailwind CSS**, and a persistent **SQLite / Supabase** backend.

## Features

- **18 fun multiple-choice questions**, each with exactly 4 options and emoji accents
- **One question at a time** with smooth slide transitions, progress bar, Back/Next navigation, and keyboard shortcuts (`1`–`4` + `Enter`)
- **Unique, non-guessable shareable links** (`/quiz/:id`) with Copy Link & WhatsApp Share buttons
- **Privacy enforced server-side** — creator answers are never returned before a friend submits
- **Unlimited friends** — each submission is stored separately and never overwrites previous attempts
- **Exact compatibility calculation**: `(matching / total) × 100`
- **Animated results screen** with confetti for high scores, score-based fun messages, and a filterable question-by-question comparison table
- **Live leaderboard** ranking friends by compatibility percentage
- **Creator controls** — view all created quizzes and permanently delete a quiz & all responses (protected by a SHA-256 hashed creator token)
- **Dark & light mode**, mobile-first responsive layout

## Quick Start (Built-in SQLite Server — Zero Setup)

```bash
npm install
npm run build
npm start
```

Open `http://localhost:3001`. Data is stored persistently in `server/data/quiz.db` using Node's built-in `node:sqlite`.

For development with hot reload:
```bash
npm run dev:server   # Terminal 1 (http://localhost:3001)
npm run dev          # Terminal 2 (http://localhost:5173)
```

## Optional: Supabase Cloud Backend

1. Create a Supabase project.
2. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor.
3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Rebuild and run — the app automatically switches to Supabase RPCs with RLS enabled so creator answers stay private before submission.
