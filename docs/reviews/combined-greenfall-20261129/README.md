# Greenfall: custom game selection and timed construction

Combined game code: bce3782, from local construction 090df1e and menu f2f417f. No deployment.

A clean browser profile opened Play, expanded the hero picker, chose Alexander, and pressed Play solo. The live match was Greenfall (level 1) and controlled Alexander. After entering through the real menus, a controlled defense fixture founded the colony, provided test funds, moved the hero to one plot, and placed combat targets. Building, upgrading, and canceling used the rendered cards. The fixture advances actual simulation ticks; this is not an uninterrupted, unassisted siege or an Internet multiplayer match.

- Alexander damaged a target before the scaffold completed.
- The tower fired while its upgrade was in flight. After restoring that snapshot in a separate browser realm, 271 consecutive state hashes matched with no initial differences.
- Canceling a pending 54-gold upgrade returned exactly the price: 450 → 396 → 450. Replaying cancellation left gold at 450 and branch unset.
- Both branch options and the header were reachable at 1366×768, 390×844, and 844×390. No browser exceptions.
- Run: `CHROME_PATH=/usr/bin/google-chrome node scripts/construction-browser-check.mjs --menu`. See the screenshots and browser-result.json in this directory.

A separate connected two-browser run used `node scripts/coop-e2e.mjs --custom-roster --construction --startup-only --transport-only`. Host Axe and guest Sven loaded on both peers with no persistent character creation. The refreshed host invite still worked, the guest readied, and both started. Both saw the guest's 8-gold farm order, its cancellation/refund, and the tier-1 building on a second order. This is local relay coverage, with WebRTC blocked and GPU draws disabled for transport isolation; it is not public-room discovery or a production test.
