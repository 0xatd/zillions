# Custom Castle Defense recording — reference review

**Current status: browser login succeeded, shared folder opened, four clips downloaded and sampled.** Earlier access-blocker sections below are historical and resolved. Exact whole-map site count and all entrance counts are not yet verified.

## Requested evidence

Alex requests a Three.js recreation informed by his narrated Custom Castle Defense recording. In particular, inspect the `-base` command and minimap pings to establish the number and positions of gold/resource areas, their entrances, and their defensive difficulty. Keep this separate from the paused overworld work.

## Retrieval checks (2026-11-28 UTC)

- Successfully read the configured Gmail account using existing local authorization. No email was sent or modified.
- Account inventory contains one configured Gmail account: Ted's Taborlin mailbox.
- All-folder search (including spam/trash) for mail from Alex's known Gmail address found the November 26 **Bannerlord reference video for Zillions menus** message only.
- All-folder search after November 27 found no new reference email.
- Full-history searches for video attachments (`mp4`, `mov`, `webm`) and Warcraft / Castle Defense / WC3 / Risk found the known Bannerlord reference, but no matching Custom Castle Defense or Risk recording.
- The available inbound-media directory ends with the known November 27 screenshots. No newer recording was present.
- Session-search tools were unavailable to this review worker. Earlier parent searches reported incomplete transcript indexing; absence in search is not proof that the recording was never sent.

The Bannerlord attachment is a different reference. It must not be presented as the requested WC3 recording.

## Findings and limits

**Recording not located.** No video frames have been reviewed and no base/resource counts, entrance counts, map geometry or difficulty rankings are verified. Do not fabricate these from the existing screenshot or from another version of the map.

Needed to resume: the recording/link or the recipient/location where Alex sent it. This blocks only reference-specific reconstruction, not independent Custom Games navigation work.

## Review worksheet once available

1. Record source identity, duration and map/version visible in the recording.
2. Locate the exact `-base` command timestamp; inspect consecutive minimap frames through the entire ping cycle.
3. Assign each distinct location a stable site ID and normalized minimap coordinates. Do not double-count repeated flashes or expanding ping rings. Mark overlapping/ambiguous pings explicitly.
4. Correlate every ping with the main-camera tour and narration before classifying it as a resource area, starting base or enemy reinforcement source.
5. For each resource/base site record entrances, approach width, terrain barriers, buildable space, resource contents and nearby enemy routes, with supporting timestamps. Separate observed facts from defensive-difficulty judgments.
6. Produce a topology/layout sketch and site inventory for review before claiming a faithful Three.js recreation. Unseen terrain remains unknown.
7. Extract reusable scenario rules separately from this map's specific topology, counts and balance.

## Drive clarification and access check

Alex clarified that the recording was shared via Google Drive. This supersedes the earlier assumption that it would arrive as an email attachment.

- Attempted the accessible-Drive search and an explicit Shared with me listing (`sharedWithMe = true and trashed = false`). Both failed with Google API **403 `insufficientPermissions`: Request had insufficient authentication scopes**.
- The existing OAuth account inventory lists Gmail and Calendar services only. The working Gmail authorization does not establish Drive authorization.
- The alternative `gws drive files list` returned **401 `authError`: No credentials provided**.
- Tool inventory exposed no callable Google Drive connector. ChatGPT Space tools are not an equivalent Google Drive account browser.
- Searched all mailbox folders for Drive sharing-notification senders and Drive/Docs URLs. No matching notification or usable recording link was returned.

**Current blocker:** Drive listing cannot be performed with the available OAuth scopes. This is not proof that the file was not shared with Ted, nor a reason to claim Alex must share it again. A direct file/folder link could allow a targeted access check; otherwise the existing Google authorization needs Drive read scope before discovery can continue. No file was downloaded or reviewed, so counts and geometry remain unverified.

## Exact Drive folder access check

Alex supplied the folder directly. Tested on 2026-11-28 UTC:

- Normal Drive folder URL: redirects to Google Accounts sign-in; returned page title is `Google Drive: Sign-in`.
- Mobile folder URL: also redirects to Google Accounts sign-in.
- Embedded folder listing endpoint: HTTP **401 Unauthorized**.
- No filenames, child IDs, download links or playable recordings were visible. The accessible sign-in page is not evidence of access to the folder contents.
- No attached authenticated-browser capability was exposed to this reference worker. The existing CLI Drive scope limitation remains.

Raw returned sign-in HTML is retained privately under `outputs/zillions-castle-reference-20261128/` for access diagnostics; it is not reference footage. No video has been downloaded. Do not count or infer sites until the actual recording is accessible.

Resume condition: an authenticated browser/account with access to the supplied folder and Drive read capability, or a recording download URL that is accessible to the current environment. Folder membership itself remains unknown; these errors do not establish that Alex must re-share the folder.


## Browser access resolved and footage reviewed

Managed browser CLI was available even though the direct tool was not exposed. Started the existing managed profile, opened the supplied folder, and completed Ted's Google password reauthentication using the existing stored credential. No CAPTCHA or second factor appeared. The browser then showed the exact shared folder and confirmed Ted as the signed-in account. The earlier inference that no usable browser existed was premature.

Verified folder content: `clips`, `full recording`, `screenshots`, and two `notes.md` versions. Read the supplied notes as reference annotations, **not independent proof** of their interpretations.

Private local evidence directory: `outputs/zillions-castle-reference-20261128/` in the shared workspace. Downloaded via the authenticated browser's normal Download button:

- `base-spots-t01867-01909.mp4`: 42 seconds, 1920×1080, 30 fps. This is the dedicated command/ping excerpt.
- `clip-01.mp4`: starting base, source interval 30:18–34:30.
- `clip-03a.mp4`: outlying areas, source interval 106:20–109:45.
- `clip-03b.mp4`: source interval 109:45–113:10.
- `source-notes-latest.md`: source-side annotations including the command timestamp.

Actual visual review: extracted full-view contact sheets for the start and outlying clips; extracted minimap samples across the ping sequence at 2–4 fps and enlarged key frames. These are **sampled footage reviews**, not a claim to have watched all 2h14m53s. The complete recording and the 68:30–82:15 main-castle sequence have not been downloaded by this review.

## `-base` sequence: verified and still uncertain

The source notes identify command entry at 31:17–31:18 and submission at 31:18.2. The downloaded excerpt visibly shows the minimap's green, yellow and orange/red rings spreading, pulsing and fading, with the main camera remaining in the starting area. The strongest coverage is approximately 31:20–31:34; rings mostly disappear around 31:36. The remaining yellow house icons are a separate visual layer and must not simply be counted as the full ping total.

**No certified exact total yet.** Rings overlap heavily and each center emits repeated concentric pulses. Automated circle detection produced false centers where rings intersect, so its raw count was rejected. An exact count needs a manually labeled union of distinct centers across the entire cycle, cross-checked against source map data or a clearer base-location inventory. Do not convert the number of detected rings, the number of sampled frames or the house-icon count into a base count.

**Resource classification:** at source ~31:09–31:18 the actual game tip reads: “Gold comes from income, income is increased by building mills and upgrading them!” At ~31:19 onward it says to build mills and fortify the location with walls and towers. Therefore the footage supports **income-building base pockets**. It does not prove that every `-base` ping is a mine/resource deposit. Preserve Alex's resource-area design intent, but distinguish it from the observed original mechanic.

## Site topology observations

Directions below refer to the visible frame unless explicitly stated. A camera view is not a complete boundary survey. Observed buildings/terrain are not proof of collision or buildability on every tile.

| Reference / source time | Observed perimeter and footprint | Visible access / exposure | Reconstruction use and remaining uncertainty |
| --- | --- | --- | --- |
| Starting approach, 31:19 (dedicated clip +12s) | Grassy corridor between tall irregular rocky banks; dense trees along the right bank, rocky/fogged ground on left. Units occupy the grass strip. | One longitudinal corridor is visible, extending beyond the top and bottom edges. Neither offscreen end is a verified sealed boundary. | Build the pocket as terrain-defined space with a readable neck, not a square wall box. Exact number of entries and traversability of the rocky banks remain unverified. |
| Starting pocket, ~32:10 | Open grassy interior surrounded in part by trees; early units and sparse construction. | Main approach is not a uniformly open 360-degree arena; trees/ridges break up its perimeter. | Keep buildable interior and approach corridor separate. Do not infer the full footprint from a single camera crop. |
| Shoreline/settlement sequence, 106:50–107:50 | Water occupies the upper/left side; buildings hug the shoreline; grass extends inward with a branching dirt track and tree mass at left/lower-left. Fighting occurs on the shore-side grass. | At least one broad landward access sector is visible. Water reduces exposed perimeter, but boats/shore threats are present in this sequence. | A shore-backed pocket has fewer land-facing edges, but is not inherently safe. Remaining shore extent and exact entrances are unseen. |
| Fortified ridge/neighboring lanes, ~108:20–109:20 | Long rocky ridge divides densely packed towers/buildings from an adjoining grass lane. Trees interrupt the ridge edges. | Movement/combat occurs along the grass side; the ridge is a strong visual divider. | Use asymmetric defended frontage and narrow construction strips. Do not count apparent visual gaps as passable gates without movement proof. |
| Crossing pocket, ~111:45 and ~112:45 | Grass plateau with towers on the left; narrow blue watercourse at right; constructed stone/wood crossing spans it, with square posts/retaining edges farther down. | One explicit crossing is visible. Other land approaches continue beyond the camera; this is not proof of a one-entry base. | A bridge/crossing gives a legible controllable connection between pockets. Record it as one confirmed connection, not the total entry count. |
| Cliff-bowl/forward field, ~112:15 | Grassy interior with rocky raised boundaries on upper/left and lower/right portions; tower clusters on the rim, trees in gaps. Cold Tower construction is visible. | Open grass routes continue through gaps beyond the view; exact passability and entry count not established. | Recreate a roomy irregular basin with defended necks only where evidence supports them. More interior can support economy, but gaps broaden defensive coverage requirements. |

These observations establish **several different pocket archetypes**, not a complete census of every pinged area. Distances, buildable area, entry widths and attack-path connectivity require a map-file survey or a deliberate camera tour with movement tests.

## Recommended Three.js reconstruction contract

For each distinct site, store an outline polygon, verified buildable interior, boundary segments tagged cliff/water/trees/wall/unknown, entry portals with width and connected lane, economy capacity, and reference timestamps. Keep unresolved boundaries explicitly unknown in the review data. Grade defensive difficulty from approach count/width, crossfire coverage, reinforcement travel and economy exposure—not a subjective color alone. Do not infer ping color semantics without a visible legend.

The immediate faithful adaptation is **a network of irregular defensible income pockets**, not scattered equal-value flags in an open field. Narrow-neck pockets trade space for easier coverage; larger/open pockets need more defensive investment; bridge/shore/cliff layouts create distinct scenarios. Those are design interpretations from the observed geometry, not measured balance results.

## Minimap registration correction and first playable terrain study

See [terrain implementation and evidence](../castle-reconstruction-implementation.md).
Actual main-view/minimap correlation locates the late docks in the northwest,
and the later stone crossing just north of the southeast played base. The
crossing footage does not establish a separate distant castle. Retrieved game-1
stills place its built sandy base near u=.79,v=.96, distinct from game-2's
u=.67,v=.73 ridge base. The source-aligned raster is now runnable locally, but
coarse classification, heights, crossing widths, candidate count and original
spawn/event rules remain unverified. Do not treat earlier pocket-archetype prose
as measured map geometry.
