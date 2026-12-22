# Plateau Radar - Per-lift training insights

Plateau Radar is an insight concept for per-lift trends, possible plateau and
fatigue patterns, and exploratory PR predictions. This repository is scaffolding
only; no trend detection or prediction features are implemented. Any future
insight must show its evidence, assumptions, and uncertainty.

The starter provides a responsive shell, server-side OAuth scaffolding, a typed
Hevy workout-events client, incremental sync primitives, transparent training
metrics, fictional demo data, and CI.

No Hevy logos or brand assets are included.

## Stack

- Next.js App Router and strict TypeScript
- Tailwind CSS, ESLint, Prettier, Vitest, and pnpm
- Node.js 24 LTS; deployable to Vercel

## Run locally

```powershell
pnpm install
Copy-Item .env.example .env.local
pnpm dev
```

The app starts in demo mode without Hevy credentials. `.env.example` contains
variable names only. In `.env.local`, set `DEMO_MODE=false` after configuring
OAuth to show the connected-account placeholder instead of sample data.

To make a 32-byte session encryption key in PowerShell:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Set the generated value as `SESSION_ENCRYPTION_KEY`; do not commit it. The
starter stores the encrypted OAuth session in an HttpOnly, SameSite cookie.
Use a unique encryption key in every deployment environment.

## Environment variables

| Variable                 | Purpose                                                                                                                           |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `DEMO_MODE`              | Set to `false` to disable fictional dashboard data. Defaults to demo mode.                                                        |
| `APP_URL`                | Application origin used to construct the OAuth callback URL.                                                                      |
| `HEVY_API_BASE_URL`      | Optional API origin. Defaults to the OpenAPI server `https://api.hevyapp.com`.                                                    |
| `HEVY_CLIENT_ID`         | OAuth client identifier from the Hevy Developer Portal.                                                                           |
| `HEVY_CLIENT_SECRET`     | OAuth client secret; server-side only.                                                                                            |
| `HEVY_AUTHORIZATION_URL` | Authorization endpoint copied from the current Hevy developer docs.                                                               |
| `HEVY_TOKEN_URL`         | Token endpoint copied from the current Hevy developer docs.                                                                       |
| `HEVY_OAUTH_SCOPES`      | Exact space-separated scopes approved for your app. Never guess scopes.                                                           |
| `HEVY_TOKEN_AUTH_METHOD` | OAuth client authentication method supported by your app: `client_secret_post` or `client_secret_basic`. Confirm in current docs. |
| `HEVY_OAUTH_PKCE`        | Set to `true` or `false` according to the current OAuth docs.                                                                     |
| `SESSION_ENCRYPTION_KEY` | Base64-encoded 32-byte key used to encrypt the session cookie.                                                                    |

The published OpenAPI spec provides an API-key header scheme and an HTTP
bearer scheme, but does not publish OAuth authorization/token URLs, OAuth scope
names, or a numeric rate limit. The OAuth flow therefore requires explicit
portal values; no URLs or scopes are guessed here. The standard callback URI
for this app is `${APP_URL}/api/hevy/callback`; register that exact URI with
your OAuth app.
Token refresh is not implemented because refresh-token behavior is not
described in the published spec. The OAuth setup makes PKCE and the token
endpoint client-authentication method explicit configuration choices rather
than assuming provider behavior.

## Hevy API notes

References:

- [Hevy Developer Docs](https://developers.hevy.com/docs)
- [Published OpenAPI spec](https://developers.hevy.com/openapi.json)
- [Hevy Labs rules](https://www.hevyapp.com/labs/rules/)

The OpenAPI spec lists `GET /v1/workouts/events` with `page`, `pageSize`, and
`since` query parameters. It documents a default page of `1`, default page
size of `10` (maximum `10`), default `since` of `1970-01-01T00:00:00Z`, and
events ordered newest-to-oldest. Events represent workout updates or deletes;
the response includes `page`, `page_count`, and `events`. `syncWorkoutEvents`
walks those pages and returns a cursor based on the newest event timestamp.
Persist the cursor and process events idempotently in your product; this
starter intentionally adds no database.

The OpenAPI spec does not state a numeric rate limit. The read-only API client
honors `Retry-After` and retries HTTP 429/503 responses with a small bounded
backoff; it does not claim or encode a Hevy quota. The API docs do not list
webhooks, so incremental sync uses the documented events feed.

The competition rules currently say the Developer Portal supports one app per
developer account. Separate GitHub repos do not create additional portal apps
or submissions.

## Routes

- `/` - product landing page
- `/connect` - OAuth setup status and connection link
- `/dashboard` - demo metrics or connected-account placeholder
- `/privacy` - privacy and data handling notes
- `/api/hevy/authorize` and `/api/hevy/callback` - OAuth authorization-code flow
- `/api/hevy/disconnect` - clear the encrypted local session

## Quality checks

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Screenshots

Add three product screenshots here before submission (the current UI is a
scaffold preview, not the finished Plateau Radar experience):

1. Landing page - `docs/screenshots/landing.png`
2. Dashboard - `docs/screenshots/dashboard.png`
3. Mobile view - `docs/screenshots/mobile.png`

## Judge testing steps

1. Open the deployed live link in a private browser window.
2. Visit `/dashboard`; confirm the clearly labeled fictional demo metrics load
   without an account or credentials. Plateau Radar insights are not
   implemented in this scaffold.
3. Resize to a phone viewport and check the landing, dashboard, and privacy
   pages for horizontal scrolling and readable controls.
4. Visit `/connect`; verify missing OAuth settings are surfaced without
   exposing secrets.
5. Once OAuth is configured and reviewed, test connect/disconnect with an empty
   Hevy account and verify the empty state.

## Deployment

Import the repository into Vercel and add the environment variables for the
deployment environment. Set `APP_URL` to the deployed origin, configure the
matching callback URI in the Hevy Developer Portal, and keep all secrets
server-only. Complete the privacy policy and Hevy integration review before
inviting real users.
