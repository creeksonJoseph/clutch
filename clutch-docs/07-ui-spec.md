# 07 - UI spec

Visual identity: a **field naturalist's notebook**. Warm paper, ink, straw nests, and eggs that look hand-painted. No gradients on backgrounds, no glassy cards, no purple, no emoji, no stock icon packs. Everything is drawn with SVG shapes or text.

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

- Root: `height: 100dvh; display: grid; grid-template-rows: auto 1fr auto; max-width: 520px; margin: 0 auto; padding: 12px 14px calc(12px + env(safe-area-inset-bottom));` No scrolling in any game screen at 360x640, 412x915, 1024x768.
- Egg sizes are never hard-coded. Use `clamp(56px, 18vw, 96px)` for nest eggs, bounded further by height: `min(that, 11dvh)`.
- Tap targets at least 44x44 px.
- Header (row 1): left `Clutch` wordmark (display font, 20px), right a small pill: `Gen 14` (and `Archive` pill in `--straw-dark` outline when `archive`).
- Footer (row 3): the primary action button, or empty.

## 7.3 Screens

### Splash (inline in feed)

Must make sense in two seconds. Height is set by the template's inline post; design for about 320px wide by 180 to 360px tall and do not scroll.

- Row of the 4 host eggs (`Clutch.tsx`, small, slight random tilt from seed, a gentle idle wobble every 4 seconds).
- Title: `Clutch` (display, 28px). Sub line: `A cuckoo hid a fake in the nest.` Pill: `Generation 14`.
- One button: `Play` (or `See your egg` when the player already finished, or `Log in to play` disabled when logged out).
- Button calls `requestExpandedMode(event.nativeEvent, 'game')` (verify import and signature in the template).

### Judge screen

Top area: instruction line (display, 20px): `One of these is a cuckoo's fake. Tap it.` Small label under: `Nest 1 of 3`.
Center: `Nest.tsx`, an SVG straw bowl with the 5 eggs placed at these percent positions inside a square stage (x, y of egg center): `(22, 38) (50, 30) (78, 38) (36, 68) (64, 68)`. Each egg gets a fixed tilt of -6 to 6 degrees from its index. Nest bowl: an ellipse filled `--nest` plus 40 short straw strokes (`--straw`, 3px, round caps) generated with `mulberry32(hashString(roundId))`.
Bottom: nothing until reveal, then the primary button `Next nest` (or `Build your forgery` after nest 3).

Flow: tap egg, then immediately lock input and play the reveal. No confirm button. A second tap does nothing.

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

### Result card (the one and only end screen)

Order, top to bottom:
1. Your egg (large, hand-set at a slight tilt), with a thin straw nest ring under it.
2. Big line (display, 24px): `Fooled 5 of 8 hosts so far` or, when fewer than 3 inspections, `Waiting for hosts to inspect your egg`.
3. Row of 3 small stat blocks: `Caught 2 of 3`, `Streak 4`, and the title (`Cuckoo Finch`).
4. Evolution strip (`EvolutionStrip.tsx`): a mini line chart of the catch rate across the last 8 generations (SVG, 280x70). Filled dots for real generations, hollow dots for simulated ones. Under it the generation note, 14px.
5. Footnote, 12px: `Some forgeries are made by wild cuckoos (computer players), so there is always a nest to inspect.`
6. Two buttons: primary `Discuss your tells` (opens the post comments with `navigateTo(postUrl)`, verify the import from `@devvit/web/client`), secondary `Join r/{subreddit}` (calls `POST /api/subscribe`; shown once, hidden after a success or after 1 dismissal; store `subPrompted` in the profile hash).
7. Poll `/api/results` every 20 seconds while visible and animate number changes with a 300 ms count-up.

The result card is the only end screen. Do not show a second summary after it.

### Loading, empty, and error states

- Loading: the header plus a ghost nest (5 egg outlines in `--straw`, pulsing opacity 0.4 to 0.8 over 1.2 s). Never a spinner.
- Error: centered text `The nest wobbled.` (display 22px), sub text `Something went wrong. Try again.` and a `Try again` button that repeats the failed call.
- Logged out: host clutch visible and the text `Log in to play today's nest.`
- No more nests: if `/api/round` returns 409 because the pool is exhausted, show `You have inspected every egg in this nest. Come back tomorrow.` and go to the result card.

## 7.4 Copy deck (exact strings)

| Where | Text |
|---|---|
| Splash sub line | `A cuckoo hid a fake in the nest.` |
| Splash button | `Play` / `See your egg` / `Log in to play` |
| Judge prompt | `One of these is a cuckoo's fake. Tap it.` |
| Nest label | `Nest {n} of 3` |
| Caught banner | `Caught it.` |
| Fooled banner | `Fooled. You threw out a real egg.` |
| Next button | `Next nest` / `Build your forgery` |
| Forge intro (above reference strip) | `Now be the cuckoo. Copy the hosts' eggs.` |
| Reference label | `The hosts' eggs today` |
| Lay button | `Lay egg` / `Laying...` |
| After laying (toast, 2 s) | `Your egg is in a nest.` |
| Archive pill tooltip | `This generation is over. Your egg will not change evolution.` |
| Join button | `Join r/{subreddit}` |

## 7.5 Tell phrases (`copy.tellText`)

Output format: `The giveaway: {fragment} than the hosts usually have.` For `null` tell: `A near perfect copy. Nothing gave it away.`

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
Nest:          { roundId: string; eggs: Egg[]; locked: boolean; onPick: (i: number) => void; reveal: null | { correctIndex: number; pick: number } }
JudgeScreen:   { onDone: () => void }
ForgeScreen:   { clutch: Egg[]; onLaid: (r: ForgeResponse) => void }
ScrawlPad:     { strokes: Stroke[]; onChange: (s: Stroke[]) => void; maxStrokes: number }
ResultCard:    { init: InitResponse }
EvolutionStrip:{ history: HistoryItem[]; note: string }
TellHint:      { tell: JudgeResponse['tell'] }
```

State machine in `useGame.ts`: `loading -> (judging n=1..3) -> forging -> result`. On load, derive the starting state from `init.progress`: `judged < 3` gives judging, `judged === 3 && !forged` gives forging, `forged` gives result.
