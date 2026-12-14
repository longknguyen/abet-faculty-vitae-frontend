# ABET Faculty Vitae frontend

React and TypeScript interface for uploading faculty CVs, reviewing extracted information and generating consistently formatted ABET faculty vitae.

## Requirements

- Node.js 24 LTS (`.nvmrc`)
- pnpm 12.11.2 through Corepack
- The backend on `http://localhost:8080`, or another target supplied through `VITE_DEV_API_TARGET`

```bash
corepack enable
corepack prepare pnpm@12.11.2 --activate
pnpm install --frozen-lockfile
pnpm dev
```

Copy `.env.example` to `.env.local` only when a local override is needed. All `VITE_*` values are public browser configuration and must never contain credentials or API keys.

### Local authentication

The backend provides an opt-in, loopback-only `dev` profile for testing this frontend without a
NetBadge round trip. Start the backend from its repository with:

```bash
./gradlew bootRun --args='--spring.profiles.active=dev'
```

Then start this frontend with `pnpm dev`. Keep `VITE_API_BASE_URL` empty so requests pass through
the Vite proxy. This exercises the real API client, runtime response validation, CSRF handling, and
database-backed onboarding flow; only the institutional login is replaced. See the backend README
for the `DEV_USER_*` settings used to switch identities and roles.

### First-time faculty onboarding

Test with a fresh `DEV_USER_EMAIL` and `DEV_USER_ROLES=FACULTY`. Open the frontend to see the
welcome and introduction, then confirm the prefilled name on **Information on File**. Saving the
profile reveals the three start options. With reduced motion enabled, the introduction opens
immediately.

**Import CV** requires a current review cycle and a faculty record in it. After an upload is
accepted, you can continue to **My Vitae** while it processes. **Build Manually** opens the
builder without a review cycle. **Paste CV Text** is marked **Coming Soon**. Reopening the app
returns you to the start options until a CV upload is accepted or a manual entry is saved. After
that, reopening the app takes you to **My Vitae**.

## Architecture

The source is organised by feature so domain types, API contracts, orchestration and presentation remain close together:

```text
src/
  app/                  application routing
  features/home/
    api/                HTTP and interface adapters
    components/         reusable feature presentation
    hooks/              feature orchestration
    model/              runtime schemas and domain logic
    pages/              route-level composition
  shared/
    components/         cross-feature UI primitives
    http/               authenticated HTTP boundary
  styles/               global Tailwind theme and primitives
```

Components never own server data. `HomeApi` is the boundary for backend operations, Zod validates all response data at runtime, and the page derives its faculty/admin composition from API-provided roles. The production adapter expects:

- `GET /api/home`

Faculty can import a CV or edit their vitae in the manual builder. Reviewing and confirming
extracted entries and verifying vitae still require additional UI work.

## Deployment

The deployed browser must use the frontend origin for API and NetBadge requests so its secure
session cookie is first-party. `vercel.ts` proxies only `/api`, `/login/saml2` and `/saml2` to the
backend; it does not expose a general-purpose proxy.

Configure `BACKEND_ORIGIN` in both the Vercel Preview and Production environments with the Heroku
application origin, without a trailing slash. Leave `VITE_API_BASE_URL` unset so browser requests
remain relative to the current Vercel deployment. Changes to Vercel environment variables require
a new deployment. During migration, an existing `VITE_API_BASE_URL` value is accepted as the
server-side proxy target, but production browser requests still remain same-origin.

The backend's SAML assertion consumer service must use the stable production frontend origin. The
identity provider must register that exact callback before the proxy-based login flow can be used:

```text
https://your-frontend.example.edu/login/saml2/sso/netbadge
```

## Quality checks

```bash
pnpm check
pnpm audit
```

`pnpm check` runs ESLint, strict TypeScript checking, Vitest and a production Vite build. GitHub Actions runs these checks for every push and pull request; CodeQL scans JavaScript and TypeScript on changes to `main` and weekly. Dependabot maintains pnpm and GitHub Actions dependencies.

See [SECURITY.md](SECURITY.md) for deployment and vulnerability-reporting guidance.
