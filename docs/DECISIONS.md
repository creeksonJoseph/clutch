# DECISIONS

2026-12-06: Use app name `clutch-nest-game` from devvit.json (already registered) instead of `clutch-eggs` from docs/02-architecture.md. Reason: app name already exists in devvit.json and is registered with Reddit.
2026-12-06: Replaced menu items: removed "Example form", added "Clutch: run a simulated season" -> /internal/menu/fast-forward. Reason: matches docs/02-architecture.md spec.
2026-12-06: Added scheduler block with daily-cycle cron `1 0 * * *` -> /internal/scheduler/daily-cycle. Reason: required for daily generation cycle per docs/02-architecture.md.
2026-12-06: Removed `forms` block (exampleForm) from devvit.json. Reason: not part of Clutch spec.
2026-12-06: Created folder tree per docs/02-architecture.md with stub files that compile. Reason: M0 scaffold milestone.