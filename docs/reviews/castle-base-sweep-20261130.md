# Where the Castle Defense bases actually are

Revision compared: ea4dd68. This is a registered video reconstruction, not a copy of the WC3 terrain or trigger data. North is up; coordinates below are approximate center pixels on the **190 × 238** in-game minimap, not playable world tiles. A ring is a location hint, not its legal building footprint, a faction, a starting hero, or the original map's total number of legal bases.

## What changed

- Instantiated the previous map: **26**, not 24, selectable HQ sites (22 out of 23 manual ring candidates, plus four played anchors). Kept those indices in order; the first site's SE default is unchanged.
- Isolated the 42-second **27 Nov** `base-spots-t01867-01909.mp4` clip. Examined the native HUD crop (x312, y818, width190, height238). In 88 frames spaced 0.25 seconds from +10 to +31.75, compared transient signal color with the pre-command image. Detected a stationary bright core paired with a rotating roughly 18-pixel-radius ring. Confirmed the five additional readings in sequential frames, not a single composite or a peak-count. Many false detections occur where rings cross; do **not** count all circle detections. Maximum count we claim here: **28 independently located ring markers**. Not an assertion of an exact upper bound. The moving SE hero, occupied white patch and adjacent red alert supply no reliable additional base ID.
- Sampled **12 of 12 base clips (03–14) from 28 Nov**, three ground frames per clip (early, middle, late); additionally enlarged the minimap on clip 08+35s. Compared the stills from the seven matching defended-base groups (01–05, 09, 10); enemy groups are not civilian sites. Matched earlier camera registrations against the 26 old selector centers, inspecting eight nearby Nov 27 frames, not mistaking the camera center for a building. The Nov 28 08:11 recording's SW pond screenshots are separate from the 10:08 four-hour game.
- **33 adaptation choices on the tested map**: appended three observed defended floors; P25–27; and P18, which previously had no full 7×7 fit. P18 supports a normal 4×4 HQ, full one-tile apron on all four sides, and walkable south approach without clearing source barriers. P24 maps to the river selection; P28 is within the represented southern area. This does not imply that the WC3 founding mechanic offered 33 choices.

## Per-location ledger

Times marked + are seconds into the Nov 27 31:07 short ping excerpt. Coordinates are rounded native pixel centers measured from the pulse, not the old manual center or the fitted HQ. **R** = ring only; the current source set does not establish entrance or interior here. **G** = usable registered region-level ground/timestamp evidence; not exact vertices.

|ID|Ring center|Ground, entrance and limits|
|---|---|---|
|played-SE|—|G: Nov 27 game 2, 32:10 and 68:45; ridge, forest/rock boundary, open grass battle frontage. Tower lines were built, not cliffs. SE red marker overlapping units is not counted as a new ping.|
|played-south|P28 nearby|G: Nov 27 13:40, sandy southern pocket. Tents/palisade not permanent geology. Preserve original selection/index.|
|P01|62,11|G: island beach, Nov 28 clips 09+30 and 10+57, screenshot 05/open-water-rocks. Narrow pale southern access, deep water on the sides. Tower pairs are not prebuilt walls.|
|P02|93,31|R; northern land near bay is not the island mouth.|
|P03|127,26|R; older 26:50 fogged ground view weakly overlaps; no entrance measured.|
|P04|172,45|R; no registered ground entrance.|
|P05|67,54|R; don't equate a nearby yellow house with the ping.|
|P06|107,62|G: ravine shelf west of cleft, Nov 28 11+42, 12+47 and stills 09. Branched dirt, southern loop and open northern side. Defensive grid develops over time.|
|P07|143,81|G-region: southeast side of eastern complex by village/approach, 14+25 and stills 10. **Not** the upper defended shelf to its northwest.|
|P08|178,87|R; eastern plateau not automatically the photographed camp.|
|P09|59,93|G: western mill terrace, 06+3/+52, stills 03/grass-field and wooden-settlement. Higher apron, low road, north partition. Don't use the western boundary settlement footprint twice.|
|P10|44,115|R; not enough ground data to identify this as a specific income enclosure.|
|P11|102,119|R; distinct from map-center combat/camp.|
|P12|68,137|R; overlapping circles, center still distinguishable.|
|P13|37,145|R; near SW pond region, not demonstrated to be the same footprint as played-SW.|
|P14|165,134|R; near eastern features, but not the east pit center or the P26 house.|
|P15|112,153|G-region: stone-post crossing visible in earlier Nov 27 ~111:01 frame. Physical connection is a landmark; origin/ownership and independent HQ footprint unresolved.|
|P16|53,175|R; no registered ground entrance.|
|P17|77,184|R; southern forest, no registered gate or building.|
|P18|116,180|G-region: busy southeast frontage, nearby Nov 27 52:30 view. Hard to localize underneath units; **do not** flatten cliff at the ring. The new HQ is 6.7 world tiles away on available dry land.|
|P19|154,187|R; nearby older camera record is fogged/crowded. A combat screenshot does not verify a new static building.|
|P20|185,167|R; edge clips the green ring; center is inside the map. No extra route through the edge.|
|P21|11,220|R; edge clips the orange ring. No ground-level southwest entrance established.|
|P22|130,222|R; older Nov 27 12:31 sandy frame nearby, but no precise walls/entrance or new base count.|
|P23|183,217|R; at desert edge, not automatically the dark square pit.|
|played-SW|—|G: 28 Nov earlier recording, 08:16:52–08:17:42 source stills and footage. Pond-backed shelf and separate annex. Keep natural separation; don't install the photographed defenses.|
|played-south-central|—|G: steady early game 03+3/+62; still group 01. Grass floor, tree fingers, stream, front beyond the built Inn. Separate from southern desert and southwest pond.|
|**P24**|**111,92**|**Recovered +16.50.** Yellow ring on river peninsula immediately west of minimap house. Separately corroborated by 04+3/+30 and 05+28, still group 02. High shelf, lower tongue, pale foreground water and dark drop pool. Shared selector: River fortress peninsula.|
|**P25**|**76,121**|**Recovered +21.50.** Stationary orange core despite rings overlapping across the bottom; distinct from P12. Founding floor fit, exact source entrance unknown.|
|**P26**|**160,113**|**Recovered +20.00.** Separate yellow ring east of house and well north of P14; disappears by +20.5. Floor fit; not a measure of the house footprint.|
|**P27**|**185,124**|**Recovered +14.25.** Right-edge red core before yellow overlaps it; clipped ring. Floor fit. No inferred external approach.|
|**P28**|**153,225**|**Recovered +19.75.** Lower yellow ring appears after +18.75; different from P22/P23. Near the southern played base (6.7 adapted world tiles from its existing HQ); report association rather than duplicating a selector.|
|Eastern ridge complex|—|G: Nov 28 13+35/+67 and 14+25/+47; screenshot group 10. Raised shelf separate from P07, inset lower enclosure, tree-backed street, east approach and fixed-looking civic settlement. Approximate upper-floor fit; no new built towers.|
|Westwater cove|—|G: Nov 28 08+35, left-edge camera at ~(.10,.29) above the **separate** west-edge fixed settlement/gates ~(.10,.37), 07+30 and still group 04. Grass above coast, west map edge hard-stop; observed fighting, not proof of every route. Defended-floor fit, not a new SC/WC preassigned spawn.|

## Landmark art and remaining fidelity

The mid-west, west-edge and eastern settlement kits now use original sloped shoulder roofs, recessed windows, wall ribs, individual footings and a larger hall among smaller modules, instead of repeating the same tiny flat-roofed box. The two western passage groups use structural pylons, beam ribs and a central blue signal. Shallow embedded pavers mark only the two registered settlement streets. The kit neither spawns units nor changes income, collision or logical doors. Solid footprints remain entirely on pre-blocked dry tiles. No terrain flattening or baked player fortifications.

Gameplay captures at 1366×768 and 844×390 retain fog. The beam signal and street frontages now read at both sizes, although from the east approach only a few roofs are visible: the street geometry is a better match than the house count. The permitted pre-blocked footprint does **not** reproduce the exact original building placement shown behind the tower grid. Do not mark the remaining fixed-house census, exact front doors, resource fence gates, far NW skull-house or SE pit interiors complete. Obtain an unobscured opening-phase camera pass or authoritative map data before encoding those uncertain structures as collision. Keep private source clips/frames and QA sheets outside the bundle.
