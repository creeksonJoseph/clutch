# Clutch

Clutch is a competitive evolutionary deception game built on Reddit's Devvit Web platform.

Players investigate suspicious eggs, create forgeries to fool other judges, compete against familiar rivals, and influence how a shared bird species evolves. Each generation changes the host egg patterns, forcing everyone to adapt.

## The game

- **Investigate:** find the egg that does not belong in a nest.
- **Learn:** discover the patterns that distinguish genuine eggs from forgeries.
- **Forge:** create an imitation using the genuine host clutch as a reference.
- **Compete:** see which players and familiar rivals you fool, and which ones catch you.
- **Adapt:** contribute to an evolving ecosystem where future generations develop new egg patterns.

The intended experience is repeatable. Completing an introductory set of nests is a milestone, not the end of the game.

## Current implementation status

The current branch includes repeatable three-nest brood cycles, one forgery per cycle, unique multi-egg storage, fresh rival-pool replenishment, named rival inspections, personal egg history, a human Hall aggregated by player, a separate rival board, and an evolution view. CI has passed for repeatable broods, the game shell, and one-look investigation. Personal rival encounters and rematches are implemented and CI-verified. Reddit playtesting is still pending. The first rotating Rival Spotlight challenge is implemented and CI-verified. The Evolution page now compares real host clutches across generations and explains trait changes; CI passed. Skill-based Detective and Forger mastery tracks are implemented and CI-verified. The six named rivals now have custom illustrated portraits in the game. Rival portraits and tactile egg feedback have passed CI. Reddit playtesting remains.

See `clutch-docs/01-game-design.md` for the product vision, `docs/REPEATABLE_GAMEPLAY_DESIGN.md` for the repeatable-loop technical design, and `docs/PLAYER_JOURNEY_IMPLEMENTATION.md` for implementation status and the phased roadmap.

## Tech stack

- React 19, Tailwind CSS 4, Vite
- Node.js 24 serverless (Devvit), Hono
- Redis for persistent game state
- Seeded `mulberry32` RNG for deterministic generation content

## Commands

- `npm run dev`: Start a playtest server on Reddit
- `npm run build`: Build client and server
- `npm run deploy`: Upload a new version (private, do not publish)
- `npm run lint`: Run ESLint
- `npm run test`: Run Vitest tests
- `npm run test:types`: Run the TypeScript build

## Project structure

- `src/client/`: React game UI, components, state, and API client
- `src/server/`: Hono routes, Redis-backed game logic, scheduler
- `src/shared/`: game rules, generation, signatures, types
- `tests/`: automated tests
- `clutch-docs/`: game design and technical specifications
- `docs/`: implementation progress and project notes

## Hackathon notes

- Do not run `npx devvit publish`. Apps stay private for judging.
- Submit to Devpost with the app listing link and demo post link.
- Judging criteria: delightful UX, polish, Reddit community feel, and daily content.
