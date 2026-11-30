# Uniform hero cards on setup and quick setup — 2026-11-29

Branch `fix/hero-cards2` against `main`. Menu-only change: no game rules, assets or saves touched.

## What was wrong (1440×900, Chromium, reached through `ui.showSetup` / `ui.showQuickSetup`)

- Setup screen (`#screen-setup`, Custom battle setup and The Labyrinth): the hero grid was a wrapping flex row. Row 1 held six cards at 116×252px, row 2 held five cards stretched to 141×206px. Painted portraits sat in an 84px square while a hero with no portrait showed a bare 26px emoji.
- LEADERS sat at y=1065 and DIFFICULTY at y=1292, both below the fold, behind a 10px `thin` scrollbar with no hint that more steps existed.
- Quick setup (`#screen-quick`): the form was parked on the left at x=24, width 920, leaving ~500px of empty backdrop on the right. Locked leader chips were dimmed to `opacity: .62` with 10px copy, so "Unlock through exploration or conquest" was hard to read.

## What changed

- **One card size for every row.** The setup roster is a grid with equal cells (`auto-fill, minmax(116px, 1fr)`) and equal rows (`grid-auto-rows: 1fr`). All 11 cards measure 118×231px; the five-card last row no longer stretches wider than the six-card first row.
- **One face box per card.** `.hface-box` is a full-width 84px band. It shows the painted portrait (cropped to head and shoulders) when one ships, otherwise the kit emoji as a 42px emblem on a dark radial gradient. If a portrait fails to load the `onerror` fallback removes the image and the emblem fills the same box. Portraits load eagerly now; lazy loading made the band paint empty and pop in later.
- **Leader chips match the hero cards.** Each chip carries the same face (portrait, else emblem) beside the name, with the role or unlock copy on its own line underneath. Locked chips keep full-opacity 11px text, a muted tile and a small padlock badge on the face instead of a dim over the words. The nested scroll region inside the leader grid is gone.
- **Visible fold.** The setup scrollbar is a 12px track with a gold thumb. While steps remain below, `UI#_watchSetupFold` sets `.more-below` and a sticky gradient fades the bottom edge; at the end of the scroll both clear.
- **Quick setup is centred.** The form and its heading are a 960px column centred in the viewport (x=240 to 1200 at 1440). Everything fits at 1440×900 without scrolling.

PR #172's layout is untouched: START keeps its own row and the culture picker stays hidden in Labyrinth.

## Verification

`tests/hero-cards-ui.test.mjs` (5 tests): face-box markup for every hero, emblem-only markup for a hero without a portrait, chip face and unlock copy, the fold flag across the scroll range, and the stylesheet contracts above. `npm test` 410/410. `scripts/shell-state-check.mjs` and `scripts/custom-games-shell-check.mjs` pass (they exercise `#play-heroes`, which now uses the same face box at its old 42×48 size).

Measured in the browser after the change: 11 cards at 118×231, face band 100×84 on every card; scrollbar 12px; `more-below` set on both setup screens and cleared at the end of the scroll with DIFFICULTY fully visible above START; quick form at x=240 width 960; locked chip `opacity: 1`, copy 11px. No console errors.

Shots are headless browser captures of the game only.

| Screen | Before | After |
| --- | --- | --- |
| Custom battle setup | before-setup-campaign.webp | after-setup-campaign.webp |
| The Labyrinth | before-setup-labyrinth.webp | after-setup-labyrinth.webp |
| Labyrinth scrolled to the end | — | after-setup-labyrinth-scrolled-to-end.webp |
| Quick setup | before-quick-setup.webp | after-quick-setup.webp |

Not covered: other viewports than 1440×900, room (multiplayer) and standalone-map setup rows, which keep their compact layouts on purpose.
