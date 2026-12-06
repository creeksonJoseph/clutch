# Clutch: build pack

Clutch is a daily game that runs inside a Reddit post. Players spot forged cuckoo eggs, then forge one of their own. The community's host eggs evolve each day based on which forgeries got caught. It is our entry for Reddit's Game of the Day Hackathon (Devvit Web).

Deadline: Dec 9 2026, 5:00am GMT+3 (Dec 8, 6:00pm PST). Treat Dec 8 evening in Nairobi as the real deadline.

## What is in this pack

| File | What it tells you |
|---|---|
| `CLAUDE.md` | Rules for Claude Code. Copy it to the repo root. |
| `01-game-design.md` | What the game is, the rules, scoring, what the player sees. |
| `02-architecture.md` | Stack, folder tree, `devvit.json`, how requests flow. |
| `03-genome-and-signature.md` | How an egg is stored, drawn, measured, and generated. The core of the game. |
| `04-data-model-redis.md` | Every Redis key, what it stores, which operations to use. |
| `05-api-spec.md` | Every HTTP endpoint with exact request and response shapes. |
| `06-daily-cycle-evolution-bots.md` | The daily job, the evolution algorithm, bot players, fast-forward. |
| `07-ui-spec.md` | Screens, layout, colors, fonts, animations, exact copy text. |
| `08-build-plan.md` | Milestones in order, tests, acceptance checks, deploy, submission. |

Read them in order. Each file assumes you read the ones before it.

## One-time setup (you, on your PC)

Prerequisites: Node.js (use the version in the template's `.nvmrc`), Git, a Reddit account, VS Code, Claude Code.

```bash
git clone https://github.com/reddit/devvit-template-react clutch
cd clutch
rm -rf .git
git init
git branch -M main
npm install
npx devvit login
```

Then:

1. Create a folder `docs/` in the repo and put files `01` to `08` in it.
2. Put `CLAUDE.md` in the repo root.
3. In `devvit.json`, set `"name"` to `clutch-eggs` (3 to 20 chars, lowercase letters, digits, hyphens). If it is taken, use `clutch-eggs-game`.
4. Run `npm run dev` once. If it says the app does not exist, run `npx devvit init --force` and then `npm run dev` again. If it asks you to finish developer account setup, open the page it shows, accept the terms, and choose the "check again" option.
5. Stop the dev server (Ctrl+C). Claude Code will restart it when needed.
6. Create a public subreddit for the game (for example `r/ClutchGame`). You will install the app there at the end.

## Kickoff prompt for Claude Code

Open a terminal in the repo, run `claude`, and paste:

```
Read CLAUDE.md, then read every file in docs/ in numeric order. Then execute docs/08-build-plan.md one milestone at a time, starting at M0. Do not ask me questions: decide, and write each decision into docs/DECISIONS.md. After each milestone run the quality gate from CLAUDE.md, fix everything it reports, and make a git commit. Stop after each milestone and print: what you built, what you verified, and what is next.
```

## Ground rules (short version)

- The player-facing game must work with zero other real players (judges will play alone). Bots fill the gap.
- Do NOT run `npx devvit publish`. The hackathon asks us not to submit the app for review. Uploading with `npm run deploy` is fine and stays private.
- No em dashes anywhere: not in the UI text, code comments, docs, or commit messages. Use a normal hyphen only if really needed.
