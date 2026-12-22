# Project guide

## Product direction

Plateau Radar is an insight concept for per-lift trends, potential plateau and
fatigue signals, and exploratory PR predictions. This repository is scaffolding
only; do not implement detection or predictions until explicitly requested.
Show evidence, assumptions, and uncertainty; do not present heuristic signals as
medical advice or definitive diagnoses.

## Stack and commands

- Next.js App Router, React, strict TypeScript, Tailwind CSS, pnpm
- ESLint and Prettier for code quality; Vitest for unit tests
- Node.js 24 LTS; intended deployment target is Vercel
- Run `pnpm dev`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`

## Hevy API notes

- [Developer docs](https://developers.hevy.com/docs)
- [OpenAPI document](https://developers.hevy.com/openapi.json)
- [Hevy Labs rules](https://www.hevyapp.com/labs/rules/)
- OpenAPI server URL: `https://api.hevyapp.com`
- Documented auth schemes: `api-key` request header and HTTP bearer
- Workout events: `GET /v1/workouts/events`; query `page`, `pageSize`, `since`
- Event page size defaults to 10 and has a documented maximum of 10; the feed
  is newest-first and exposes `page_count`
- No webhook endpoint appears in the published API spec; use the events feed
  for incremental sync
- The spec does not publish OAuth endpoint URLs, scope names, or a numeric
  request limit. Copy OAuth configuration from current official docs/portal;
  never invent scopes, endpoints, or quota values.
- Token refresh is not implemented because refresh-token behavior is not
  described in the published spec; configure PKCE and client-authentication
  behavior from the current official OAuth docs.
- Retry read requests only on 429/503, honor `Retry-After`, and use the bounded
  client backoff. Do not describe the fallback delay as a Hevy limit.
- Current Labs rules say only one developer portal app per account.

## Privacy and security

- Keep OAuth secrets and access tokens in server-only modules.
- Never add real values to `.env.example`, commit `.env*`, or print credentials.
- Use the encrypted HttpOnly session cookie; do not pass tokens to client props.
- Ask for minimum necessary access, process only what the feature requires,
  and provide clear disconnect, retention, and deletion behavior before launch.
- Do not use Hevy user data to train AI models or sell/share it outside the
  purposes allowed by Hevy Developer Terms.
- Do not add Hevy logos or brand assets without approval.

## Quality bar

- Keep API payloads typed and validate untrusted responses at boundaries.
- Make empty, loading, and error states explicit and accessible.
- Keep analytics pure and covered by tests.
- Preserve demo-mode operation without Hevy credentials.
- Do not implement product features until a specific app idea requests them.
- Test responsive layouts and verify `lint`, `typecheck`, `test`, and `build`.
