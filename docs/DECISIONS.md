# DECISIONS

2026-12-06: Use app name `clutch-nest-game` from devvit.json (already registered) instead of `clutch-eggs` from docs/02-architecture.md. Reason: app name already exists in devvit.json and is registered with Reddit.
2026-12-06: Replaced menu items: removed "Example form", added "Clutch: run a simulated season" -> /internal/menu/fast-forward. Reason: matches docs/02-architecture.md spec.
2026-12-06: Added scheduler block with daily-cycle cron `1 0 * * *` -> /internal/scheduler/daily-cycle. Reason: required for daily generation cycle per docs/02-architecture.md.
2026-12-06: Removed `forms` block (exampleForm) from devvit.json. Reason: not part of Clutch spec.
2026-12-06: Created folder tree per docs/02-architecture.md with stub files that compile. Reason: M0 scaffold milestone.
2026-12-06: createPost uses the default entrypoint (no `entry: 'game'`) so the post opens the splash in the feed; Play requests expanded mode `game`. Reason: intended design is splash inline, game expanded.
2026-12-06: Daily cycle guarded by `cycle:{YYYY-MM-DD}` atomic incrBy flag so reruns same day are no-ops. Reason: idempotency per T4.
2026-12-06: Simulated season catch rates over 5 generations were 0.41-0.58, inside the required 0.25-0.85 range; no bot-number tuning needed. Reason: verified against fake Redis.
2026-12-06: Judge reveal uses phased CSS animations (shake, crack, chick pop, egg eject) keyed off a reveal phase state, respects prefers-reduced-motion with 150ms fades, uses a seeded straw-stroke nest, and lays out on a 100dvh grid. Reason: T6 polish per docs/07.
2026-12-06: ResultCard polls /api/results every 20s while visible, animates shown/fooled with useCounter, shows Join r/{subreddit} from init, discusses via navigateTo(postUrl), and hides the Join button after a successful subscribe (subPrompted). Reason: T7 result card.
2026-12-06: EvolutionStrip draws an SVG line chart of catch rate over the last 8 generations (filled dots real, hollow dots simulated, bot season label) with the generation note under it, rendered on the result card. Reason: T8.
2026-12-06: Splash fetches /api/init, shows the 4 host eggs with a seeded wobble, title, sub line, Gen pill, one button (Play / See your egg / Log in to play disabled), no footer links; both HTML titles set to Clutch. Reason: T9.
2026-12-07: Hall of Forgers reads the generation's human-forgery hash, ranks entries with at least five inspections by fooled rate, and displays the top five; forge records capture the Reddit display name when available. Reason: T10 stretch feature without Redis key scanning.
