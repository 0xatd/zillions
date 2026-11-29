# Build while fighting — focused adoption of #171

Based on GitHub main `d3c6eb1`, incorporating the full construction change
from `897489d`. This is an isolated local candidate, not a deployment or an
update to the upstream PR. It does not contain unpublished terrain/menu work.

- Old peers and replays (28 and 29) refuse admission. Timed orders use
  lobby/replay/hash 30; snapshot 17 reads versions 12–16 and returns partial
  old plot/crew escrow once. Saves and player progression were not reset.
- Retired immediate doctrine selection. Canceling branch work cannot buy a
  free doctrine. Only the ordering player can cancel hero work; the host
  controls crew orders. Interrupted orders refund the team treasury once.
- Responsive scrollable order card. Actual branch header and both branch
  actions hit-tested on 1366×768, 390×844 and 844×390, then visually reviewed.
  The phone version places the card below the hint, minimap and Friends.
- Additional bug found while testing: a completed scaffold can surround a hero.
  It now reseats that hero on a legal tile on all peers, not just on restore.

## Controlled browser defense

`node scripts/construction-browser-check.mjs` runs the actual browser client
on localhost. Setup gives the player an established colony, a chosen plot,
and test gold/enemies; after setup it clicks the actual order/card controls.
The defense advances normal fixed simulation ticks. A hero attack damaged an
enemy during the build. The completed tier-1 tower damaged an enemy while
upgrading. A second browser realm restored the mid-upgrade snapshot and its
initial hash plus all 270 subsequent hashes agreed. This is not a live-server
or network drop/reconnect test. A branch order cost 54 (451 → 397), returned
54 on cancellation and zero on a second cancellation (451 → 451).

[Browser results](browser-result.json) · [Laptop](laptop.webp) ·
[Portrait](phone.webp) · [Short landscape](landscape.webp)

Recommend this interaction for construction-enabled CCD maps. Do not add plots
to Labyrinth, add waves to the terrain study, or treat the current gold prices
and times as verified original-map rules. Desktop and touch hardware beyond
the tested browser sizes are not certified.

## Two connected players

`CHROME_PATH=/usr/bin/google-chrome node scripts/coop-e2e.mjs --construction --startup-only --transport-only`
passed against the local relay with two independent browser sessions. The
host invite survived refresh, the guest explicitly readied, and both started
the same match. The guest issued a farm order. Both peers saw the pending
work, both saw the original balance after the 8-gold refund, and both saw a
second order reach tier 1. This probe disables GPU draws and synthetic packet
loss; it is not a degraded-network, public-discovery, or production test.

Production build (local Vercel output), 17 targeted command/restore/replay
tests, audio manifest validation, and all 74 throwaway Postgres checks passed.
