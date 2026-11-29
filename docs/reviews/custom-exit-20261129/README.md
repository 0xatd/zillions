# Returning from a Custom Game

A clean local profile persisted and reloaded a custom human Recon named “a beast”, with iron finish and saved face/head settings. This is a fixture matching the reported case, not an inspection of a player's private account. The named hero that supplies the Recon combat kit is Alexander; this custom character intentionally uses its own armor, face and equipped items. It is not a missing named hero GLB. The leader preview and battle appearance resolved to identical visual state. The custom iron body still has its existing stylized gray geometry; no new authored model is claimed.

- Played Endless Siege through the browser, quit through the pause menu and returned to Endless Siege selected in Custom Games. A second match returned there from results Back (defeat state injected to exercise the real results button).
- Actual leader screen, 1366×768 and 390×844: Back at upper right beside Friends, title/name/level unobscured, single click returned to title. See screenshots and proof.json.
- For invites, guest quit removes the stale invite from the URL; host end explicitly closes the invitation. Signed-in rooms keep the host's end/guest release operations before clean reboot. No production accounts used.

Run: `CHROME_PATH=/usr/bin/google-chrome node scripts/custom-exit-browser.mjs`.

Two connected local browsers selected Axe and Sven, started a real match, and the host clicked Menu → End Match → Confirm. Both sessions returned to Custom Games; the invitation was closed and neither tab retained the host marker or its join URL. This used the local relay with WebRTC blocked and GPU draws disabled for transport isolation, not a signed-in production room.

Guest-first was tested separately: the guest pressed Leave Match and confirmed, returned independently, and the host subsequently ended the match with the same clean outcome. Both runs used `scripts/coop-e2e.mjs --custom-roster --custom-exit --startup-only --transport-only`; add `--host-ends` for the automatic guest-return case.
