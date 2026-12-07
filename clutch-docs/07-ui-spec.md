# 07 - UI spec

Visual identity: a **field naturalist's notebook brought to life**. Warm paper, ink, straw nests, and eggs that look hand-painted. Avoid glossy gradients, glassy cards, purple, emoji, and stock icon packs. Subtle natural shading is allowed inside illustrated scenes. Game navigation uses small custom SVG icons; the world is drawn from SVG shapes and CSS.

## 7.1 Design tokens (`src/client/styles/tokens.css`)

```css
:root {
  --paper: #F3EAD8;       /* page background */
  --paper-2: #E8DCC3;     /* panels, inactive tabs */
  --ink: #1E1B16;         /* main text, buttons */
  --ink-soft: #4A4338;    /* secondary text */
  --straw: #C9A66B;       /* nest strokes, rules */
  --straw-dark: #7A5A24;  /* small text on paper (contrast 5.3:1) */
  --nest: #5B4528;        /* nest bowl */
  --moss: #34502F;        /* success */
  --rust: #A83A24;        /* picked, fooled, errors */
  --radius: 14px;
  --gap: 12px;
  --shadow: 0 2px 0 rgba(30, 27, 22, 0.18);   /* flat hard shadow only */
  --font-display: 'Fraunces', Georgia, serif;
  --font-ui: 'DM Sans', system-ui, sans-serif;
}
```

Rules:
- Body text 16px `--font-ui`, color `--ink`. Titles `--font-display`, weight 600. Notes in `--ink-soft`.
- Buttons: height 48px, background `--ink`, text `--paper`, radius `--radius`, `--shadow`. Secondary button: transparent, 2px `--ink` border. Pressed: translateY(2px), no shadow.
- Reddit users use light and dark mode. Do NOT switch themes: the paper look is the identity. Make sure it never reads as broken in dark mode by giving the root element its own background (`background: var(--paper)`).

Fonts (bundled, no network):

```ts
import '@fontsource/fraunces/600.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/600.css';
```

Import these in both `splash.tsx` and `game.tsx`.

## 7.2 Layout rules

- Root: `height: 100dvh; min-width: 0; display: grid;`. On narrow screens, use a centered `max-width: 520px` shell with header, independently scrolling main area, and bottom dock. At `min-width: 760px`, remove the width cap and use a two-column layout: header across the top, vertical game navigation on the left, and a padded independently scrolling content area on the right. Reserve scrollbar space and keep content clear of the scrollbar with right padding. The game dock stays visible.
- Egg sizes are never hard-coded. Use `clamp(56px, 18vw, 96px)` for nest eggs, bounded further by height: `min(that, 11dvh)`.
- Tap targets at least 44x44 px.
- Header (row 1): left `Clutch` wordmark (display font, 20px), right a small pill: `Gen 14` (and `Archive` pill in `--straw-dark` outline when `archive`).
- Navigation: four destinations with custom SVG icons for Nest, Your Egg, Hall, and Evolution. On phones, use a compact bottom dock with labels. On desktop, use a vertical left-side navigation with horizontal icon-and-label items and a restrained active indicator. Keep labels visible and understandable.

## 7.3 Screens

### Splash (inline in feed)

Must make sense in two seconds. Height is set by the template's inline post; design for about 320px wide by 180 to 360px tall and do not scroll.

- Row of the 4 host eggs (`Clutch.tsx`, small, slight random tilt from seed, a gentle idle wobble every 4 seconds).
- Title: `Clutch` (display, 28px). Sub line: `A cuckoo hid a fake in the nest.` Pill: `Generation 14`.
- One button: `Play`, `Continue playing`, or `Forge your egg` depending on the current brood. Completing a brood never locks the player out.
- Button calls `requestExpandedMode(event.nativeEvent, 'game')` (verify import and signature in the template).

### Judge screen

Top area: the small cuckoo guide, one instruction line `Find the egg that doesn't belong.`, and a three-step brood progress indicator. Show the current brood and nest number.

Center: `Nest.tsx`, an illustrated nest scene with five eggs placed at `(22, 38) (50, 30) (78, 38) (36, 68) (64, 68)`. Each egg gets a fixed tilt from its index. The nest bowl is an SVG ellipse with straw strokes; the scene uses restrained natural shading and foliage details. Egg selection has a slight lift and scale response, with a clear selected state. Reduced-motion settings remove the transform animation.

Flow:
1. Tap an egg to select it. The selection gets a clear outline.
2. The player may use one close look per nest. `inspectEggAgainstClutch` compares the selected egg's strongest trait deviation with the genuine host clutch and returns a non-conclusive clue. It must not reveal the answer.
3. The player can accuse the selected egg with `Accuse this egg`. If they skip the close look, they can accuse immediately.
4. After a close look, the selection is locked for that nest. The player cannot inspect multiple eggs for free.
5. The server judges the accusation and the existing reveal animation plays.

The one-line clue appears in a small field-note panel. The player still owns the decision; a close look is useful evidence, not an answer key.

### Reveal animation (nest)

Caught (picked egg is the fake):
1. 0 ms: picked egg scales to 1.06 and gets a 3px `--rust` outline.
2. 250 ms: egg shakes (rotate +/-4 degrees, 3 times, 300 ms total).
3. 600 ms: a jagged crack path draws across the egg (`stroke-dashoffset` from full to 0, 300 ms).
4. 900 ms: a small cuckoo chick (SVG: round body `--straw`, open beak `--rust`, one eye) pops up from the egg with a 200 ms spring.
5. 1000 ms: banner text `Caught it.` (display, 24px, `--moss`) and the tell hint fade in.
6. 1200 ms: `Next nest` button fades in.

Fooled (picked egg is a real host egg):
1. 0 ms: picked egg outlined `--rust`.
2. 250 ms: the egg is flung out of the nest: translate up and to the side along a short arc and rotate 200 degrees, fade out, 500 ms.
3. 800 ms: the real fake egg gets a small wink-eye cuckoo chick peeking from behind it (same chick SVG, scaled 0.6).
4. 1000 ms: banner `Fooled. You threw out a real egg.` in `--rust`, plus the tell hint.
5. 1200 ms: `Next nest` button.

Tell hint (`TellHint.tsx`): one line under the banner, `--ink-soft`, 15px. Text from the table in 7.5. Also draw a thin `--rust` ring around the fake egg after reveal so players see which one it was.

Reduced motion (`prefers-reduced-motion: reduce`): skip steps 2, 3 shake, spring, and fling. Show the outcome with 150 ms fades only.

### Forge screen

Rows (all must fit without scrolling at 360x640):
1. Header as usual.
2. **Reference strip** (about 14dvh): the 4 host eggs side by side, label `The hosts' eggs today` in 13px `--straw-dark`.
3. **Workbench** (about 40dvh): one large egg (width `min(46vw, 28dvh)`) in the center, with the `ScrawlPad` overlay on top of it.
4. **Controls** (about 26dvh): a tab bar of 4 tabs (44px high, `--paper-2` inactive, `--ink` text on `--straw` active) and the active tab's sliders.
5. Footer: button `Lay egg`.

Tabs and controls (every slider shows its current value at the right and has a 44px tall touch area):

| Tab | Controls | Maps to |
|---|---|---|
| Color | Hue (0 to 360, track shows the hue spectrum), Richness (0 to 100), Brightness (0 to 100) | `baseHue`, `baseSat`, `baseLight` |
| Speckles | Count (0 to 60), Size (1 to 10, step 0.5), Darkness (0 to 100), button `Shuffle speckles` | `speckleDensity`, `speckleSize`, `speckleDark`, new random `speckleSeed` |
| Ring | Strength (0 to 100) | `ringStrength` |
| Scrawl | Instruction text `Draw on the egg with your finger`, buttons `Undo` and `Clear`, counter `2 of 4 lines` | `scrawls` |

Initial egg: values from the trait table's `startMean` for color and speckles, `ringStrength 0`, no scrawls, and a random `speckleSeed`. Do not prefill with the host signature (that would give away the answer).

`ScrawlPad.tsx`:
- A transparent SVG overlay the same size as the egg, `touch-action: none`.
- Pointer events: `pointerdown` starts a stroke (only if fewer than 4), `pointermove` adds a point when it is at least 0.02 (egg box units) away from the previous point, `pointerup` and `pointercancel` finish it.
- Convert pointer position to egg box coordinates: `x = (clientX - rect.left) / rect.width`, `y = (clientY - rect.top) / rect.height`, then clamp to 0..1.
- On finish: downsample to at most 16 points by taking evenly spaced indices (always keep first and last). Drop strokes shorter than 0.03.
- `Undo` removes the last stroke, `Clear` removes all.
- While drawing, render the stroke live with the same style as `EggSvg` scrawls.

`Lay egg` posts to `/api/forge`. While waiting show the button as `Laying...` and disabled.

### Your Egg page

Order, top to bottom:
1. The latest egg, large and slightly tilted, with its own inspection stats.
2. Fool rate and inspection count, with a waiting state before the first inspection.
3. A bounded history of the player's five most recent earlier eggs, each with its own fooled and inspected counts.
4. Generation-wide investigation total, current brood progress, daily streak, Spotlight wins, and title.
5. Two skill mastery tracks: Detective and Forger. Each shows the earned title, next milestone, sample count, and required success rate.
6. Recent rival verdicts for the latest egg, based on actual inspections, with each familiar rival's illustrated portrait.

Hall and Evolution are separate destinations in the game dock. Do not embed a leaderboard or an unbounded inspector feed in Your Egg.
6. Two buttons: primary `Discuss your tells` (opens the post comments with `navigateTo(postUrl)`, verify the import from `@devvit/web/client`), secondary `Join r/{subreddit}` (calls `POST /api/subscribe`; shown once, hidden after a success or after 1 dismissal; store `subPrompted` in the profile hash).
7. Poll `/api/results` every 20 seconds while visible and animate number changes with a 300 ms count-up.

Your Egg is a persistent destination, not an end screen. After forging, return the player to The Nest and start the next brood. Keep Hall and Evolution as separate destinations.

### Rival Spotlight challenge

- The first eligible nest in each generation can show a compact `TODAY'S DARE` banner with the featured rival's illustrated portrait.
- The spotlight rotates through the six named rivals by generation. The banner names the rival whose fake is hidden in the nest, but never identifies the egg position.
- The player uses the normal one-look investigation and must still accuse an egg.
- A correct accusation shows `You beat {rival}'s challenge!`; an incorrect one shows `{rival} fooled you this time.`
- Each player gets one spotlight attempt per generation. The challenge does not block the repeatable brood loop.
- Your Egg shows the lifetime `Spotlight wins` count.

### Hall page

- The human Hall ranks people, not individual eggs. Aggregate all eligible eggs by author and show one row per player.
- Keep the human Hall and named rival board separate.
- The rival board shows each of the six familiar characters once, with a custom illustrated portrait, title, judging/forging style, total inspections, and fool rate aggregated across their four eggs.
- Add a `Your rivalries` section only for rivals the player has actually encountered. Show encounter count, how many of their eggs the player caught, and how many fooled the player.
- Do not label the characters as NPCs or imply they are real Reddit users.
- When a player encounters a rival they have previously faced, the reveal says `You've faced this rival before.`
- If there are no personal rival records yet, keep the section hidden rather than showing empty statistics.

### Evolution page

- Keep the page focused on how the species is changing, not a second leaderboard.
- Show the genuine clutch from the current generation beside the genuine clutch from the previous generation. Generation 0 has no previous clutch.
- Show the strongest actual trait changes, such as speckle count becoming more consistent or variation increasing in ring strength.
- Keep the generation catch-rate history and the signature's plain-language evolution note.
- The page should make it visually obvious that the eggs players forge and inspect today influence the host eggs they see in later generations.

### Loading, empty, and error states

- Loading: the header plus a ghost nest (5 egg outlines in `--straw`, pulsing opacity 0.4 to 0.8 over 1.2 s). Never a spinner.
- Error: centered text `The nest wobbled.` (display 22px), sub text `Something went wrong. Try again.` and a `Try again` button that repeats the failed call.
- Logged out: host clutch visible and the text `Log in to play today's nest.`
- Rival pool empty: the server replenishes it with fresh wild-cuckoo eggs. A temporary 503 shows a short retry message; never tell the player they are finished for the day.

## 7.4 Copy deck (exact strings)

| Where | Text |
|---|---|
| Splash sub line | `A cuckoo hid a fake in the nest.` |
| Splash button | `Play` / `Continue playing` / `Forge your egg` / `Log in to play` |
| Judge prompt | `Find the egg that doesn't belong.` |
| Nest label | `Brood {cycle} · Nest {n} of 3` |
| Caught banner | `Caught it.` |
| Fooled banner | `Fooled. You threw out a real egg.` |
| Familiar rival reveal | `You've faced this rival before.` |
| Investigation controls | `Inspect egg` / `Accuse this egg` |
| Next button | `Next nest` / `Build your forgery` |
| Forge intro (above reference strip) | `Now be the cuckoo. Copy the hosts' eggs.` |
| Reference label | `The hosts' eggs today` |
| Lay button | `Lay egg` / `Laying...` |
| After laying (toast, 2 s) | `Your egg is in a nest.` |
| Close-look prompt | `Choose one close look before you decide. You only get one per nest.` |
| Archive pill tooltip | `This generation is over. Your egg will not change evolution.` |
| Join button | `Join r/{subreddit}` |

## 7.5 Tell phrases (`copy.tellText`)

Reveal output format: `The giveaway: {fragment} than the hosts usually have.` The one-use close-look clue is deliberately non-conclusive and compares the selected egg with the genuine host clutch. If no strong deviation exists, say `This egg's markings sit close to the host clutch. It could still be a very convincing fake.`

| Trait | higher | lower |
|---|---|---|
| baseHue | a cooler base color | a warmer base color |
| baseSat | a more vivid color | a duller color |
| baseLight | a paler shell | a darker shell |
| speckleDensity | more speckles | fewer speckles |
| speckleSize | bigger speckles | finer speckles |
| speckleDark | darker speckles | fainter speckles |
| ringStrength | a heavier ring of blotches | a fainter ring of blotches |
| scrawlCount | more scrawl lines | fewer scrawl lines |
| scrawlLength | longer scrawls | shorter scrawls |
| scrawlWobble | wigglier scrawls | straighter scrawls |

## 7.6 Accessibility

- Every egg in a nest is a `<button>` with `aria-label="Egg {i} of 5, {hueName} egg"`. `hueName(hue)`: below 15 red, below 45 orange, below 70 yellow, below 160 green, below 200 teal, below 260 blue, below 300 purple, below 345 pink, otherwise red.
- Do not rely on color alone: eggs also differ in speckles, ring, and scrawls, and the reveal outlines the fake with a ring plus text.
- Visible focus style: 3px outline `--ink` with 3px offset.
- Reveal results are announced with `aria-live="polite"`.
- Sliders are native `<input type="range">` styled with CSS (keyboard works for free).
- Respect `prefers-reduced-motion`.
- Text contrast at least 4.5:1 for all text (check `--ink-soft` and `--straw-dark` on `--paper`).

## 7.7 Component props (so the pieces plug together)

```ts
EggSvg:        { egg: Egg; size: number; state?: 'idle'|'picked'|'fake'|'ejected'; label?: string; tilt?: number }
Clutch:        { eggs: Egg[]; size?: number }
Nest:          { roundId: string; eggs: Egg[]; referenceEggs: Egg[]; locked: boolean; onPick: (i: number) => void; reveal: null | { correctIndex: number; pick: number; caught: boolean } }
JudgeScreen:   { onDone: () => void }
ForgeScreen:   { clutch: Egg[]; onLaid: (r: ForgeResponse) => void }
ScrawlPad:     { strokes: Stroke[]; onChange: (s: Stroke[]) => void; maxStrokes: number }
ResultCard:    { init: InitResponse }
EvolutionStrip:{ history: HistoryItem[]; note: string }
TellHint:      { tell: JudgeResponse['tell'] }
```

State machine in `useGame.ts`: `loading -> (judge 1..3 in current brood) -> forge -> next brood -> repeat`. On load, derive the starting state from `init.progress.cycleJudged`: values 0..2 start judging at `nextNest`; 3 starts forging. `judged` remains a generation-wide total and `forged` means the player has laid at least one egg in the generation. After a successful forge, reset the visible brood count and return to The Nest.
