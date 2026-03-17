# Vercel + Render Deployment

This repository's working local stack is currently the top-level `frontend` app plus the top-level `backend` API. The monorepo `apps/web` and `apps/api` folders are scaffolded separately, but the locally running SaaS flow is wired through `frontend` and `backend`.

## Frontend on Vercel

Create a Vercel project from this repository and set the project's root directory to `frontend`.

Set these values in Vercel:

- Framework preset: `Vite`
- Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`

Set this environment variable:

- `VITE_API_BASE_URL=https://<your-render-api-domain>/api/v1`

The file `frontend/vercel.json` enables SPA deep-linking for React Router routes.

## Backend on Render

Create a Render Blueprint from the repository root and use `render.yaml`.

The Blueprint provisions:

- A Node web service for `backend`
- A managed PostgreSQL database
- A persistent disk mounted at `/opt/render/project/src/storage`
- A runtime startup path that matches local development by starting the API with `tsx`

After the Blueprint is created, set or confirm these backend environment variables in Render:

- `WEB_ORIGIN=https://<your-vercel-production-domain>`
- `WEB_ORIGIN_REGEX=^https://.*\\.vercel\\.app$`

Notes:

- `WEB_ORIGIN` is the primary production frontend origin.
- `WEB_ORIGIN_REGEX` allows Vercel preview deployments to call the API.
- The persistent disk is required because the backend currently uses `FILE_STORAGE_DRIVER=local` for evidence uploads.
- The Render service intentionally starts with `tsx src/server.ts` right now, because the repository's TypeScript compile step still has unrelated pre-existing type errors outside the deployment changes.

## First Production Launch

1. Deploy the Render Blueprint.
2. Copy the Render API URL.
3. Set `VITE_API_BASE_URL` in Vercel to `https://<render-url>/api/v1`.
4. Set `WEB_ORIGIN` in Render to your Vercel production URL.
5. Redeploy both services.

## Seed Data

Do not run the local seed script automatically in production, because it resets and repopulates data.

If you want demo data in a non-production environment, run a one-off Render shell command from `backend`:

```bash
npx tsx prisma/seed.ts
```

The seeded demo login is:

- Username: `admin`
- Password: `Admin@12345`
