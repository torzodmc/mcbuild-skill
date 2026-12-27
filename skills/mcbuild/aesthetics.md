# MCBuild Aesthetics & Architectural Craft Reference (`1.21.4`)

This skill turns structurally valid blueprints into **jaw-dropping, cohesive Minecraft architecture** grounded in real-world design theory and pro builder craft (Grian's silhouette/proportion/depth pillars, BdoubleO100's value-matched layering & texturing, and Keralis's lived-in detailing & three-layer lighting).

> **Creative Freedom Rule:** These are **craft principles, never rigid linter quotas**. Match interior/exterior detail density to the user's request while keeping palettes cohesive, silhouettes dynamic, and lighting intentional.

---

## 1. The 8 Ugly-Build Anti-Patterns & Instant Fixes

| # | Why a Build Looks "Ugly" | Instant Fix |
|---|---|---|
| 1 | **Soup Texturing** (mixing diorite, granite, oak, and cobble randomly) | Use **Parent + Child** texturing: 60–75% one dominant Parent block + 25–40% subtle Children of the **same brightness and hue family**. |
| 2 | **Shoebox Syndrome** (one flat rectangle, 90° box, single roofline) | Build **composite silhouettes**: L/T/U/stepped footprints, projecting bays or towers, and staggered ridge heights. |
| 3 | **Flat Cardboard Walls** (pillars, walls, glass, doors all on one plane) | Enforce **3-Plane Depth**: Frame/pillars **+1 outward**, wall infill at **0**, glass panes & doors **-1 recessed** inward. |
| 4 | **Undertone Clashes** (cool blue-gray stone randomly touching harsh bright white or warm orange without intent) | Lock **one undertone temperature** per material family and buffer transitions with a trim/depth break or darker plinth. |
| 5 | **Flush / Paper-Thin Roofs** (roof stops right at the wall edge) | Always set `overhang >= 1`, contrast roof color against walls, add `backingBlock` + `soffitTrimBlock`, and break long ridges with dormers, gables, or chimneys. |
| 6 | **Floating / Unanchored Bases** (wood or plaster touching grass directly) | Ground every build with a **heavier, darker stone plinth** (1–2+ blocks tall) plus clustered weathering near ground contact. |
| 7 | **Torch-Grid Spam** (flat torches every 3 blocks on walls) | Use **Three-Layer Lighting**: hidden ambient glow + hanging `lantern` on `chain` / desk `candle`s + warm fireplace/accent contrast. |
| 8 | **Void Placement & Popping Paths** (isolated house on flat grass, or paths accidentally stacked 1 block too high at `$groundY + 1`) | Lock `$groundY` in `vars`: **paths ALWAYS replace blocks AT `y = $groundY`** (flush with grass!), never popped on top. Step up ONLY at intentional porch stairs. |
| 9 | **Blank Gradient Walls** (nice stone/plaster gradient, zero windows or wall architecture) | **Max 4–5 Block Unbroken Span Rule:** Gradient is the canvas, NOT the decoration — add recessed framed windows, pilasters, storey moldings, alcoves, lanterns, or ivy every 4–5 blocks! |
| 10 | **Empty Box Interiors (1 Bed + 2 Chests)** | Build **5-Layer Lived-In Rooms** (ceiling beams, wall wainscoting/shelves, floor inlays/rugs, 2–3 curated furniture vignettes, clear 2-wide walkway) whenever furnishing an interior! |
| 11 | **Awkward Empty Hollow Roof Caverns** | On tall/multi-story builds, **cap the top floor with a finished flat/beamed ceiling** leaving the decorative roof cavity cleanly sealed — OR in vaulted halls, add exposed timber trusses + chandeliers every 3–4 blocks! |

---

## 2. Core Design System: 60-30-10, Texturing & Gradients

### The 60-30-10 Palette Ratio
- **60% Dominant Body:** Walls and primary massing. Calm, cohesive, medium contrast—never loud accent blocks.
- **30% Structural Frame & Roof:** Corner pillars, floor bands, foundation plinth, and roof slopes. Anchors the silhouette against the sky and frames the 60%.
- **10% Focal Accent & Light:** Shutters, trim lines, oxidized copper highlights, resin bricks, banners, greenery, and warm/cool light sources. *Restraint makes the 10% sing.*

### Parent + Child Texturing (NOT Random Polka Dots)
- Choose **1 Parent** (60–75% weight) and **1–2 Children** (25–40% total weight) that merge cleanly from 15 blocks away:
  - *Good:* `stone_bricks` (65) + `cracked_stone_bricks` (20) + `mossy_stone_bricks` (15)
  - *Good:* `tuff_bricks` (65) + `polished_tuff` (20) + `tuff` (15)
  - *Bad:* `diorite` (33) + `cobblestone` (33) + `oak_planks` (33) — chaotic visual noise!
- Keep **moss, grime, and cracks clustered** near damp foundations, shaded corners, and under roof eaves rather than scattered uniformly.

### Value-Matched Gradient Ladders (Dark Base -> Light Upper / Dry Peak)
Never use straight horizontal stripes—feather transitions organically using `scatter` or overlapping weighted `box`/`replace` bands.

- **Cool Stone (Medieval / Castle):** `cobbled_deepslate` -> `tuff` -> `cobblestone` -> `andesite` -> `stone_bricks` -> `polished_andesite`
- **Dark Gothic / Industrial:** `blackstone` -> `polished_basalt` -> `cobbled_deepslate` -> `cracked_deepslate_bricks` -> `deepslate_bricks` -> `tuff_bricks`
- **Warm Earth / Rustic:** `packed_mud` -> `mud_bricks` -> `terracotta` -> `bricks`
- **Pale / Clean White (Stucco / Modern / Elven):** `tuff` -> `light_gray_concrete_powder` -> `diorite` -> `calcite` -> `smooth_quartz` -> `white_concrete`
- **Copper Oxidation (Roof / Trim Aging):** `cut_copper_stairs` -> `exposed_cut_copper_stairs` -> `weathered_cut_copper_stairs` -> `waxed_oxidized_cut_copper_stairs` -> `dark_prismarine`
- **Pale Amber (1.21.4 Showcase):** `tuff_bricks` -> `pale_moss_block` -> `pale_oak_planks` -> `calcite` (with sharp **10% accent** of `resin_bricks` / `chiseled_resin_bricks`)

---

## 3. The 7-Step Aesthetic Decision Loop (Run Before Writing JSON)

1. **Concept & Focal Point:** Name the style, mood (cozy, imposing, serene, arcane, sleek), and **one hero feature** (arched gatehouse, sweeping curved pagoda roof, bay window tower, sunlit atrium).
2. **Undertone & 60-30-10 Lock:** Pick one verified palette below (or build one following the ladders). Verify unknown IDs via `node "<MCBUILD_CLI>" blocks <query>`. Put weighted mixes inside top-level `palettes`.
3. **Silhouette & Proportions:** Combine at least **2 intersecting or stepped volumes** (e.g., main hall + entry porch + dormer/tower). Follow rule of thirds: sturdy heavy base -> lighter upper floor -> generous roof spanning ~35–45% of visual height (for pitched styles).
4. **3-Plane Depth Carving:** Pull corner/bay pillars `+1` forward (`box` `mode: "frame"`), run horizontal floor bands between stories, recess `glass_pane` windows and `door`s `-1` inward with stair sills/lintels and open trapdoor shutters.
5. **Roofing, Overhangs & Skyline:** Use `compound_roof` for intersecting wings (`overhang: 1` or `2`, contrasting `soffitTrimBlock`, solid `backingBlock`). Break large roof slopes with a dormer, chimney (`campfire` smoke), or `lightning_rod` spire finial.
6. **Three-Layer Lighting:**
   - *Ambient:* hidden glow (`ochre_froglight`, `shroomlight`, `sea_lantern`) under carpets, leaves, or behind `copper_grate`.
   - *Task:* hanging `lantern[hanging=true]` on `chain`, porch sconces, table `candle[lit=true,candles=2]`.
   - *Accent:* warm hearth (`campfire` behind `iron_bars`), contrasting `soul_lantern` or stained glass glow.
7. **Ground Integration & Framing:** Ground plinth below `floorY`, curved mixed path (`coarse_dirt` + `rooted_dirt` + `cobblestone` / `andesite`), window flower boxes, and clustered `azalea_leaves` / `flowering_azalea_leaves` bushes.

---

## 4. Ten Verified 1.21.4 Master Style Palettes

*Every block ID below is verified in MC 1.21.4 (`dist/mcmeta/blocks.json`).*

### 1. Warm Medieval / Storybook Cottage
- **60% Body:** `calcite` + `white_terracotta` upper plaster; `stone_bricks` lower story
- **30% Frame/Roof:** `stripped_spruce_log` frame, `deepslate_tile_stairs` steep roof, `spruce_stairs` soffit trim
- **10% Accent/Light:** `mossy_stone_bricks`, `spruce_trapdoor` shutters, `lantern`, `azalea_leaves`
- **Signature Detail:** Overhanging upper timber story, dormer window, stone chimney with `campfire`.
- **Avoid:** Raw `cobblestone` upper walls or matching `oak_planks` roof on `oak_planks` walls.
```json
{
  "$plaster": [{ "block": "calcite", "weight": 72 }, { "block": "white_terracotta", "weight": 28 }],
  "$stone": [{ "block": "stone_bricks", "weight": 65 }, { "block": "cracked_stone_bricks", "weight": 20 }, { "block": "mossy_stone_bricks", "weight": 15 }],
  "$frame": "stripped_spruce_log",
  "$roof": "deepslate_tile_stairs",
  "$roof_trim": "spruce_stairs"
}
```

### 2. Dark Gothic / Cathedral & Citadel
- **60% Body:** `cobbled_deepslate` + `cracked_deepslate_bricks` + `deepslate_bricks`
- **30% Frame/Roof:** `polished_basalt` ribs/columns, `blackstone` spires/parapets, `tuff_bricks` arches
- **10% Accent/Light:** `iron_bars`, `red_nether_bricks` trim, `soul_lantern` eerie cyan contrast
- **Signature Detail:** Pointed gothic `arch` windows, tall buttresses stepping outward at the base, steep conical towers.
- **Avoid:** Mixing bright white `diorite` patches or cheery light wood doors.
```json
{
  "$wall": [{ "block": "deepslate_bricks", "weight": 60 }, { "block": "cracked_deepslate_bricks", "weight": 25 }, { "block": "cobbled_deepslate", "weight": 15 }],
  "$pillar": "polished_basalt",
  "$trim": "tuff_bricks",
  "$roof": "deepslate_tile_stairs",
  "$accent": "red_nether_bricks"
}
```

### 3. Tricky Depths / Dwarven & Steampunk (1.21 Showcase)
- **60% Body:** `tuff_bricks` + `polished_tuff` + `tuff`
- **30% Frame/Roof:** `cobbled_deepslate` plinth, `exposed_cut_copper_stairs` -> `weathered_cut_copper_stairs` roof
- **10% Accent/Light:** `oxidized_copper_grate` (backlit!), `copper_bulb[lit=true]`, `ochre_froglight`, `mud_bricks`
- **Signature Detail:** Hidden `ochre_froglight` behind `oxidized_copper_grate` vents, industrial pipes (`chain` + `copper_grate`).
- **Avoid:** Over-saturating every wall with bright unoxidized copper blocks.
```json
{
  "$wall": [{ "block": "tuff_bricks", "weight": 65 }, { "block": "polished_tuff", "weight": 20 }, { "block": "tuff", "weight": 15 }],
  "$base": "cobbled_deepslate",
  "$roof": [{ "block": "exposed_cut_copper_stairs", "weight": 55 }, { "block": "weathered_cut_copper_stairs", "weight": 45 }],
  "$grate": "oxidized_copper_grate",
  "$accent": "mud_bricks"
}
```

### 4. Pale Amber Sanctuary (1.21.4 Showcase)
- **60% Body:** `pale_oak_planks` + `calcite`
- **30% Frame/Roof:** `stripped_pale_oak_log` pillars, `tuff_bricks` foundation & cool roof contrast
- **10% Accent/Light:** `resin_bricks` / `chiseled_resin_bricks` burnt-orange focal bands, `pale_hanging_moss`, `closed_eyeblossom` / `open_eyeblossom`
- **Signature Detail:** Stark ghost-white timber contrasted tightly against glowing burnt-amber resin arches and hanging pale moss.
- **Avoid:** Mixing warm oak/birch wood randomly inside the desaturated pale palette.
```json
{
  "$wall": [{ "block": "pale_oak_planks", "weight": 68 }, { "block": "calcite", "weight": 32 }],
  "$frame": "stripped_pale_oak_log",
  "$roof": "tuff_brick_stairs",
  "$accent": [{ "block": "resin_bricks", "weight": 75 }, { "block": "chiseled_resin_bricks", "weight": 25 }],
  "$moss": "pale_moss_block"
}
```

### 5. Japanese Pagoda / Cherry Shrine
- **60% Body:** `calcite` + `white_concrete` shoji infill
- **30% Frame/Roof:** `stripped_dark_oak_log` timber, `deepslate_tile_stairs` tiered sweeping eaves
- **10% Accent/Light:** `mangrove_planks` / `red_nether_bricks` vermilion beams, `bamboo_trapdoor`, `cherry_leaves`, `lantern`
- **Signature Detail:** Stepped overhangs flaring gently wider near eaves, upturned corner slabs, serene bamboo/cherry courtyard.
- **Avoid:** Boxy flush gables without curved/extended eaves.
```json
{
  "$wall": [{ "block": "calcite", "weight": 65 }, { "block": "white_concrete", "weight": 35 }],
  "$frame": "stripped_dark_oak_log",
  "$roof": "deepslate_tile_stairs",
  "$accent": "mangrove_planks",
  "$foliage": "cherry_leaves"
}
```

### 6. Arcane / Elven Fantasy Tower
- **60% Body:** `calcite` + `smooth_quartz`
- **30% Frame/Roof:** `dark_prismarine` & `waxed_oxidized_cut_copper_stairs` tall curved spire (`cone` with `curve: 0.65`)
- **10% Accent/Light:** `amethyst_block`, `pearlescent_froglight`, `prismarine_bricks`, `flowering_azalea_leaves`
- **Signature Detail:** Corbeled upper observatory flaring wider than lower shaft, wrap-around balcony, glowing crystal lanterns.
- **Avoid:** Heavy muddy cobblestone walls clashing with crystalline roofs.
```json
{
  "$wall": [{ "block": "calcite", "weight": 65 }, { "block": "smooth_quartz", "weight": 35 }],
  "$trim": "prismarine_bricks",
  "$roof": [{ "block": "waxed_oxidized_cut_copper_stairs", "weight": 60 }, { "block": "dark_prismarine", "weight": 40 }],
  "$glow": "pearlescent_froglight",
  "$accent": "amethyst_block"
}
```

### 7. Modern Minimalist Architectural Villa
- **60% Body:** `white_concrete` + `smooth_quartz` clean cantilevered boxes
- **30% Frame/Roof:** `gray_concrete` framing bands, flat overhanging slab roofs, `spruce_stairs` warm ceiling soffits
- **10% Accent/Light:** Full-height `glass_pane` curtain walls, recessed `sea_lantern`, manicured `azalea_leaves` hedges
- **Signature Detail:** Interlocking asymmetrical cantilevered volumes, crisp shadow reveals, infinity pool accent.
- **Avoid:** Cracked/mossy stone noise or steep medieval triangle roofs.
```json
{
  "$wall": [{ "block": "white_concrete", "weight": 70 }, { "block": "smooth_quartz", "weight": 30 }],
  "$frame": "gray_concrete",
  "$soffit": "spruce_planks",
  "$light": "sea_lantern"
}
```

### 8. Nordic / Viking Longhouse
- **60% Body:** `stripped_spruce_log` + `packed_mud` low walls
- **30% Frame/Roof:** Steep `dark_oak_stairs` sweeping A-frame hull roof, `cobblestone` + `tuff` plinth
- **10% Accent/Light:** `chain`, `iron_bars`, `campfire` smoke vents, crossed ridge timber horns, `lantern`
- **Signature Detail:** Heavy overhanging ridge beams projecting beyond gable peaks, central long hearth.
- **Avoid:** Pastel concrete or thin flat roofs.
```json
{
  "$wall": [{ "block": "packed_mud", "weight": 65 }, { "block": "spruce_planks", "weight": 35 }],
  "$base": [{ "block": "cobblestone", "weight": 55 }, { "block": "tuff", "weight": 45 }],
  "$frame": "stripped_spruce_log",
  "$roof": "dark_oak_stairs"
}
```

### 9. Desert Oasis Sandstone Pueblo
- **60% Body:** `smooth_sandstone` + `cut_sandstone` stepped terraces
- **30% Frame/Roof:** `terracotta`, `mud_brick_stairs` parapet trims, `sandstone_stairs` ledges
- **10% Accent/Light:** `dark_prismarine` / `weathered_cut_copper_stairs` oasis awning stripes, `azalea_leaves`, `lantern`
- **Signature Detail:** Flat crenellated roofs, projecting wooden beam ends, cool recessed shaded colonnades (`arch`).
- **Avoid:** Dark cold spruce roofs or green mossy stone blocks.
```json
{
  "$wall": [{ "block": "smooth_sandstone", "weight": 68 }, { "block": "cut_sandstone", "weight": 32 }],
  "$trim": "mud_bricks",
  "$roof": "sandstone_stairs",
  "$accent": "dark_prismarine",
  "$warm_accent": "terracotta"
}
```

### 10. Rustic Woodland Cabin / Apothecary
- **60% Body:** `mud_bricks` + `packed_mud` + `spruce_planks`
- **30% Frame/Roof:** `mossy_cobblestone` + `mossy_stone_bricks` base, `spruce_stairs` / `dark_oak_stairs` cozy eaves
- **10% Accent/Light:** `barrel`, `flower_pot`, `azalea_leaves`, `flowering_azalea_leaves`, `lantern`, `bricks` chimney
- **Signature Detail:** Deep welcoming front porch with hanging lanterns, stacked barrels/crate clutter, overgrown leaf edges.
- **Avoid:** Sterile polished quartz or bare flat walls lacking porch framing.
```json
{
  "$wall": [{ "block": "mud_bricks", "weight": 60 }, { "block": "packed_mud", "weight": 40 }],
  "$base": [{ "block": "mossy_cobblestone", "weight": 55 }, { "block": "mossy_stone_bricks", "weight": 45 }],
  "$frame": "stripped_spruce_log",
  "$roof": "dark_oak_stairs",
  "$chimney": "bricks"
}
```

---

## 5. DSL `v1.1` Beauty Recipes

- **3-Plane Timber Frame Wall:** Put `box` `mode: "walls"` on the inner rectangle `[x+1, y, z+1]..[x2-1, y2, z2-1]`, then `box` `mode: "frame"` (using `$frame` logs) on the outer corners `[x, y, z]..[x2, y2, z2]` — instant shadow depth + auto-aligned log axes!
- **Recessed Window With Sill & Shutters:** Carve wall opening (`air`), place `glass_pane` inside the inner wall plane, upside-down stairs above as lintel, right-side-up stair or slab below as sill, and open `spruce_trapdoor` / `dark_oak_trapdoor` flanking each side.
- **Clean Multi-Wing Roof:** Prefer `compound_roof` with `overhang: 1` (or `2` on grand halls), contrasting `soffitTrimBlock` along eaves, solid `backingBlock`, and `gableWallBlock` matching upper story plaster.
- **Weathered Ground Contact:** Apply a `replace` pass with `chance: 0.25–0.35` on the bottom 1–2 rows of stone walls only (e.g., swapping `stone_bricks` -> `mossy_stone_bricks` / `cracked_stone_bricks`) so grime gathers naturally near the ground.
- **Hanging Lantern Fixture:** Place `chain` hanging down from roof soffit/beam, then `lantern[hanging=true]` directly beneath it (never float bare lanterns!).
- **Smoking Chimney:** Build a narrow tapered stack (`bricks` or `tuff_bricks`), top with `campfire` surrounded on 4 sides by `spruce_trapdoor[open=true]` or `brick_stairs` collar, rising 2+ blocks above the roof ridge.
- **Organic Hedges & Paths:** Use `scatter` (`density: 0.35–0.55`) with `coarse_dirt` / `rooted_dirt` / `cobblestone` along walkway strips, and stack small asymmetric clusters of `azalea_leaves` + `flowering_azalea_leaves` hugging foundation corners.
- **Interior Ceiling & Floors:** Run exposed `$frame` or stair beams across ceilings, break flat floors with bordered plank inlays or subtle carpets, and place `bookshelf` + `chiseled_bookshelf` / `lectern` / `barrel` / `flower_pot` clusters only where they suit the room's purpose.

---

## 5.5 Deep Interior Craft, Wall Articulation, Ground-Datum Paths & Finished Roofs

### A. Strict Ground-Datum & Flush-Path Discipline (Zero Messed-Up Y-Levels!)
Before writing any ops, define an explicit **Y-Elevation Table inside `vars`**:
```json
"vars": { "groundY": 0, "plinthTopY": 1, "floor1Y": 2, "floor2Y": 7, "roofBaseY": 12 }
```
- **Flush Paths Rule:** Walkways, garden paths, roads, and courtyards (`dirt_path`, `coarse_dirt`, `rooted_dirt`, `cobblestone`, `andesite`, `gravel`) **MUST REPLACE the terrain AT `y = $groundY`** (identical Y to surrounding `grass_block` — NEVER placed on top at `y = $groundY + 1`!).
- **Clean Stoop Steps Only:** Only deliberate front-door porch stairs/slabs step up cleanly from `$groundY` to `$floor1Y`. Never let a path randomly jump 1 block higher as it approaches a building!

### B. The No-Blank-Gradient-Wall Rule (Max 4–5 Blocks Unbroken!)
Gradient texturing is ONLY the **background canvas**, NEVER a substitute for architectural features:
- Never let any exterior wall run more than **4–5 blocks** without an architectural break:
  - **Framed Recessed Window:** Carve `air`, inset `glass_pane` `-1` deep, upside-down stair sill, stair/slab lintel, open trapdoor shutters, and under-window flower box (`dirt` + trapdoors + `poppy`/`cornflower`/`azalea_leaves`).
  - **Storey Divider Band:** Run a continuous horizontal band of slabs, upside-down stairs, or contrasting trim between ground and upper stories.
  - **Vertical Pilasters & Buttresses:** Step corner & bay columns (`stripped_*_log` or stone walls) `+1` block outward every 4–5 blocks.
  - **Wall Breaks for Windowless Sides:** Arched stone niches/alcoves, chimney breasts, hanging `lantern` sconces on fences/trapdoors, balconies, or climbing `azalea_leaves` / `vine` trellises.

### C. Lived-In 5-Layer Interiors (Never Just "1 Bed & 2 Chests in a Square Box")
Whenever the user wants an interior (still respecting zero forced linter quotas for intentional empty shells):
1. **Take Off the Blindfold First (`mcbuild room-map`):** Build the shell, floors, stairs, and windows first, then run `mcbuild room-map` to inspect every room's exact free wall spans, windows (`G`), doors (`D`), stairs (`S`), and 2-wide walkway (`*`).
2. **Finish Room Architecture (`room_trim`):** Use `room_trim` with your theme's own blocks for floor borders, corner pillars, wainscoting, exposed ceiling beams (`beamAxis: "auto"`), and inward cornice stairs — it automatically skips doors, windows, and stairs.
3. **Invent Custom Theme-Specific Pieces (`layers` + `place_in_zone`):** Draw 3–6 bespoke custom components per build using compact 3D ASCII `layers` (`{ front, key, layers }`) — hearths, sunken tea pits, sci-fi consoles, aquariums, canopy beds, pipe organs, alchemy labs, chandeliers — and snap them cleanly to walls, corners, centers, or sloped ceilings with `place_in_zone` (`avoidWindows: true`, `avoidOpenings: true`).
4. **Pull Key Groupings Off the Perimeter:** Avoid pushing every single item flat against the outer walls — anchor a central carpet/hearth/table/island vignette while keeping the `*` walkway spine open!
5. **Inspect `<slug>_interiors.png` at Eye Level:** Check every rendered room panel in `<slug>_interiors.png` for bare walls, flat ceilings, covered windows, or empty corners and refine before handoff.
   - *Inspiration Vignettes (invent freely for ANY theme — medieval, modern, Japanese, gothic, sci-fi, underwater):*
     - *Hearth / Lounge:* Recessed fireplace/stove, L-seating around a low table over a patterned rug, corner greenery.
     - *Kitchen / Tavern:* L-counter with barrels/cabinets, cauldron sink + lever faucet, smoker/furnace stove, hanging pot shelf.
     - *Quarters / Bedroom:* Framed bed with nightstands + warm lanterns/candles, rug, recessed wardrobe, writing desk.
     - *Study / Arcane / Tech:* Floor-to-ceiling mixed bookshelf or glowing console wall, central lectern/worktable/holotable, hanging chandelier.
     - *Large Halls (`> 10` blocks wide):* Divide into inviting bays using interior `arch` frames, pillars, or partial half-walls instead of leaving one sterile empty square!

### D. Finished Ceilings & Clean Roof Volumes on Tall Buildings
- **Default for Tall / Multi-Story Buildings:** Cap the top habitable floor with a **clean finished flat or beamed ceiling**, keeping the steep pitched roof or decorative spire cavity above **cleanly sealed off** — never leave an awkward empty hollow attic void accessible to the player!
- **For Grand Vaulted Halls (Cathedrals / Great Halls / Barns):** If keeping the roof open overhead, finish the underside with **exposed timber roof trusses / arched cross-beams every 3–4 blocks + hanging chain chandeliers** so looking upward feels architectural and intentional.
- **Accessible Attics:** Only run stairs up into a roof loft if you actually furnish it purposefully (cozy library loft, observatory, map room, or detailed storage nook).

---

## 6. Eight-Point Visual Beauty Self-Critique Rubric (`read_file` on PNGs)

Whenever you inspect `<slug>_preview.png` (and any opt-in `snap` PNGs), grade these 8 questions honestly before delivering:
1. **Silhouette:** Against the empty background, does the outline look dynamic and stepped—not a single flat cube?
2. **60-30-10 Balance:** Does one calm material clearly dominate (~60%), with a framing/roof contrast (~30%) and small crisp focal accents (~10%)?
3. **Texture Cohesion (Zero Soup):** Are adjacent wall blocks harmonious in value and undertone, with wear clustered near base/corners?
4. **3-Plane Depth:** Are pillars stepped forward, windows/doors recessed, and horizontal trim bands breaking tall walls?
5. **Roof Weight & Overhang:** Does the roof overhang cleanly (`>= 1` block), contrast against walls, and have visual breaks (dormers, gables, chimney, finial)?
6. **Grounded Plinth:** Does the build sit firmly on a heavier foundation visually tied to the terrain/path?
7. **Lighting Atmosphere:** Are interiors and porches warmly/intentionally lit with layered fixtures instead of dark pockets or flat torch grids?
8. **Focal Point & Storytelling:** Does the eye immediately know where the main entrance/hero feature is?
9. **No Blank Walls & Flush Paths:** Does every wall break at least every 4–5 blocks (windows/pilasters/trim), and are exterior paths flush at `$groundY` with zero 1-block Y-pop bugs?
10. **Lived-In Interiors & Finished Ceilings:** Do furnished rooms have 5-layer depth (beams, shelving/wainscoting, rugs, multi-piece vignettes) and clean ceilings instead of hollow boxes or empty roof caverns?

**If any 2+ items feel weak**, refine those specific zones/passes, re-run `mcbuild check`, and re-inspect `<slug>_preview.png` before handing off!

---

## 7. Quick "Never Do This" List
- Never build walls out of `diamond_block`, `emerald_block`, `gold_block`, or raw `cobblestone` alone.
- Never place bright `white_concrete` flush next to `blackstone` across the entire build with zero transition/depth (use mid-tone trim!).
- Never use identical block color for walls **and** roof without a strong trim separator.
- Never scatter 5+ unrelated block types evenly across one wall ("rainbow gravel soup").
- Never place a `glass_pane` flush on the outermost block face without a frame/sill/lintel.
