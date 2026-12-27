---
name: mcbuild-large-standalone
description: All-in-one self-contained mega-scale Minecraft 1.21.4 modular architect skill (100-500+ blocks, up to 1024x384x1024) for VM/sandbox AI agents. Clones torzodmc/mcbuild-skill, applies the complete 1.21.4 aesthetics & palette guide (60-30-10, 3-plane depth, 10 verified palettes, 8-point beauty rubric), orchestrates Masterplan (.mcassembly.json) -> Module Deep Build (modules/*.mcbuild.json) -> Stitch & Seam QA, and outputs one clickable offline shader-lit view_<slug>.html via mcbuild check or tools/stitch_to_html.py.
---

# MCBuild Large — All-in-One Standalone Mega-Build Skill (`.mcassembly.json` `v1.0` + `.mcbuild.json` `v1.1`)

Upload this single file as a **Skill** (or paste it as a system prompt) into any AI running inside a **VM / sandbox** (or even a plain web chat). **Everything is embedded inside this one file** — repo cloning setup, 3-stage modular pipeline, complete `.mcassembly.json` `v1.0` + `.mcbuild.json` `v1.1` schemas, Python HTML stitching, and the full Minecraft **1.21.4** beauty & aesthetics guide.

> **Single-Building Projects (`<= 96–128` blocks):** Use **[prompts/mcbuild/SKILL.md](../mcbuild/SKILL.md)** instead.

---

## Step 0: Clone & Bootstrap MCBuild Inside Your VM / Sandbox

Run this once at the start of a project session (keep your castle/town files in a clean folder like `./my_citadel/`):

```bash
# 1. Clone repo (or update if already cloned)
if [ -d "mcbuild-skill/.git" ]; then
  git -C mcbuild-skill pull --ff-only
else
  git clone https://github.com/torzodmc/mcbuild-skill.git
fi
```
*(Windows PowerShell 5.1: NEVER use `&&`; chain native commands with `; if ($LASTEXITCODE -eq 0) { ... }`.)*

### Path A — Instant Full CLI, Seam QA, PNG Visual Inspection & Multi-Region Exports *(ZERO `npm install` needed if Node.js 18+ is available!)*
`mcbuild-skill/scripts/mcbuild.mjs`, `mcbuild-skill/public/mcmeta/blocks.json`, and `mcbuild-skill/tools/standalone-template.html` are **ALREADY pre-built inside the cloned repo** — run `node mcbuild-skill/scripts/mcbuild.mjs ...` immediately with zero install!
Now you have the full sparse `16×16×16` chunk compiler, seam/socket QA linter, `room-map` scanner, wireframe/overview/focus/interiors PNG renderer, `snap` eye-level perspective camera, multi-region `.litematic` / `.schem` exporter, `blocks` lookup, and offline HTML viewer generator (`mcbuild-skill/scripts/mcbuild.mjs`).

### Path B — Instant Python-Only Stitcher *(Zero Node.js / zero `npm install` needed!)*
Both `mcbuild-skill/tools/stitch_to_html.py` and `mcbuild-skill/tools/standalone-template.html` are already inside the cloned repo! Run:
```bash
python3 mcbuild-skill/tools/stitch_to_html.py "<project-dir>/<slug>.mcassembly.json"
```
It handles nested `modules/` or flat same-folder layouts automatically, bundles every module + optional `areaFiles`, and **validates & compiles the master assembly and every single module first** (schema, enums, `$var` expressions, `$palette` / `component` / `zone` / `module` references, and all Minecraft 1.21.4 block IDs & blockstate properties).
- **If ANY compilation error exists**, `stitch_to_html.py` **writes NO HTML file**, prints the exact file + JSON path errors to stderr, and exits with code `1` — fix every reported error in the JSON file(s) and re-run until it succeeds!
- **When validation passes**, it outputs one clickable offline **`view_<slug>.html`** (with WebGL shaders, Wing Switcher, Orbit/Fly/Walk, Y-Slice, and `.litematic`/`.schem`/`.nbt` export!).

### Path C — Without Cloning the Full Repo
- Download only `stitch_to_html.py`:
  `https://raw.githubusercontent.com/torzodmc/mcbuild-skill/main/tools/stitch_to_html.py`
  (auto-downloads & caches `https://raw.githubusercontent.com/torzodmc/mcbuild-skill/main/tools/standalone-template.html`).
- If outbound internet is blocked in your sandbox, tell the user plainly and either pass `--template standalone-template.html` after they upload it, OR hand back the master `.mcassembly.json` + all `modules/*.mcbuild.json` files with the 1-line command to run `python tools/stitch_to_html.py` locally.

---

## Step 1: The 3-Stage Context-Proof Mega-Build Pipeline

Do **NOT** cram a massive castle, palace, citadel, or city (`100–500+` blocks, up to `1024×384×1024`) into one gigantic monolithic JSON file. Always split cleanly into:
```text
<project-dir>/
├── <slug>.mcassembly.json       # Masterplan: global palette, sitePasses, modules + sockets, placements, connections
└── modules/
    ├── curtain_wall_bay.mcbuild.json
    ├── corner_tower.mcbuild.json
    ├── gatehouse.mcbuild.json
    └── royal_keep.mcbuild.json
```

### Stage 1: Masterplan & Socket Contract (`<slug>.mcassembly.json`)
1. Apply the **Full Aesthetics & Craft Guide (Section 4 below)** to lock one architectural style, undertone, **60-30-10 global `palettes`**, shared `vars`, total `meta.size` (up to `[1024, 384, 1024]`), world `sitePasses` (moats, bailey lawns, cobbled roads, bridges, plazas, trees/fountains), and every building's footprint `at` + `rotate` + `sockets` contract inside `<slug>.mcassembly.json`.
2. *(Path A)* Render & inspect wireframe massing BEFORE detailing modules:
   ```bash
   node mcbuild-skill/scripts/mcbuild.mjs render "<project-dir>/<slug>.mcassembly.json" --wireframe -o "<project-dir>/_wireframe.png"
   ```
   Open `_wireframe.png` to confirm courtyard geometry, symmetry, setbacks, bridges, socket lines, and proportions.

### Stage 2: Module Deep Build & Solo QA (`modules/*.mcbuild.json`)
Craft each unique module (`16–96` blocks, max `[256, 256, 256]`) as a **self-contained** `v1.2` blueprint (include matching local `vars` and `palettes` inside the module!).
- **Unlimited-Creativity Interior Tools (`v1.2`):** For furnished halls/keeps/houses, run `node mcbuild-skill/scripts/mcbuild.mjs room-map "<project-dir>/modules/<name>.mcbuild.json"` after building the shell to see real floor grids (`#`, `G`, `D`, `S`, `*`, `.`) and free wall spans, then author bespoke interiors using visual 3D ASCII **`layers`** components (`{ front, key, layers }`), **`place_in_zone`** (auto-rotate + wall/corner/ceiling snap with window & door avoidance), and **`room_trim`** (floor borders, wainscoting, pillars, ceiling beams & cornice).
- **1–4 distinct modules:** build sequentially one at a time. Run `node mcbuild-skill/scripts/mcbuild.mjs check "<project-dir>/modules/<name>.mcbuild.json" --no-launcher` (Path A), open BOTH `<name>_preview.png` and `<name>_interiors.png`, apply the **Beauty Self-Critique Rubric (Section 4.6)**, fix to `0 errors, 0 warnings, 0 sky leaks`, then move to the next module.
- **5+ distinct buildings (if your VM supports subagents):** delegate independent modules in parallel, giving each subagent only its target path, `meta.size`, shared `palettes`/`vars`, exact socket contract, and the `check --no-launcher` + beauty rubric requirement.
- Leave **`>= 1` block margin inside `meta.size`** for eaves/stoops, carve every connected `socket` passage all the way to `pos`, and light every enclosed hall/tower room (`darkClusters === 0`).

### Stage 3: Stitch, Seam QA, Close-Ups & Final Offline Viewer Delivery
1. **Path A (Full CLI):**
   ```bash
   node mcbuild-skill/scripts/mcbuild.mjs check "<project-dir>/<slug>.mcassembly.json"
   node mcbuild-skill/scripts/mcbuild.mjs render "<project-dir>/<slug>.mcassembly.json" --focus royal_keep -o "<project-dir>/_focus_keep.png"
   ```
   Inspect `<slug>_preview.png` (6-panel overview) + `_focus_*.png` crops (and optional `snap` eye-level views inside courtyards/halls). Fix any seam errors:
   - `PLACEMENT_OUT_OF_BOUNDS`: shift `at` inward or expand `meta.size`.
   - `PLACEMENT_OVERLAP`: adjust `at`, set `mask: "only_air"`, or mark `overlapAllowed: true`.
   - `SOCKET_NOT_FOUND` / `SOCKET_MISMATCH`: align `at`, `rotate`, `mirror`, or socket `pos` (`horizDist <= maxGap + 1.5`, `dy <= 1`).
   - `SEAM_BLOCKED`: carve doorway/wall-walk cleanly through both meeting outer skins.
   Optional exports:
   ```bash
   node mcbuild-skill/scripts/mcbuild.mjs export "<project-dir>/<slug>.mcassembly.json" -o "<project-dir>/<slug>.litematic"
   node mcbuild-skill/scripts/mcbuild.mjs materials "<project-dir>/<slug>.mcassembly.json"
   ```
2. **Path B (Python-Only Stitcher):**
   ```bash
   python3 mcbuild-skill/tools/stitch_to_html.py "<project-dir>/<slug>.mcassembly.json"
   ```
3. **Deliver** `<slug>.mcassembly.json`, `modules/*.mcbuild.json`, and the single clickable offline **`view_<slug>.html`** (works completely offline with **Shader Lighting Presets** `Golden Hour`, `Daylight`, `Sunset`, `Moonlight`, `Overcast`, `Studio Flat` — press **`L`** to cycle — **Wing Switcher & Walk Here**, **Orbit / Fly / First-Person Walk**, **Y-Slice**, **PNG Screenshot**, and **multi-region `.litematic` / `.schem` / `.nbt` Export**).

---

## Step 2: Complete Schemas (`.mcassembly.json` `v1.0` + Module `.mcbuild.json` `v1.1`)

### Stage 1 Schema: `<slug>.mcassembly.json` (`version: "1.0"`)
`size` up to `[1024, 384, 1024]`, default `mcDataVersion: 4189` (Minecraft **1.21.4**):

```json
{
  "version": "1.0",
  "meta": {
    "name": "Grand Citadel",
    "author": "MCBuild Architect",
    "description": "Fortified stone-brick keep, twin gatehouse, curtain walls, and corner bastions.",
    "style": "medieval_citadel",
    "mode": "aesthetic",
    "size": [320, 84, 320],
    "front": "south",
    "mcDataVersion": 4189
  },
  "vars": {
    "groundY": 8,
    "wallH": 12
  },
  "palettes": {
    "$wall": [
      { "block": "stone_bricks", "weight": 65 },
      { "block": "cracked_stone_bricks", "weight": 20 },
      { "block": "mossy_stone_bricks", "weight": 15 }
    ],
    "$trim": "polished_andesite",
    "$roof": "deepslate_tile_stairs"
  },
  "sitePasses": [
    {
      "id": "moat_and_courtyard",
      "description": "World-space terrain, lawns, cobbled roads, moat, and fountains compiled before modules",
      "ops": [
        { "op": "plane", "from": [0, 7, 0], "to": [319, 7, 319], "block": "grass_block" }
      ]
    }
  ],
  "modules": {
    "curtain_wall": {
      "file": "modules/curtain_wall_bay.mcbuild.json",
      "sockets": [
        { "id": "west", "pos": [0, 1, 4], "facing": "west", "width": 3, "height": 4, "kind": "wall_walk" },
        { "id": "east", "pos": [23, 1, 4], "facing": "east", "width": 3, "height": 4, "kind": "wall_walk" }
      ]
    }
  },
  "placements": [
    {
      "id": "wall_south_west",
      "module": "curtain_wall",
      "at": [64, "$groundY", 224],
      "rotate": 0,
      "mirror": "none",
      "regionGroup": "South_Curtain",
      "repeat": { "count": [2, 1, 1], "step": [24, 0, 0] },
      "overlapAllowed": false,
      "mask": "replace_all"
    }
  ],
  "connections": [
    { "from": "wall_south_west_0.east", "to": "wall_south_west_1.west", "maxGap": 1 }
  ]
}
```

#### Exact Assembly Rules
- **`sitePasses` uses `"id"`** (never `"name"`). Every Blueprint `v1.1` op works in world coords inside `sitePasses`.
- **`modules.<key>.sockets`:** `kind`: `"doorway" | "hallway" | "wall_walk" | "bridge"`, `width` `1..16`, `height` `2..16`, outward `facing`: `"north" | "south" | "east" | "west"`.
- **Rotation (`0`, `90`, `180`, `270` clockwise looking down):** `[sx, sy, sz]` becomes `[sz, sy, sx]` under `90`/`270`. Local `[lx, ly, lz]` maps to: `0 -> [lx, ly, lz]`, `90 -> [sz-1-lz, ly, lx]`, `180 -> [sx-1-lx, ly, sz-1-lz]`, `270 -> [lz, ly, sx-1-lx]`. `mirror` (`"x"`/`"z"`) applies **after** rotation.
- **`repeat` Naming:** `N > 1` instances (`x` innermost, then `z`, then `y`) produce `<id>_0`, `<id>_1`, ..., `<id>_{N-1}`. Single placements keep `<id>`.
- **Order:** `sitePasses` run first -> `placements` stamp (`"replace_all"` or `"only_air"`) -> cross-boundary auto-states stitch stairs, walls, fences, panes, and redstone wires seamlessly across seams.

### Stage 2 Schema: Module `modules/<name>.mcbuild.json` (`version: "1.1"`)
```json
{
  "version": "1.1",
  "meta": {
    "name": "Curtain Wall Bay",
    "author": "MCBuild Architect",
    "description": "24-block battlements wall bay with vaulted lower corridor.",
    "style": "medieval_citadel",
    "mode": "aesthetic",
    "size": [24, 18, 9],
    "front": "south",
    "mcDataVersion": 4189
  },
  "vars": { "walkY": 11 },
  "zones": {
    "lower_passage": {
      "kind": "hallway",
      "floorY": 1,
      "from": [0, 1, 2],
      "to": [23, 5, 6],
      "openings": [
        { "id": "west_socket", "pos": [0, 1, 4], "facing": "west", "width": 3, "height": 3, "kind": "door", "connectsTo": "exterior" },
        { "id": "east_socket", "pos": [23, 1, 4], "facing": "east", "width": 3, "height": 3, "kind": "door", "connectsTo": "exterior" }
      ]
    }
  },
  "palettes": {
    "$wall": [
      { "block": "stone_bricks", "weight": 65 },
      { "block": "cracked_stone_bricks", "weight": 20 },
      { "block": "mossy_stone_bricks", "weight": 15 }
    ],
    "$trim": "polished_andesite",
    "$roof": "deepslate_tile_stairs"
  },
  "components": {},
  "passes": [
    {
      "id": "1_structure",
      "description": "Wall core, lower vaulted corridor, parapet walk, and lighting",
      "ops": [
        { "op": "box", "from": [0, 0, 1], "to": [23, 10, 7], "block": "$wall" },
        { "op": "box", "from": [0, 1, 3], "to": [23, 4, 5], "block": "air" },
        { "op": "plane", "from": [0, "$walkY", 2], "to": [23, "$walkY", 6], "block": "$trim" },
        { "op": "set", "pos": [6, 4, 4], "block": "lantern[hanging=true]" },
        { "op": "set", "pos": [17, 4, 4], "block": "lantern[hanging=true]" }
      ]
    }
  ]
}
```

### Valid Blueprint `v1.1` Operations (`ops` — Used in Modules & `sitePasses`)
- **Expressions & Scope:** Safe math strings (`"$var + 1"`, `floor/ceil/round/abs/min/max`) in coords, `count`, `height`, `steps`, `planeCoord`. `zones.<name>.kind`: `"room" | "hallway" | "stairwell" | "farm_bay" | "exterior"`; `openings[].kind`: `"door" | "archway" | "stair_entry" | "stair_exit" | "window"`. `in_zone` (`clip: "interior" | "bounds" | "none"`, `protectShell: true`, `protectOpenings: true`) isolates room detailing and binds `$zw/$zh/$zd/$zcx/$zcz`. `mask`: `"only_air"`, `"only_solid"`, `"replace_all"`, `{ "only": [...] }`, `{ "except": [...] }`. `clearance`: reserves walkways/stairheads.
- **Primitives:** `set`, `points`, `box` (`solid | hollow | walls | frame`), `plane`, `line` (`radius`), `cylinder` (`axis`, `hollow`, `thickness`), `sphere`, `dome` (`hemisphere: top|full|bottom`), `cone`/`pyramid` (`curve`), `bezier_tube` (`points`, `radiusStart`, `radiusEnd`).
- **Architecture & Interiors:** `compound_roof` (`sections`, `stairsBlock`, `slabBlock`, `gableWallBlock`, `backingBlock`, `soffitTrimBlock`), `gable_roof`, `hip_roof` (`pitch`, `overhang`, `openGables`, `watertight`), `arch` (`round | pointed_gothic | segmental`, `trimStairs`, `carveInterior`), `stairs_run` (`direction`, `steps`, `width`, `headroomClear`, `landingStart`, `landingEnd`, `railingBlock`, `protectClearance`), `spiral_stairs` (`center`, `height`, `radius`, `clockwise`, `stepsPerTurn`, `floors`, `railingBlock`, `pillarBlock`, `stairsBlock`, `slabBlock`), `door`, `bed`, `double_chest`, `sign`, `container`.
- **Redstone & Composition:** `redstone_component` (`kind`: `repeater | comparator | observer | piston | sticky_piston | dispenser | dropper | hopper | crafter | copper_bulb`), `"redstone_wire"`/`"redstone_torch"`/`"redstone_block"`/`"lever"`/`"target"` via `set`/`line`/`box`, `hopper_chain`, `water_stream`, `place` (`rotate`, `mirror`), `repeat`, `polar_repeat`, `mirror`, `replace` (`target`, `with`, `chance`), `scatter` (`onTopOf`, `block`, `density`).

---

## Step 3: Mega-Build & Spatial QA Checklist
1. **Flush Socket Seams:** Carve every connected socket (`doorway`, `hallway`, `wall_walk`, `bridge`) all the way to its module boundary face so adjacent modules connect within `maxGap`.
2. **Module Margins & Self-Containment:** Keep exterior door stoops and roof eaves `>= 1` block inside each module's `meta.size`, include local `vars`/`palettes`, and keep every `[x, y, z]` strictly in bounds.
3. **Partitioned Interiors (`zones` + `in_zone`):** Use non-overlapping `zones` + `in_zone` (`clip: "interior"`, `protectShell: true`, `protectOpenings: true`) in keeps/palaces. Detail density stays creative (zero forced furnishing quotas).
4. **Staircases, Plinths, Windows & Lighting:** Clear `1×2` approach at BOTH bottom and top of every staircase, hollow plinths below floors, air inside `glass_pane` windows, `backingBlock` under gables, and light every interior hall/tower (`darkClusters === 0`).
5. **Redstone Safety:** Keep `redstone_wire` runs `<= 15` blocks between repeaters, keep fluids away from fragile redstone components, and place comparators beside 2-hopper clocks.

---

## Step 4: Full Minecraft `1.21.4` Aesthetics & Architectural Craft Guide

*Grounded in pro builder craft (Grian's silhouette/proportion/depth, BdoubleO100's value-matched layering & texturing, and Keralis's lived-in detailing & three-layer lighting). Keep one cohesive visual language across the entire complex so every wing feels like one real kingdom or campus!*

### 4.1 The 8 Ugly-Build Anti-Patterns & Instant Fixes

| # | Why a Build Looks "Ugly" | Instant Fix |
|---|---|---|
| 1 | **Soup Texturing** (mixing diorite, granite, oak, and cobble randomly) | Use **Parent + Child** texturing: 60–75% one dominant Parent block + 25–40% subtle Children of the **same brightness and hue family**. |
| 2 | **Shoebox Syndrome** (one flat rectangle, 90° box, single roofline) | Build **composite silhouettes**: L/T/U/stepped footprints, projecting bays or towers, and staggered ridge heights. |
| 3 | **Flat Cardboard Walls** (pillars, walls, glass, doors all on one plane) | Enforce **3-Plane Depth**: Frame/pillars **+1 outward**, wall infill at **0**, glass panes & doors **-1 recessed** inward. |
| 4 | **Undertone Clashes** (cool blue-gray stone touching harsh bright white or warm orange without intent) | Lock **one undertone temperature** per material family and buffer transitions with a trim/depth break or darker plinth. |
| 5 | **Flush / Paper-Thin Roofs** (roof stops right at the wall edge) | Always set `overhang >= 1`, contrast roof color against walls, add `backingBlock` + `soffitTrimBlock`, and break long ridges with dormers, gables, or chimneys. |
| 6 | **Floating / Unanchored Bases** (wood or plaster touching grass directly) | Ground every building with a **heavier, darker stone plinth** (1–2+ blocks tall) plus clustered weathering near ground contact. |
| 7 | **Torch-Grid Spam** (flat torches every 3 blocks on walls) | Use **Three-Layer Lighting**: hidden ambient glow + hanging `lantern` on `chain` / desk `candle`s + warm fireplace/accent contrast. |
| 8 | **Void Placement & Popping Paths** (isolated structures, or roads accidentally stacked 1 block too high at `$groundY + 1`) | Lock `$groundY` in global `vars`: **roads & paths ALWAYS replace blocks AT `y = $groundY`** (flush with courtyard grass!), never popped on top. Step up ONLY at intentional stairs/bridges. |
| 9 | **Blank Gradient Walls** (nice gradient, zero windows or wall architecture) | **Max 4–5 Block Unbroken Span Rule:** Gradient is the canvas, NOT the decoration — break every 4–5 wall blocks with recessed framed windows, pilasters/buttresses, storey moldings, arched niches, lanterns, or ivy! |
| 10 | **Empty Box Interiors (1 Bed + 2 Chests)** | Build **5-Layer Lived-In Rooms** (ceiling beams, wall wainscoting/shelves, floor inlays/rugs, 2–3 curated furniture vignettes, clear 2-wide walkway) whenever furnishing keeps/houses/halls! |
| 11 | **Awkward Empty Hollow Roof Caverns** | On tall/multi-story buildings, **cap the top floor with a finished flat/beamed ceiling** leaving the decorative roof cavity cleanly sealed — OR in vaulted great halls, add exposed timber trusses + chandeliers every 3–4 blocks! |

### 4.2 Core Design System: 60-30-10, Parent/Child Texturing & Gradients
- **60% Dominant Body:** Walls and primary massing across the complex.
- **30% Structural Frame & Roof:** Corner towers, pilasters, floor bands, foundation plinths, and roof slopes.
- **10% Focal Accent & Light:** Banners, oxidized copper highlights, resin bricks, shutters, greenery, and warm/cool light sources. *Restraint makes the 10% sing.*
- **Parent + Child Texturing:** 1 Parent (60–75%) + 1–2 value- and hue-matched Children (25–40%). Cluster moss/grime/cracks near damp ground, moats, corners, and under eaves — never polka dots!
- **Value-Matched Gradient Ladders (Dark Base -> Light Upper; feather organically, never straight stripes):**
  - *Cool Stone:* `cobbled_deepslate` -> `tuff` -> `cobblestone` -> `andesite` -> `stone_bricks` -> `polished_andesite`
  - *Dark Gothic:* `blackstone` -> `polished_basalt` -> `cobbled_deepslate` -> `cracked_deepslate_bricks` -> `deepslate_bricks` -> `tuff_bricks`
  - *Warm Earth:* `packed_mud` -> `mud_bricks` -> `terracotta` -> `bricks`
  - *Pale / White:* `tuff` -> `light_gray_concrete_powder` -> `diorite` -> `calcite` -> `smooth_quartz` -> `white_concrete`
  - *Copper Aging:* `cut_copper_stairs` -> `exposed_cut_copper_stairs` -> `weathered_cut_copper_stairs` -> `waxed_oxidized_cut_copper_stairs` -> `dark_prismarine`
  - *Pale Amber (1.21.4):* `tuff_bricks` -> `pale_moss_block` -> `pale_oak_planks` -> `calcite` (+ tight 10% `resin_bricks` / `chiseled_resin_bricks`)

### 4.3 The 7-Step Aesthetic Decision Loop
1. **Concept & Focal Point:** Name style, mood, and the **hero landmark** (central royal keep, cathedral spire, twin gatehouse, grand pagoda).
2. **Global 60-30-10 Lock:** Put one verified master palette inside `<slug>.mcassembly.json` and mirror inside each module.
3. **Skyline & Hierarchy:** Vary wing heights so corner towers, curtain walls, gatehouse, and keep form a stepped pyramid/silhouette against the sky.
4. **3-Plane Depth:** Pull pillars/buttresses `+1` forward (`box` `mode: "frame"`), run horizontal cornice/floor bands, recess `glass_pane` windows & `door`s `-1` inward with sills/lintels/shutters.
5. **Roofing & Overhangs:** `compound_roof` with `overhang: 1..2`, contrasting `soffitTrimBlock`, solid `backingBlock`, broken by dormers, turrets, chimneys, or `lightning_rod` finials.
6. **Three-Layer Lighting:** Ambient hidden glow (`ochre_froglight`, `shroomlight`, `sea_lantern` under carpet, leaves, or `oxidized_copper_grate`) + task fixtures (`lantern[hanging=true]` on `chain`, `candle[lit=true,candles=2]`) + accent glow (`campfire` braziers, `soul_lantern` contrast).
7. **Site Grounding (`sitePasses`):** Moats, bridges, mixed courtyard paving (`coarse_dirt` + `rooted_dirt` + `cobblestone` + `andesite`), fountains, lamp posts, and clustered `azalea_leaves` / `flowering_azalea_leaves` greenery.

### 4.4 Ten Verified 1.21.4 Master Style Palettes

*Every block ID below is verified in MC 1.21.4 (`mcmeta/blocks.json`).*

1. **Warm Medieval / Storybook Citadel:**
```json
{
  "$plaster": [{ "block": "calcite", "weight": 72 }, { "block": "white_terracotta", "weight": 28 }],
  "$stone": [{ "block": "stone_bricks", "weight": 65 }, { "block": "cracked_stone_bricks", "weight": 20 }, { "block": "mossy_stone_bricks", "weight": 15 }],
  "$frame": "stripped_spruce_log",
  "$roof": "deepslate_tile_stairs",
  "$roof_trim": "spruce_stairs"
}
```
   *Accent:* `spruce_trapdoor` shutters, `lantern`, `azalea_leaves`. *Avoid:* raw `cobblestone` upper walls.

2. **Dark Gothic / Cathedral & Fortress:**
```json
{
  "$wall": [{ "block": "deepslate_bricks", "weight": 60 }, { "block": "cracked_deepslate_bricks", "weight": 25 }, { "block": "cobbled_deepslate", "weight": 15 }],
  "$pillar": "polished_basalt",
  "$trim": "tuff_bricks",
  "$roof": "deepslate_tile_stairs",
  "$accent": "red_nether_bricks"
}
```
   *Accent:* pointed gothic `arch`, `iron_bars`, `blackstone` spires, `soul_lantern`. *Avoid:* bright white `diorite` patches.

3. **Tricky Depths / Dwarven & Steampunk (1.21):**
```json
{
  "$wall": [{ "block": "tuff_bricks", "weight": 65 }, { "block": "polished_tuff", "weight": 20 }, { "block": "tuff", "weight": 15 }],
  "$base": "cobbled_deepslate",
  "$roof": [{ "block": "exposed_cut_copper_stairs", "weight": 55 }, { "block": "weathered_cut_copper_stairs", "weight": 45 }],
  "$grate": "oxidized_copper_grate",
  "$accent": "mud_bricks"
}
```
   *Accent:* backlit `oxidized_copper_grate` over `ochre_froglight`, `copper_bulb[lit=true]`, `chain`.

4. **Pale Amber Sanctuary (1.21.4 Showcase):**
```json
{
  "$wall": [{ "block": "pale_oak_planks", "weight": 68 }, { "block": "calcite", "weight": 32 }],
  "$frame": "stripped_pale_oak_log",
  "$roof": "tuff_brick_stairs",
  "$accent": [{ "block": "resin_bricks", "weight": 75 }, { "block": "chiseled_resin_bricks", "weight": 25 }],
  "$moss": "pale_moss_block"
}
```
   *Accent:* `pale_hanging_moss`, `closed_eyeblossom` / `open_eyeblossom`, burnt-amber resin arches.

5. **Japanese Pagoda / Cherry Complex:**
```json
{
  "$wall": [{ "block": "calcite", "weight": 65 }, { "block": "white_concrete", "weight": 35 }],
  "$frame": "stripped_dark_oak_log",
  "$roof": "deepslate_tile_stairs",
  "$accent": "mangrove_planks",
  "$foliage": "cherry_leaves"
}
```
   *Accent:* tiered curved eaves, `bamboo_trapdoor`, `red_nether_bricks` vermilion trim, `lantern`.

6. **Arcane / Elven Fantasy Spire:**
```json
{
  "$wall": [{ "block": "calcite", "weight": 65 }, { "block": "smooth_quartz", "weight": 35 }],
  "$trim": "prismarine_bricks",
  "$roof": [{ "block": "waxed_oxidized_cut_copper_stairs", "weight": 60 }, { "block": "dark_prismarine", "weight": 40 }],
  "$glow": "pearlescent_froglight",
  "$accent": "amethyst_block"
}
```
   *Accent:* curved `cone` spires (`curve: 0.65`), corbeled observatories, `flowering_azalea_leaves`.

7. **Modern Minimalist Campus / Villa:**
```json
{
  "$wall": [{ "block": "white_concrete", "weight": 70 }, { "block": "smooth_quartz", "weight": 30 }],
  "$frame": "gray_concrete",
  "$soffit": "spruce_planks",
  "$light": "sea_lantern"
}
```
   *Accent:* cantilevered boxes, full-height `glass_pane` curtain walls, manicured `azalea_leaves`.

8. **Nordic / Viking Stronghold:**
```json
{
  "$wall": [{ "block": "packed_mud", "weight": 65 }, { "block": "spruce_planks", "weight": 35 }],
  "$base": [{ "block": "cobblestone", "weight": 55 }, { "block": "tuff", "weight": 45 }],
  "$frame": "stripped_spruce_log",
  "$roof": "dark_oak_stairs"
}
```
   *Accent:* steep sweeping A-frames, `chain`, `iron_bars`, `campfire` braziers, crossed gable beams.

9. **Desert Oasis Sandstone Palace:**
```json
{
  "$wall": [{ "block": "smooth_sandstone", "weight": 68 }, { "block": "cut_sandstone", "weight": 32 }],
  "$trim": "mud_bricks",
  "$roof": "sandstone_stairs",
  "$accent": "dark_prismarine",
  "$warm_accent": "terracotta"
}
```
   *Accent:* crenellated roofs, shaded `arch` colonnades, oasis `azalea_leaves`.

10. **Rustic Woodland Estate / Village:**
```json
{
  "$wall": [{ "block": "mud_bricks", "weight": 60 }, { "block": "packed_mud", "weight": 40 }],
  "$base": [{ "block": "mossy_cobblestone", "weight": 55 }, { "block": "mossy_stone_bricks", "weight": 45 }],
  "$frame": "stripped_spruce_log",
  "$roof": "dark_oak_stairs",
  "$chimney": "bricks"
}
```
   *Accent:* deep porches, `barrel`, `flower_pot`, `azalea_leaves`, `lantern`.

### 4.5 DSL `v1.1` Beauty Recipes
- **3-Plane Timber Frame Wall:** Inner `box` `mode: "walls"` at `[x+1..x2-1]`, outer corner `box` `mode: "frame"` using `$frame` logs at `[x..x2]`.
- **Recessed Window + Shutters:** Carve opening, `glass_pane` on inner plane, upside-down stair lintel above, stair/slab sill below, open trapdoors on sides.
- **Multi-Wing Roof:** `compound_roof` with `overhang: 1..2`, contrasting `soffitTrimBlock`, solid `backingBlock`, matching `gableWallBlock`.
- **Weathered Ground Contact:** Bottom-row `replace` (`chance: 0.25–0.35`) swapping `stone_bricks` -> `mossy_stone_bricks` / `cracked_stone_bricks`.
- **Hanging Lantern:** `chain` hanging from soffit/beam, `lantern[hanging=true]` directly beneath.
- **Smoking Chimney / Brazier:** Tapered `bricks`/`tuff_bricks` stack topped with `campfire` wrapped in open `spruce_trapdoor` or `brick_stairs` collar.
- **Organic Courtyards & Paths:** `scatter` (`density: 0.35–0.55`) mixing `coarse_dirt` / `rooted_dirt` / `cobblestone`, asymmetric `azalea_leaves` + `flowering_azalea_leaves` corner clusters.
- **Interior Ceilings & Floors:** Exposed `$frame`/stair beams, bordered inlays/carpets, purposeful `bookshelf`/`chiseled_bookshelf`/`lectern`/`barrel`/`flower_pot` clusters.

### 4.5b Deep Interior Craft, Wall Breaks, Flush Paths & Finished Roofs
- **Strict Global Ground-Datum & Flush Paths (Zero Popping Y-Levels!):** Lock global `$groundY` in `<slug>.mcassembly.json` `vars` (and mirror explicit `groundY`, `plinthTopY`, `floor1Y`, `floor2Y`, `roofBaseY` inside every building module). Courtyard roads, plazas, and paths (`dirt_path`, `coarse_dirt`, `rooted_dirt`, `cobblestone`, `andesite`) **MUST REPLACE terrain blocks AT `y = $groundY`** (flush with surrounding grass — NEVER stacked on top at `$groundY + 1`!). Step up ONLY at intentional porch stairs/bridges!
- **No-Blank-Gradient-Wall Rule (Max 4–5 Blocks Unbroken!):** Gradient texturing is ONLY the canvas! Break every 4–5 blocks of exterior wall across every building & curtain bay with framed recessed windows (sill + lintel + shutters + flower box), horizontal storey-divider moldings, protruding `+1` pilasters/buttresses, arched alcoves/arrow slits, banners, lantern sconces, balconies, or climbing foliage.
- **5-Layer Lived-In Interiors (Never Just 1 Bed & 2 Chests in a Box):** Whenever furnishing interior rooms/halls (zero forced linter quotas for intentional empty shells): (1) reserve a clear 2-wide traffic walkway first; (2) add exposed ceiling beams every 3–4 blocks + hanging `chain` & `lantern` chandeliers; (3) layer two-tone wainscoting + recessed `bookshelf`/`chiseled_bookshelf`/backward `barrel` cabinetry + stair shelves with `flower_pot` & lit `candle`s; (4) frame floors with border inlays & `*_carpet` zone rugs; (5) build 2–3 distinct furniture vignettes per room (hearth `campfire` + stair sofa + coffee table; kitchen/tavern `barrel` counters + `cauldron` sink + `lever` faucet + `smoker` stove; royal quarters canopy `bed` + nightstands + wardrobe + `stairs`/`sign`/`lectern` desk; study/throne dais + banners + corner `fence`/`azalea_leaves` plants) and subdivide wide halls (`> 10` blocks) with interior `arch` frames/columns!
- **Finished Ceilings & Clean Roof Volumes on Tall Buildings:** Cap top habitable floors of tall towers/keeps/buildings with a clean flat/beamed ceiling so decorative steep roofs/spires stay cleanly sealed off (no awkward empty hollow attic voids!). In grand vaulted halls/cathedrals, frame exposed timber roof trusses/beams + chandeliers every 3–4 blocks. Only run stairs into an attic if it is genuinely furnished as a cozy loft/library/observatory.

### 4.6 Eight-Point Visual Beauty Self-Critique Rubric
When inspecting module PNGs, `_wireframe.png`, `<slug>_preview.png`, and `_focus_*.png` crops, honestly check:
1. **Silhouette:** Dynamic skyline with stepped wing/tower heights — not uniform boxes?
2. **60-30-10 Balance:** Calm dominant body (~60%), contrasting frame/roof (~30%), restrained accents (~10%)?
3. **Texture Cohesion:** Value/undertone harmony, wear clustered near ground/corners/moats (zero polka-dot soup)?
4. **3-Plane Depth:** Pillars/buttresses forward, windows/doors recessed, horizontal trim bands breaking tall walls?
5. **Roof Weight & Overhang:** `overhang >= 1`, strong wall/roof contrast, dormers/chimneys/spires breaking long ridges?
6. **Grounded Plinth:** Heavy anchored bases tied cleanly to courtyard paving & terrain?
7. **Lighting Atmosphere:** Layered warm/cool fixtures inside halls, gatehouses, towers, and bridges?
8. **Focal Point:** Clear hero landmark (keep/gatehouse/spire) drawing the eye first?
9. **No Blank Walls & Flush Paths:** Architectural break every 4–5 wall blocks, and `sitePasses`/courtyard paths strictly flush at `$groundY` (zero 1-block Y-pop bugs)?
10. **Lived-In Interiors & Finished Ceilings:** 5-layer furnished rooms (beams, shelving, rugs, vignettes) and cleanly capped or timber-trussed roofs (zero hollow roof voids)?
**If any 2+ items feel weak**, refine those specific modules/passes, re-run `check` / `render --focus`, and re-inspect before delivering!

### 4.7 Quick "Never Do This" List
- Never build walls out of `diamond_block`, `emerald_block`, `gold_block`, or raw `cobblestone` alone.
- Never place bright `white_concrete` flush next to `blackstone` with zero mid-tone trim transition.
- Never use identical block colors for walls **and** roof without a strong trim separator.
- Never scatter 5+ unrelated block types evenly across one wall ("rainbow gravel soup").
- Never place a `glass_pane` flush on the outermost block face without a frame/sill/lintel.
