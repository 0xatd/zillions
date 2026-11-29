# Indexed screenshot terrain integration — 2026-11-29

## Integrated deliverable

The live Terrain Study offers 26 provisional fitted founding sites (not a verified original base count) and now composes the hydro, western/southern, eastern/northern and recovered SW pond modules. 83 relief features are appended once. Surface corrections run before relief, hydro levels then reconcile, the eastern deck is inserted, and final walkable joins are graded before founding-site fitting. Study layoutVersion is 3; incompatible study saves are refused without invalidating campaign saves.

- Genuine SHALLOW and DECK tiles are walkable, nonbuildable. The northern island has exactly the narrow submerged approach; deep flanks remain blocked.
- Fortress peninsula, lower approach and source waterbed have separate shallow/deep levels, with a rendered waterfall into the lower pool.
- Western/southern terraces, loop roads, pond-back, gate passages and income pockets compose with the continuous central/northern ravines, eastern shelves and inset floor.
- Raised eastern crossing has a supported continuous deck matching its actual graded bank profile; no underpass is inferred.
- Cliff crowns are grassy, faces cool stone. Cliff skirts meet waterbeds without daylight holes. No disconnected-cone replacement of the source boundaries.
- Futuristic settlement/gate/shrine landmarks fit entirely on existing blocked dry cells. They cannot occupy a legal walking/building cell. Flat collector beds identify evidenced pockets but add no unverified income rules. Island rock/palm flanks use deep-water cells, never the ford.
- Source player tower grids are deliberately not converted to permanent terrain.

## Visual review and fixes

Live-source browser review uses the normal Custom Games flow and normal fog. Only camera/hero placement is adjusted to inspect areas; separate simulation tests prove traversal. No browser response/source overrides.

Ten views at laptop 1366×768 and landscape phone 844×390: island mouth, mid-east fortress, midwest mill, west gates, SW pond, south-central base, central-north cleft, eastern inset, crossing and village.

First review found and fixed gaps under fortress cliffs (water lacked full skirt weight), disconnected bridge segments (now shared endpoint geometry) and bare/clay cliff brows (grass top / cool rock face). Direct source/game review also caught the shared moor crown lifting already-elevated study rims by .62: the study-only crown now sits just .045 above the actual shelf, so it does not become an invented parapet. Fitted landmarks suppress overlapping visual trees. Bridge supports terminate at the bed, not at an invented floating ground surface.

Artifacts: `/home/atd/.openclaw/workspace/outputs/zillions-ccd-indexed-20261129/combined-accepted/`, `combined-phone/` with final crown retakes in `combined-phone-accepted/`. Comparisons are in `combined-comparisons/`; copied check/build logs are in `combined-verification/`. Final water/stone material retakes follow the same live source flow. Wet vertex colors blend across one visual tile; this does not widen collision or the ford. Deep water stays darker than the muted gray-green shallow bed.

## Remaining fidelity limits

- This is a source-registered reconstruction, not a measured replica. Exact heights, narrow shelf widths, shoreline microcontours and crossing position remain estimates.
- The tile-resolution shoreline is still angular; the source has finer erosion/bank detail. The island ford is correctly narrow but its visual sides still read straighter than the filmed submerged bed.
- Direct south-central comparison shows the reconstructed clearing is more open/clean than the reference: internal tree islands and small fenced/wooded edge recesses still need a tighter registered pass. Continuous northern ravine faces likewise need finer stepped erosion, not another change to overall connectivity.
- Landmark styles are intentionally futuristic; settlement buildings are fitted inside their evidenced neighborhood rather than reproducing exact Warcraft footprints.
- No hidden trigger/timer/spawn schedule is fabricated. The map remains a terrain exploration scenario, not a verified rules replica.
- Visual tests do not imply every one of the 82 source screenshots has a pixel-aligned match. The reviewed areas are representative registered camera neighborhoods.

## Verification

- Full `npm run check`: **passed, explicit exit0, 372/372 tests**, zero skipped/failures. Includes syntax, assets, map checks, deterministic simulation, campaign playthrough stuck checks and full regression suite. Confirming log `/tmp/indexed-final-check-confirm.log`, exit marker `/tmp/indexed-final-check-confirm.exit`. The first run also logged all passing tests but its exec wrapper later returned143; the complete repeat resolves that wrapper ambiguity.
- Local production `vercel build --prod --yes`: **passed**. No deployment. Log `/tmp/indexed-production-build-final.log`.
- Final strict hydrology-only run after removing the old isolated TILE fallback: **3/3 passed**.
- Laptop and landscape-phone ten-area live render: passed, zero page errors. Render footprint assertion found **17** fitted solid landmark footprints, **0** overlapping walkable/buildable cells. Water/stone material final retakes are saved into the same artifact directories.
- Final cliff readability/shell checks after the study-only crown correction: **2/2 passed**.
- Source/game boards are corresponding registered areas, explicitly not pixel-aligned same-projection overlays.

Combined regression proves actual hero traversal from southeast to the island and back, west mill, fortress and both deck directions; four squad actors cross the deck. Snapshot generation is deterministic, old study layout2 is rejected, and wet/deck construction remains unavailable. Layer tests separately assert blocked water/cliffs and fitted founding interiors.
