# Mark's Gambit

A turn-based tactics game with sealed simultaneous orders and printed-style turn reports. A birthday gift.

The single source of truth is [docs/MASTER-BRIEF.md](docs/MASTER-BRIEF.md). Defaults chosen while building are in [docs/assumptions.md](docs/assumptions.md).

## Commands
- `npm install`
- `npm run dev`: local server
- `npm test`: rules engine tests (Vitest)
- `npm run bot`: bot-versus-bot win rates per mission and difficulty
- `npm run e2e`: wins mission 1 through the interface (Playwright)
- `npm run build`: static site in `dist/`

## Layout
- `src/game/core/`: pure rules engine, no I/O
- `src/game/ui/`: SVG rendering and screens
- `src/game/config/`: content data. Personal text lives in `src/game/config/personal.json`.
- `tests/` mirrors `src/`

Deploy steps: [docs/runbooks/deploy.md](docs/runbooks/deploy.md).
