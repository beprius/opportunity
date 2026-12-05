# Database, RLS and API tests

These tests run the SQL migrations on a disposable PostgreSQL database with a small emulation of the
Supabase platform objects (`supabase-shim.sql`: roles `anon` / `authenticated`, `auth.users`, `auth.uid()`,
`auth.jwt()`, Supabase default privileges) and impersonate users exactly as PostgREST does.

```bash
# PostgreSQL ≥ 15 reachable as postgres/postgres on localhost (Docker example):
docker run -d --name opp-pg -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:16
WITH_SEED=1 tests/db/apply.sh            # recreates database "opportunity_test"
npm run test:db
```
In GitHub Actions the same is done by `.github/workflows/ci.yml` (service container `postgres:16`).
