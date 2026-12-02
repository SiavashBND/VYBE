# VYBE

Monorepo for the VYBE platform. See `CLAUDE.md` for the project rules and `docs/` for specs.

## Quick start

```bash
pnpm install
cp .env.example .env
docker compose up -d
pnpm dev
```

- API: http://localhost:4000/api/v1 (health: `/health/live`, `/health/ready`)
- Web: http://localhost:3000
