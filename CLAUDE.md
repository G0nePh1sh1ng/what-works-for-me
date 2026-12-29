# Project guide

## Product direction

Tests which training choices moved a lifter's own lifts, and says what the log cannot tell. See docs/SPEC.md for the decisions and docs/METHOD.md for the statistics.

## Stack and commands

- Next.js App Router, React, strict TypeScript, Tailwind CSS, pnpm
- Run pnpm dev, pnpm lint, pnpm typecheck, pnpm test, and pnpm build
- After any change in src/lib/model, redo the accuracy table as docs/METHOD.md describes

## Privacy and quality

- Never commit .env*, keys, or tokens.
- Hevy's OAuth, scopes, limits and terms are published at https://developers.hevy.com. Check there, never guess.
- Read only. Ask for read-workout and read-exercise, nothing else.
- No database. Workouts are never stored or logged.
- Never word a finding as a cause. Never suggest an amount the lifter has not already done.
- Preserve the sample report, which needs no login.
