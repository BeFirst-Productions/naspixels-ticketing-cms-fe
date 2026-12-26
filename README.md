# NAS Pixels website

The Next.js site for NAS Pixels service tickets: the customer portal, the technicians' pages and the admin desk. Its data comes from the API in the Backend repository.

To run it, check out both repositories side by side as `Backend` and `Frontend`, with Node 24 and pnpm 9.15.9.

1. In `Backend`: `pnpm install`, copy `.env.example` to `.env` and fill it in, then `pnpm dev` (port 4000).
2. In `Frontend`: `pnpm install`, copy `.env.example` to `.env` and set the same `JWT_SECRET`, then `pnpm dev`.
3. Open http://localhost:3100. Use `localhost`, not `127.0.0.1`: the API refuses saves from any other address.

| Command | What it does |
|---|---|
| `pnpm typecheck`, `pnpm lint`, `pnpm build` | Checks before a release |
| `pnpm e2e` | The main journeys in Chrome, on a throwaway database; needs `Backend` beside this folder |

In the Backend repository: `docs/HANDOVER.md` (what hosting needs), `docs/PRODUCTION.md` (checklist), `docs/SCAFFOLD.md` (how it is built), `docs/DESIGN.md`.
