# Art Direction and Asset Contract

## The visual standard across modes

Start with the shape. An exaggerated jaw and cheek plane, a heavy brow, a swept crest of hair, flared eaves, or a huge shoulder should read across the room. Use broad planes of saturated local color, cool violet-blue shadows and crisp warm edge light. Distinguish cloth, stone and metal through the width and shape of the highlights. Keep contrast and detail strongest near faces, hands and objectives. Reserve special effects for a clear, timed action.

Use Warcraft III Reforged, World of Warcraft and Dota 2 as references for stylization and battlefield clarity. Invent the designs here. Avoid lifelike portraiture, historical realism, oil-painted illustrations, grain over everything, generic toys and interchangeable human proportions. A new setting can change the weather, palette and motifs while keeping the same way of drawing and modeling.

The campaign menu uses the opening illustration and [River Gate lettering](../assets/crown/river-gate.svg).
Use Fen’s green sash to mark the current order. Keep the mission list on the
shadowed side of the frame. Menu text uses the Latin 400 and 600 cuts of
[Source Sans 3](../assets/fonts/source-sans-3/OFL.txt) from Fontsource 5.3.2.

[The Underkeep](../assets/crown/underkeep.webp) carries Highmere underground.
Match the lobby key, chains, pointed sunburst and purple stone in the
playable vault. Gold marks the next key, mint marks the shrines and violet
links the Warden to his Keepers. Check these at normal camera distance
with a party fighting on top of the objective.

[Highmere](../assets/crown/cover.webp) and [the company](../assets/crown/faces.webp) set the target. Fen has a pointed leaf hood, brown eyes through the wreck, a split tail of green cloth, a broad golden sunburst shoulder with an emerald and a fan of gold fletching. The original glowing eyes on the cover are his late Orosythos look. In earlier scenes use [the watchman](../assets/crown/watchman.webp). Follow [the four eye stages](../assets/crown/reels/mark.webp) in the model, film and portraits. At the first dawn only the iris rim turns green. At the second the iris is jade with a pupil. At the third the whole eye shines. Keep his weight high and his stance planted. Pell's forked white beard and ruby armor, Nix's swept crest and raised violet collar, and Vesper's pale crest, antennae and broad wings identify them before a name appears. The city's great bell hangs between upturned teal roofs. Carry those large shapes into scenery, icon frames and the story panels.

The film uses [the storm](../assets/crown/reels/sea.webp), [the prison](../assets/crown/reels/prison.webp) and [the settlement](../assets/crown/reels/hearth.webp) as close-up references. Check Fen’s face, hood, fingers, shoulder and eyeline at full screen. Use a pose drawn for the moment. Keep the wide battlefield camera for combat. The chapter book, camp and HUD share these illustrations.

### Before making a set

1. Compare a sample portrait, one live model in motion and its surroundings. View at player scale and in silhouette before polishing materials. Stop and revise if the face reads like a real person or the silhouette needs textures or HUD labels to identify it.
2. Follow the same hero through the title, story, selection, field, ability bar and results. Keep identifying shapes, colors and apparent age consistent. Check the palette in sunlight and a dark room. Avoid shrinking the playable figure into background noise.
3. Inspect desktop play, the low setting and reduced motion. Keep enemies, allies, danger zones, pickups and walkable surfaces distinguishable through effects and at rest. Include the adjacent screens when changing an atlas. See the [review guide](review-guide.md).

The main menu belongs to Fen’s campaign. The River Gate briefing introduces the city and the first choice in the story. Keep the campaign route visible through briefings, branching choices and saved progress. Show the valley and team controls after the player chooses Battles. Keep other scenarios in Custom Games with a goal for each collection.

These priorities supersede conflicting historical art notes below.

## Briarford · 2026-12-13

The title and Conquest field share a fantasy setting. Use the original art
in `assets/menu/` for the valley, Hall and twenty captain portraits.
Show only the selected hero on the title. Use the Hall for the full roster.
A guided match uses gold for the current destination and reduces the marker
to a pointer when the player reaches the ring.
`battleRole` selects the same portrait for the title, Hall, room, field and
results. Preserve the order of both atlases. Casts and hits should be legible
at the default desktop camera distance. Keep the visual center,
silhouette, crest and characteristic colors consistent with the portrait.
Use shape, ring and label as well as color to show ownership.

The Hall and battlefield share the articulated rigs in `src/captains/`.
Check the rest pose, both sides of the stride, anticipation, contact,
recovery, casting, defeat and return. Projectiles start at the appropriate
moving hand or implement. A cancelled attack must produce no hit. Check
reduced motion and Low quality. Keep large gestures clear of the ability
cards and preserve the distinction between a hostile area, healing and a
friendly effect. The camera and visual effects cannot reveal hidden units.

Battle demonstrations in `assets/heroes/field/` are staged in the engine
with the game models, effects and sound. Choose the clip by stable key
and update `src/hero-films.js` if the action changes. Review the hero in
the actual match with fog, HUD and opponents as well as on the Hall stage.

The broken Sun Gate frames North Ridge. The planks, skiff and lion outlet
mark South Ford. Keep the stone and wood silhouettes off the playable road.
The mapped ground, water and instanced woods must work on both graphics
tiers. Check silhouettes at a bend and on the far side of each ring. The
Ranger pavilion and Spring use a reserved bank outside the capture radius.
Leave room there for the building and its team colors.

Batch static masonry and vegetation. Keep moving heroes, flags and capture
progress separate. Respect fog and dispose of field resources on exit.
The older sci-fi references below continue to apply to Iron Rain.

## Legacy Iron Rain references

Read [Art Quality Standard](art-quality-standard.md). StarCraft II now leads
sci-fi architecture, scale and battlefield readability. Dawn of War IV supplies
weight and distinct faction silhouettes; Forsaken supplies painterly richness.
Compare gameplay with gameplay. Label cinematic, loading, menu and promotional
references separately. Apply one coherent language across those surfaces, not
only the map. Preserve the original Zillions identity and existing siege rules.

## Iron Rain architecture

Alex explicitly chose stronger sci-fi. The default human settlement now targets
armored expedition architecture: ivory ceramic armor, blue-grey panels, steel
frames, amber markings and sparse cyan sensors. Author gatehouses as deep
mechanical passages with retracted blast doors. Keep openings visibly clear.
The reproducible source is `tools/art/toy_kit/frontier.py`; stable European
asset IDs preserve loading and saves. Other culture kits remain legacy.

## Expedition kit target

Keep the same stylized proportions when drawing science-fiction units for these scenarios.

- Read the silhouette before the surface detail.
- Exaggerate weapons, shoulders, doors, turrets, and power systems.
- Keep broad armor planes and simple material groups.
- Use warm amber for human interaction and construction.
- Use cyan for human power and sensors.
- Use violet and magenta for Hive organs and weak points.
- Do not pursue photorealism.
- Do not use detail that disappears at the gameplay camera distance.

The player must identify a unit or building from its black silhouette at the
normal gameplay zoom.

## Scale

One world unit is one terrain tile.

| Asset | Target height | Target footprint |
| --- | ---: | ---: |
| Marine | 1.0 | 0.55 |
| Hero | 1.3 | 0.75 |
| Basic Hive unit | 0.9 | 0.7 |
| Wall module | 1.2 | 1.0 |
| Gate pylon | 2.4 | 0.55 |
| Mine | 2.5 | 2.0 |
| Barracks | 2.2 | 2.2 |
| Tower tier 1-3 | 3.5-5.2 | 2.0 |
| HQ tier 1-3 | 5.5-8.0 | 4.8 |

The asset origin must be at ground center. Positive Y is up in the GLB. The
model faces negative Z, which matches the Three.js camera convention. Blender
source faces positive Y before export axis conversion.

## Human Shape Language

- Use trapezoids, armored wedges, cylinders, and chamfered rectangles.
- Make the base heavy and the functional top easy to read.
- Show a building's job in its largest moving or glowing part.
- Keep one hull family: warm ivory plate, dark graphite frame, orange hazard
  trim, cyan power.
- Use faction color as a controlled secondary panel, not a full-body tint.

## Hive Shape Language

- Use asymmetry, curved shells, exposed tissue, and uneven limbs.
- Keep the center of mass low and forward.
- Make weak points emissive and visible from above.
- Do not reuse human mechanical shapes.

## Tier Language

An upgrade must change the silhouette.

- Tier 1: deployed field equipment. Low, exposed, and lightly armored.
- Tier 2: fortified production asset. Add mass, armor, and one secondary system.
- Tier 3: landmark. Add height, a unique crown, and an unmistakable active
  mechanism.

Do not communicate a tier by color or tiny attachments alone.

## Unit Requirements

Every production unit must provide:

- idle, move, attack, hit, and death motion
- one named weapon or ability socket
- readable feet and facing direction
- a shadow-safe ground origin
- faction color support
- a low-cost crowd variant when the normal asset exceeds the crowd budget

Heroes also need a cast pose and one silhouette-defining prop.

## Building Requirements

Every production building must provide:

- complete model for each visible tier
- construction or deployment state
- damaged state below 50 percent health
- destroyed shell or ruin state
- named effect sockets
- doors, muzzles, rotors, or cores that show its function

Terrain-derived walls and gates remain assembled at runtime. Their authored
modules must follow the generated rampart path instead of replacing it.

## Names and Sockets

Use lower snake case.

- Root: `asset_root`
- Animated body: `body`
- Weapon: `weapon`
- Limbs: `leg_l`, `leg_r`, `arm_l`, `arm_r`
- Muzzle: `socket_muzzle`
- Ability: `socket_ability`
- Damage smoke: `socket_damage`
- Building moving part: `part_turret`, `part_rotor`, or `part_core`

Do not rename a socket after the asset reaches `main` without updating the
asset validator and runtime binding.

## Browser Budgets

These are hard budgets for the first production slice.

| Asset | Triangles | Materials | Texture memory |
| --- | ---: | ---: | ---: |
| Hero | 8,000 | 4 | 4 MB |
| Marine | 4,000 | 4 | 2 MB |
| Basic Hive unit | 3,500 | 3 | 2 MB |
| Small building | 8,000 | 4 | 4 MB |
| HQ | 18,000 | 5 | 8 MB |
| Wall or gate module | 2,500 | 3 | 2 MB |

Use one atlas per faction kit where practical. Prefer 1024 px atlases. Use
2048 px only when the gameplay camera proves that 1024 px is insufficient.

## Acceptance

An asset is not approved from a Blender viewport alone.

1. Validate the GLB.
2. Load the review gallery.
3. Test the silhouette view.
4. Test normal gameplay zoom.
5. Test High and Low graphics modes.
6. Run a five-minute Level 1 battle.
7. Confirm no gameplay collision or deterministic state changed.

## Runtime Procedural Art Playbook

The runtime art layer (everything that renders without a GLB) lives in three
modules, one pattern each. Read this before "improving the art" — it encodes
what was learned shipping the current look.

### The three modules and their contracts

- `src/horde-art.js` — every zombie type is merged vertex-colored geometry
  drawn as instanced meshes: `body` + swinging `arms` (single pivot, per-type
  cadence) + unlit glow `eyes`. Both the game renderer and the menu vignette
  write through the same `HordeArt` writer, so the menu horde IS the game's.
  Budget: keep massed types near 1,200–1,600 triangles — these instance up to
  `ZMAX` (1,700) times, and smooth vertex normals keep low-segment capsules
  looking round at gameplay zoom.
- `src/unit-art.js` — troops and heroes share one articulated rig: leg and
  arm groups pivot at hip/shoulder with rest rotation 0, registered in
  `userData.limbs`, which is exactly what `_syncUnits`' stride animation
  drives. Weapons carry `userData.restPos/restRot` and live in
  `userData.weaponParts`. Bodies are capsules/ellipsoids (smooth), gear and
  armor plates stay crisp — soft body under hard equipment.
- `src/building-art.js` — each building is MERGED geometry: one shadowed
  body mesh + one always-lit glow mesh + one night-window mesh (≈3 draw
  calls regardless of part count — that budget is what buys the detail).
  Only parts that move (turret `head`, `rotor`, `flame`, `flag`, `core`)
  stay separate meshes, on the same `userData` names the renderer binds.
  Damage soot, critical flicker, and construction ghosts all work by
  mutating the merged materials — never share those materials across
  buildings.

### Surface detail: the atlas pipeline

Vertex colors carry hue; textures carry SURFACE. `tools/art/gen_textures.py`
(python3 + Pillow) generates `assets/textures/colony-atlas.png` — panel
seams, rivets, grime streaks, brushed steel, cracked concrete, solar cells —
and `assets/textures/terrain-grain.png`. Two rules make it composable:

1. Tiles are near-neutral luminance so they multiply under any palette hue.
2. Every tile carries an edge-AO vignette, so every mapped face gets contact
   shadows at its corners for free.

`building-art.js` picks a tile per part from the part's hex
(`atlasTileFor`), and `build()` bakes a vertical AO ramp (dark footings →
bright crowns — hand-painted value structure) plus positional grime noise
into the vertex colors. If you add a material family, add a tile and a hex
mapping — do not hand-UV individual parts.

### Authored GLBs

`USE_AUTHORED_BUILDINGS` in `building-art.js` is off: the textured
procedural kit outclasses the first art-slice GLBs. The GLB path still
works — drop better models (purchased packs, sculpted exports) into
`assets/` and flip the flag, or extend the manifest in `src/assets.js`.
Runtime network access cannot fetch asset packs (the sandbox proxy blocks
asset CDNs); authored assets must be committed to the repo.

### Verify against REAL renders, never flat previews

The single biggest trap: judging art from a headless rasterizer or Blender
viewport. The live renderer on High has AgX tone mapping, image-based lighting,
hemisphere + directional light, soft 2048 px shadows, bloom, ambient
occlusion, and fog. Medium and High promote the procedural terrain,
buildings, and units from Lambert to MeshStandard so that light lands on
the city, not only on authored GLBs. Low keeps the Lambert path. Flat previews systematically
undersell it and will steer you toward over-darkening and over-detailing.
Use `tools/preview-shot.mjs`:

    python3 -m http.server 8123        # from the repo root
    node tools/preview-shot.mjs city out.png 1 8   # boots a built city
    ZOOM=16 node tools/preview-shot.mjs city close.png

It boots the actual game headless (Chromium + playwright-core), can found
and fully construct a city instantly, and screenshots true gameplay frames.
Judge every art change there before pushing.

## Painted frontier environment pass — November 2026

Alex's new reference bar is the terrain/base readability and material richness of
StarCraft and Warcraft III. This supersedes the previous texture-free environment
constraint, not the requirement for readable silhouettes or original assets.

- Blend painted grass into worn working earth; keep routes in continuous stone.
- Dark slate faces and pale ramp beds separate impassable cliffs from entrances.
- Preserve biome palettes, unit colours, building tiers and collision geometry.
- Use fuller clustered foliage, restrained roof joints and weathered foundations.
- Judge the actual playable camera, not a texture sheet or a cinematic close-up.

`assets/materials/frontier-atlas.webp` is an original AI-generated four-material
atlas (grass, earth, paving, rock), generated for this project on 2026-11-20.
It contains no extracted Blizzard assets. World-space sampling and shared atlas
storage keep detail coherent without per-building image downloads. Control maps
are presentation-only and consume no simulation randomness.

Reference study (composition/material principles only):
- https://news.blizzard.com/en-us/article/5740267/game-guide-terran-ramp-defense
- https://news.blizzard.com/en-us/article/23395649/revisiting-the-warcraft-iii-editor
- https://www.playground.ru/warcraft_3/news/blizzard_vernuli_originalnyj_warcraft_3_v_battle_net-1841635

Cliff contour refinement incorporates the reviewed terrace-mesh changes from
`cursor/smooth-cliff-rims-0f49` (PR #128), without importing its unrelated files.
The navigation regression suite remains the authority on actual access.

## Colony crew

The shared builder is a compact amber utility rig with dark feet/backpack, a
cyan visor, and a work tool. It is smaller than the hero and has no gun. Its
route bob and working-tool movement reflect simulation status without changing
collision. The procedural mesh is retained across frames and disposed on a
new battlefield. High and Low must both keep its silhouette readable.
## Combat intent cues

A small red ring marks the hero's current automatic attack target; amber marks
an explicit Focus attacks choice. Inspection retains its larger cyan/red ring.
Acid impact warnings use yellow-green outlines; heavy smashes use orange.
A growing white timing ring approaches the fixed impact boundary.
Only show pending warnings within allied vision, in both High and Low. Render
from simulation windup state rather than a presentation event timer, and pool
up to 48 cue meshes to bound cost. Dispose the pool when the game changes.
