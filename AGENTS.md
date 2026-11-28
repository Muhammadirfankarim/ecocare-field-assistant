# Agent Instructions (`AGENTS.md`)

- Always read `./engineering.md` before modifying schemas, sync logic, or export formats.
- Follow `atomic-commits` (one verified logical change per commit; never use `--no-verify`; never commit `.env.local`).
- Follow `security-audit` trust-boundary rules (never expose service-role keys, keep CSV formula neutralization intact, validate imported JSON with Zod).
- Run `npm test && npx tsc --noEmit && npm run build` after code changes before finalizing.
