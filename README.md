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

## Put it online (Vercel Hobby, free)

Vercel's free plan is for non-commercial use, and it does not deploy a private repository that belongs to a GitHub organization. Make the repository public, move it to a personal account, or pay for Pro.

1. In Vercel, import the repository. Node 24 and every other build setting come from `package.json`.
2. Add these under Settings, Environment Variables, for Production. Mark the secret ones as sensitive.

| Variable                 | Value                                                                        |
| ------------------------ | ---------------------------------------------------------------------------- |
| `DEMO_MODE`              | `false`                                                                      |
| `APP_URL`                | The site's origin, such as `https://example.vercel.app`, with no path        |
| `HEVY_CLIENT_ID`         | From the Hevy developer portal                                               |
| `HEVY_CLIENT_SECRET`     | From the Hevy developer portal. Secret                                       |
| `SESSION_ENCRYPTION_KEY` | A new key, not the one from your laptop. Secret                              |
| `CONTACT_EMAIL`          | Optional. Shown on the privacy page, which links to GitHub Issues without it |

Make a key with `node -p "crypto.randomBytes(32).toString('base64')"`. 3. In the Hevy developer portal, set the redirect address to `<APP_URL>/api/hevy/callback`. 4. Deploy, then open `<APP_URL>/api/health`. It answers `{"status":"ok"}` when every setting is there. 5. Connect your own Hevy account once, then disconnect.

No database is needed. The report page may run for 300 seconds, the most the free plan allows. Finished reports stay in one server's memory for up to 15 minutes, so a reload that lands on another server reads Hevy again.

A setting changed later only takes effect after a new deployment. Changing `SESSION_ENCRYPTION_KEY` signs everybody out.

## Checks

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```
