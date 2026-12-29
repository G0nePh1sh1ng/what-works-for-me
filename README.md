# What Works for Me

Your Hevy log has already tested some of your theories about training. This app checks weekly sets, training days, rep range, rest days, exercise order and time of day against how each lift really went, and tells you what to do next, what could be luck, and what your log cannot answer.

![Sample report](docs/screenshots/report.png)

## Try it

```powershell
pnpm install
pnpm dev --port 3003
```

Open http://localhost:3003/sample. No Hevy account or settings needed.

## Is it right?

It was tested on 800 simulated lifters whose true answers are known. With nothing to find, 4% were told something was clear. See `/method` in the app, or [docs/METHOD.md](docs/METHOD.md).

## Turn on Hevy login

1. In the [Hevy developer portal](https://developers.hevy.com), create an app with the scopes `read-workout` and `read-exercise`, and the redirect `http://localhost:3003/api/hevy/callback`.
2. Copy `.env.example` to `.env.local`, fill it in, and set `DEMO_MODE=false` and `APP_URL=http://localhost:3003`.
3. Restart the app and choose "Check my log".

To try the login without credentials, run `node scripts/mock-hevy.mjs` and use the addresses it prints, with any text as the client ID and secret.

## Hosting

No database or disk is needed, so any host that runs Next.js will do. Reading a long history can take 20 seconds or more, so allow requests that long.

## Checks

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```
