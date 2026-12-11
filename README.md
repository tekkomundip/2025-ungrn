# Team project (LABSE lab)

Starting point for a practicum team project. The lab creates this repo for your team when the project is registered
in [tekkomundip/platform](https://github.com/tekkomundip/platform); you do not create it by hand.

- dev: `https://dev.labse.ce.undip.ac.id/<name>/` (live after your first merge to `main`)
- stg, prod: `https://<env>.labse.ce.undip.ac.id/<name>/` (live after your first promotion; 404 until then)

The code is a small Node.js app. Replace it with your own, in any language, as long as it keeps the contract below.
For a working example of the whole flow, see [tekkomundip/2026-hello](https://github.com/tekkomundip/2026-hello).

## The contract
Any language works. The app must:
1. build from the `Dockerfile` at the repo root,
2. run as a non-root numeric user (`USER 10001`) and not write outside `/tmp`,
3. listen on `$PORT`,
4. serve everything under `$BASE_PATH` (for example `/kasir-pintar`), use relative links, and redirect `$BASE_PATH` to `$BASE_PATH/`,
5. answer `GET $BASE_PATH/healthz` with HTTP 200 and JSON containing `"version": "$APP_VERSION"`,
6. read its database from `DATABASE_URL` (PostgreSQL 18, one database per environment, created by the lab).

The platform sets `PORT`, `BASE_PATH`, `APP_ENV` (`dev`/`stg`/`prod`), `APP_VERSION` (git sha) and `DATABASE_URL`.
Base path settings per framework: Next.js `basePath`, Vite `base`, Express `app.use(BASE_PATH, router)`,
Spring `server.servlet.context-path`, Django `FORCE_SCRIPT_NAME`, Laravel `APP_URL`.

## Flow
1. Branch, commit, open a PR. CI runs tests, renders the manifests and builds the image (not pushed).
2. Review and merge to `main`. CI pushes `ghcr.io/tekkomundip/<repo>:<sha>` and writes that sha to `deploy/dev.yaml`
   on branch `env/dev` (never on `main`, which only changes through reviewed PRs). Argo CD deploys it to dev within
   about two minutes.
3. Promote to stg: Actions, `promote`, Run workflow, `to: stg`. A bot opens a PR changing only `deploy/stg.yaml`.
   The `gate` check proves dev serves that exact version and is healthy. A teammate approves. Merge. Argo CD deploys.
4. Promote to prod the same way (`to: prod`); the gate now checks stg.
5. Roll back: Actions, `rollback`, pick the environment (and optionally a sha). A PR puts back the previous version;
   the gate only allows versions that ran in that environment before. Review, merge.

Who changed what is in the PR history; when it went live is in Argo CD (read-only UI on the lab tailnet).

## CI/CD
`.github/workflows/{ci,promote,rollback}.yml` are stubs that call the lab platform
([team-ci, team-deploy](https://github.com/tekkomundip/platform/tree/main/.github/workflows), ADR 0020). Do not edit them.
Tests run in the `Dockerfile` stage `test`.

## Files you own
- `src/`, `test/`, `Dockerfile`: your app.
- `deploy/values.yaml`: port, health path, database on/off, env vars, CPU and memory (max 512Mi).
  Schema: [values.schema.json](https://github.com/tekkomundip/platform/blob/main/charts/app/values.schema.json).
- `deploy/{dev,stg,prod}.yaml`: only the image tag. dev is written by CI on branch `env/dev`; stg and prod by
  promotion and rollback PRs.
- `.github/CODEOWNERS`: put your team here.

Never put secrets in this repo: it is public.

## Run locally
```bash
npm ci && npm test
BASE_PATH=/app npm start        # http://localhost:8080/app/
```
