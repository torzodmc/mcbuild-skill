---
name: mcbuild-single-standalone
description: All-in-one self-contained Minecraft 1.21.4 single-building architect skill for VM/sandbox AI agents. Clones torzodmc/mcbuild-skill, applies the complete 1.21.4 aesthetics & palette guide (60-30-10, 3-plane depth, 10 verified palettes, 8-point beauty rubric), builds valid .mcbuild.json v1.1 blueprints with clean room/stair partitioning, verifies via mcbuild check + PNG visual inspection (or Python stitch_to_html.py), and outputs a clickable offline shader-lit view_<slug>.html viewer plus optional .litematic/.schem/.nbt exports.
---

# MCBuild Single-Building Architect — All-in-One Standalone Skill (`v2` / DSL `v1.1`)

Upload this single file as a **Skill** (or paste it as a system prompt) into any AI running inside a **VM / sandbox** (or even a plain web chat). **Everything is embedded inside this one file** — repo cloning setup, full build & visual QA workflow, complete `.mcbuild.json` v1.1 DSL schema, and the full Minecraft **1.21.4** beauty & aesthetics guide.

> **Mega-Scale Multi-Building Complexes (`100–500+` blocks, up to `1024×384×1024`):** Use **[prompts/mcbuild-large/SKILL.md](../mcbuild-large/SKILL.md)** (`.mcassembly.json` + modular `modules/*.mcbuild.json`).

---

## Step 0: Clone & Bootstrap MCBuild Inside Your VM / Sandbox

Run this once at the start of a build session (keep all generated user build files in your working project folder, outside or in a clean subfolder like `./build/`):

```bash
# 1. Clone repo (or update if already cloned)
if [ -d "mcbuild-skill/.git" ]; then
  git -C mcbuild-skill pull --ff-only
else
  git clone https://github.com/torzodmc/mcbuild-skill.git
fi
```
*(Windows PowerShell 5.1: NEVER use `&&`; chain native commands with `; if ($LASTEXITCODE -eq 0) { ... }`.)*

Choose your runtime path based on what your VM has installed:

### Path A — Instant Full CLI, QA Linter, Room-Map, PNG Inspection & Exports *(ZERO `npm install` needed if Node.js 18+ is available!)*
`mcbuild-skill/scripts/mcbuild.mjs`, `mcbuild-skill/public/mcmeta/blocks.json`, and `mcbuild-skill/tools/standalone-template.html` are **ALREADY pre-built inside the cloned repo** — run commands IMMEDIATELY with zero install:
```bash
node mcbuild-skill/scripts/mcbuild.mjs room-map "<slug>.mcbuild.json"
node mcbuild-skill/scripts/mcbuild.mjs check "<slug>.mcbuild.json"
```
**MANDATORY whenever `node` exists in your VM/sandbox:** ALWAYS use `node mcbuild-skill/scripts/mcbuild.mjs room-map` (after the shell) and `node mcbuild-skill/scripts/mcbuild.mjs check` until **`0 errors`** (zero unreachable rooms, zero blocked stairs, zero door gaps, zero floating furniture!) before delivering `view_<slug>.html`!

### Path B — Instant Python-Only Mode *(Zero Node.js / zero `npm install` needed!)*
`mcbuild-skill/tools/stitch_to_html.py` + `mcbuild-skill/tools/standalone-template.html` are already inside the cloned repo! Run:
```bash
python3 mcbuild-skill/tools/stitch_to_html.py "<slug>.mcbuild.json"
```
This **validates & compiles the full blueprint first** (schema, enums, `$var` expressions, `$palette` / `component` / `zone` references, optional `areaFiles`, and every Minecraft 1.21.4 block ID & blockstate property).
- **If ANY compilation error exists**, `stitch_to_html.py` **writes NO HTML file**, prints the exact errors to stderr, and exits with code `1` — read every error, fix the JSON, and re-run until it succeeds!
- **When validation passes**, it outputs the self-contained clickable offline **`view_<slug>.html`** (with WebGL shaders, Live 20 TPS Sim, Orbit/Fly/Walk, Rooms switcher, and `.litematic`/`.schem`/`.nbt` export!).

### Path C — Offline / No-Shell Fallback
If your environment has no git/internet/shell, output **one** valid `.mcbuild.json` (`v1.1`) JSON file directly and give the user the 1-line command to generate the viewer locally:
`python tools/stitch_to_html.py <slug>.mcbuild.json` (from `https://github.com/torzodmc/mcbuild-skill`).

---

## Step 1: Mandatory Build & Visual QA Workflow

1. **Plan Architecture, Aesthetics & Interior Partitioning:**
   - Choose `meta.mode`: `"aesthetic"`, `"technical"`, or `"hybrid"`. Keep `meta.size` (`[W, H, D]`) leaving `>= 1–2` block margin around eaves/plinths.
   - Apply the **Full Aesthetics & Craft Guide (Section 4 below)** BEFORE picking blocks: choose style, undertone, **60-30-10 palette**, **composite silhouette** (L/T/stepped wings), **3-plane depth**, overhanging roof + trim, grounded plinth, and **three-layer lighting**.
   - In **Path A**, verify unfamiliar 1.21.4 block IDs via: `node mcbuild-skill/scripts/mcbuild.mjs blocks <query>`.
   - Parameterize dimensions in top-level **`vars`** and partition multi-room/multi-story builds into non-overlapping **`zones`** (`"room"`, `"hallway"`, `"stairwell"`, `"farm_bay"`, `"exterior"`) with `"floorY"`, optional `"parent"`, `"allowOverlap": false`, and `"openings"`.
   - Complex rooms may optionally live in separate `areas/<room>.mcarea.json` files referenced via top-level `"areaFiles": { "<zoneName>": "areas/<room>.mcarea.json" }`.
   - Use **`in_zone`** (`"clip": "interior"`, `"protectShell": true`, `"protectOpenings": true`) when furnishing inside a room so edits never bleed into neighbors or punch through walls/doors/floors.
   - **Creative Freedom:** Interior furnishing/detail minimums are **never forced** by the linter — match decoration density to the user's request.

2. **Two-Phase Shell + Custom Interior Authoring (`version: "1.2"`):**
   - Build shell, floors, stairs, doors & windows first (`1_foundation_and_plinth`, `2_shell_floors_stairs_and_roof`, `3_doors_windows_and_lighting`) with clean `zones`.
   - In **Path A**, run `node mcbuild-skill/scripts/mcbuild.mjs room-map <slug>.mcbuild.json` to see each room's exact 2D ASCII floor map (`#`, `G`, `D`, `S`, `*`, `.`) and free wall spans before decorating!
   - Craft bespoke theme-matched interiors using **`layers`** (visual 3D ASCII layer components `{ front, key, layers }`), **`place_in_zone`** (auto-rotate + wall/corner/ceiling snap with window & door avoidance), and **`room_trim`** (floor borders, wainscoting, pillars, ceiling beams & cornice skipping openings/windows/stairs).

3. **Compile, Lint, Render PNGs & Generate Offline Viewer:**
   - **Path A:**
     ```bash
     node mcbuild-skill/scripts/mcbuild.mjs check <slug>.mcbuild.json
     ```
     Outputs build/zone stats, **Interior Room Telemetry** (`floor%`, `wallDetail`, `ceilDetail`, `coveredWin`), exact issue coordinates, `<slug>_preview.png` (6-panel exterior/cutaway sheet), automatic **`<slug>_interiors.png`** (up to 6 eye-level 3D interior room/stair views for aesthetic/hybrid builds with zones; skip with `--no-interiors`), AND generates standalone offline **`view_<slug>.html`** when `errors === 0` (zero `.bat` files!).
   - **Path B:**
     ```bash
     python3 mcbuild-skill/tools/stitch_to_html.py <slug>.mcbuild.json
     ```

4. **Visual Inspection & Beauty Self-Critique (Path A — if you can view images):**
   - **Open BOTH `<slug>_preview.png` AND `<slug>_interiors.png`** with your image viewer tool before declaring success!
   - Inspect rooflines/valleys, hollow plinths, stair bottom/top endpoints, room connectivity, lighting, AND grade all **8 items of the Visual Beauty Self-Critique Rubric (Section 4.6 below)**.
   - **Opt-In Interior Multi-PNG & 3D Eye-Level Perspective Cameras** *(only run when inspecting inside specific rooms/stairs — keep default `check` single-PNG otherwise!)*:
     - Per-story floorplans & separate exterior PNGs:
       `node mcbuild-skill/scripts/mcbuild.mjs check <slug>.mcbuild.json --split [--out-dir <dir>]`
     - Eye-level 3D raycasted interior perspective camera (`mcbuild snap`):
       `node mcbuild-skill/scripts/mcbuild.mjs snap <slug>.mcbuild.json --all-rooms --corners --all-stairs --all-floors --out-dir <dir>`
       or custom view: `node mcbuild-skill/scripts/mcbuild.mjs snap <slug>.mcbuild.json --zone kitchen --shot "pos=9,3.6,12 dir=north pitch=-8 fov=88 out=kitchen.png"`

5. **Iterate Until Clean (`0 errors`, `skyLeaks=0`, strong silhouette & palette) & Deliver:**
   - Optional schematic exports (Path A):
     `node mcbuild-skill/scripts/mcbuild.mjs export <slug>.mcbuild.json -o <slug>.litematic` (or `.schem` / `.nbt`)
     `node mcbuild-skill/scripts/mcbuild.mjs materials <slug>.mcbuild.json`
   - Deliver **`<slug>.mcbuild.json`** and **`view_<slug>.html`** (plus any requested schematic exports), telling the user they can double-click `view_<slug>.html` offline in any browser with **Shader Lighting Presets** (`Golden Hour`, `Daylight`, `Sunset`, `Moonlight`, `Overcast`, `Studio Flat` — press **`L`** to cycle), **Orbit / Fly / First-Person Walk**, **Rooms & Walk Inside**, **Y-Layer Slicer**, **PNG Screenshot**, and **1-click Export Schematic**! (Or run `python mcbuild-skill/tools/launch_studio.py <slug>.mcbuild.json` locally for Live Hot-Reload.)

---

## Step 2: Complete `.mcbuild.json` (`version: "1.1"`) Schema Reference

Default `mcDataVersion`: `4189` (Minecraft **1.21.4**). Keep `"version": "1.1"`.

```json
{
  "version": "1.1",
  "meta": {
    "name": "Descriptive Build Name",
    "author": "MCBuild Architect",
    "description": "Concise architectural or technical summary.",
    "style": "medieval_gothic | modern | rustic | japanese | arcane | technical",
    "mode": "aesthetic | technical | hybrid",
    "size": [widthX, heightY, depthZ],
    "front": "north | south | east | west",
    "mcDataVersion": 4189
  },
  "vars": {
    "floorY": 1,
    "wingW": 11,
    "wallH": 5
  },
  "zones": {
    "entry_foyer": {
      "kind": "hallway",
      "floorY": 1,
      "from": [3, 1, 10],
      "to": [7, 5, 14],
      "openings": [{ "id": "foyer_to_hall", "pos": [5, 1, 10], "facing": "north", "kind": "door", "connectsTo": "main_hall" }]
    },
    "main_hall": {
      "kind": "room",
      "floorY": 1,
      "from": [3, 1, 3],
      "to": ["3 + $wingW", "$floorY + $wallH", 9],
      "openings": [{ "id": "hall_to_foyer", "pos": [5, 1, 10], "facing": "south", "kind": "door", "connectsTo": "entry_foyer" }]
    }
  },
  "palettes": {
    "$wall": [
      { "block": "stone_bricks", "weight": 65 },
      { "block": "cracked_stone_bricks", "weight": 20 },
      { "block": "mossy_stone_bricks", "weight": 15 }
    ],
    "$roof": "deepslate_tile_stairs"
  },
  "components": {},
  "passes": [
    { "id": "1_foundation_and_shell", "description": "Shell, floor decks, staircases, and partition walls", "ops": [] },
    { "id": "2_interiors_by_zone", "description": "Area-by-area room detailing using in_zone", "ops": [] }
  ]
}
```

### Valid Operations (`ops`)

#### Expressions, Zones & Protection
- **Parametric Formulas (`vars`):** Safe math formula strings (`"$var + 1"`, `"floor($wingW / 2)"`, `"ceil(...)"`, `"round(...)"`, `"abs(...)"`, `"min(...)"`, `"max(...)"`) in `[x, y, z]`, `count`, `height`, `steps`, or `planeCoord`. Zero `eval`.
- **Zones & Openings:** `zones.<name>.kind` must be `"room" | "hallway" | "stairwell" | "farm_bay" | "exterior"`; `openings[].kind` must be `"door" | "archway" | "stair_entry" | "stair_exit" | "window"` (with `id`, `pos`, `facing`, optional `width`, `height`, `connectsTo`).
- **`in_zone`:** `{ "op": "in_zone", "zone": "main_hall", "clip": "interior" | "bounds" | "none", "protectShell": true, "protectOpenings": true, "ops": [...] }` shifts child coords relative to `zone.from`, auto-binds `$zw`, `$zh`, `$zd`, `$zcx`, `$zcz`, keeps room writes inside the zone, and protects perimeter walls and doorways!
- **Masks (`mask`):** `"mask": "only_air"`, `"mask": "only_solid"`, `"mask": "replace_all"`, `{ "only": [...] }`, or `{ "except": ["$roof", "stripped_spruce_log", "spruce_door"] }`.
- **`clearance`:** `{ "op": "clearance", "from": [...], "to": [...], "label": "stair_entry", "enforce": "block" | "warn", "carve": true }`.

#### Geometry Primitives
- **`set`**: `{ "op": "set", "pos": [x, y, z], "block": "<block_spec>" }`
- **`points`**: `{ "op": "points", "entries": [[x, y, z, "<block_spec>"], ...] }`
- **`box`**: `{ "op": "box", "from": [...], "to": [...], "block": "...", "mode": "solid" | "hollow" | "walls" | "frame", "wallThickness": 1 }` (`frame` auto-orients log `axis=y/x/z`)
- **`plane`**: `{ "op": "plane", "from": [...], "to": [...], "block": "..." }`
- **`line`**: `{ "op": "line", "from": [...], "to": [...], "block": "...", "radius": 0 }`
- **`cylinder`**: `{ "op": "cylinder", "center": [...], "radius": 5, "height": 10, "axis": "y" | "x" | "z", "hollow": true, "thickness": 1.3, "block": "..." }`
- **`sphere`**: `{ "op": "sphere", "center": [...], "radius": 5, "hollow": true, "thickness": 1.2, "block": "..." }`
- **`dome`**: `{ "op": "dome", "center": [...], "radius": 6, "hollow": true, "thickness": 1.2, "hemisphere": "top" | "full" | "bottom", "block": "..." }`
- **`cone`** / **`pyramid`**: `{ "op": "cone", "baseCenter": [...], "radius": 7, "height": 10, "hollow": true, "curve": 0.65, "block": "..." }`
- **`bezier_tube`**: `{ "op": "bezier_tube", "points": [[...], [...], [...]], "radiusStart": 1, "radiusEnd": 0.4, "block": "..." }`

#### Architecture, Roofs, Staircases & Interiors
- **`compound_roof`** *(preferred for overlapping L/T/H wings)*:
  `{ "op": "compound_roof", "sections": [{ "from": [...], "to": [...], "style": "gable" | "hip", "ridgeAxis": "x" | "z", "pitch": "normal" | "steep" | "shallow", "overhang": 1 }], "stairsBlock": "...", "slabBlock": "...", "gableWallBlock": "...", "backingBlock": "...", "soffitTrimBlock": "..." }`
- **`gable_roof`** / **`hip_roof`**: supports `pitch`, `overhang`, `backingBlock`, `openGables: ["south"]`, `watertight: true`.
- **`arch`**: `{ "op": "arch", "from": [...], "to": [...], "style": "round" | "pointed_gothic" | "segmental", "block": "...", "trimStairs": "...", "carveInterior": true }`
- **`stairs_run`**: `{ "op": "stairs_run", "from": [...], "direction": "north" | "south" | "east" | "west", "steps": 6, "width": 1, "stairsBlock": "...", "supportBlock": "...", "headroomClear": 3, "landingStart": 1, "landingEnd": 1, "railingBlock": "...", "protectClearance": true }`
- **`spiral_stairs`**: `{ "op": "spiral_stairs", "center": [...], "height": 16, "radius": 2, "clockwise": true, "stepsPerTurn": 8, "floors": [1, 8, 15], "exitDirs": ["south"], "railingBlock": "...", "pillarBlock": "...", "stairsBlock": "...", "slabBlock": "...", "protectClearance": true }` *(Each `floor` in `floors` builds a full connected landing bridging cleanly toward `exitDirs` or adjacent room openings — never blocks doorways with railings!)*
- **`door`**: `{ "op": "door", "pos": [...], "block": "spruce_door", "facing": "south", "hinge": "left", "open": false, "lintelBlock?": "..." }` *(Doors are 2 blocks tall: `y` & `y+1`. Never carve 3-tall holes over standard doors — `door` also auto-seals accidental 1-block air gaps at `y+2`!)*
- **`bed`**: `{ "op": "bed", "footPos": [...], "facing": "north", "color": "red" }`
- **`double_chest`**: `{ "op": "double_chest", "leftPos": [...], "facing": "south", "trapped": false, "items": [{ "slot": 0, "id": "minecraft:chest", "count": 1 }] }`
- **`sign`**: `{ "op": "sign", "pos": [...], "block": "spruce_sign", "facing": "south", "lines": ["...", "...", "", ""] }`
- **`container`**: `{ "op": "container", "pos": [...], "block": "barrel", "facing": "up", "items": [{ "slot": 0, "id": "minecraft:coal", "count": 16 }] }`
- **`layers` (Visual 3D ASCII Drawing — inline OR shorthand `components` `{ front, key, layers }`):**
  **CRITICAL AXIS ORDER:** Outer array = **Y height slices bottom-to-top** (`layers[0]` = bottom floor layer, `layers[1]` = 1 block higher, `layers[2]` = top!). Inner array = **Z rows North-to-South** (`row[0]` = back/north, `row[1]` = front/south). String chars = **X West-to-East**. NEVER put stacked Y layers inside a single inner array!
  ```json
  "my_hearth": {
    "front": "south",
    "key": { "B": "bricks", "F": "campfire", "I": "iron_bars" },
    "layers": [
      ["BBB", "BFB"],
      ["BBB", "BIB"],
      ["BBB", "..."]
    ]
  }
  ```
  (`.`/space = skip, `_` = explicit air carve; supports `$palettes` & blockstates!).
- **`place_in_zone` (Auto-Rotate, Wall/Corner/Sloped-Ceiling Snap, Window/Door & Occupancy Collision Guard):**
  `{ "op": "place_in_zone", "zone": "main_hall", "component": "<name>", "anchor": "north_wall"|"south_wall"|"east_wall"|"west_wall"|"nw_corner"|"ne_corner"|"sw_corner"|"se_corner"|"center"|"ceiling_center", "align": "start"|"center"|"end", "offsetAlong": 0, "inset": 0, "yOffset": 0, "avoidWindows": true, "avoidOpenings": true }` *(Auto-detects floor slab vs standing air `floorY` and slides past existing furniture so pieces never stack into messy piles!)*
- **`room_trim` (Style-Agnostic Surface Helper — skips doors, windows & stairs):**
  `{ "op": "room_trim", "zone": "main_hall", "floorBorderBlock": "...", "wainscotBlock": "...", "wainscotHeight": 1, "cornerPillarBlock": "...", "ceilingBeamBlock": "...", "beamAxis": "auto"|"x"|"z", "beamSpacing": 3, "corniceStairsBlock": "..." }`.

#### Redstone, Technical & Composition
- **`redstone_component`**: `{ "op": "redstone_component", "kind": "repeater" | "comparator" | "observer" | "piston" | "sticky_piston" | "dispenser" | "dropper" | "hopper" | "crafter" | "copper_bulb", "pos": [...], "signalDir": "north", "delay": 1, "locked": false, "readsFrom": "south", "mode": "compare" | "subtract", "watches": "north", "pushesTo": "up", "firesTo": "south", "outputsTo": "down", "lit": false }`
- **Redstone Wiring:** Place `"redstone_wire"`, `"redstone_torch"`, `"redstone_block"`, `"lever"`, `"target"` via `set`, `line`, or `box`.
- **`hopper_chain`**: `{ "op": "hopper_chain", "path": [[...], [...]], "into": [...] }`
- **`water_stream`**: `{ "op": "water_stream", "source": [...], "direction": "north" | "south" | "east" | "west", "length": 8, "channelBlock": "packed_ice" }`
- **`place`**: `{ "op": "place", "component": "<name>", "at": [...], "rotate": 0 | 90 | 180 | 270, "mirror": "none" | "x" | "z" }`
- **`repeat`**: `{ "op": "repeat", "count": [nx, ny, nz], "step": [dx, dy, dz], "component": "<name>", "at": [...] }` (or `"template": { ... }` / `"ops": [...]`)
- **`polar_repeat`**: `{ "op": "polar_repeat", "component": "<name>", "center": [...], "radius": 6, "count": 4 | 8, "baseRotate": 0 }`
- **`mirror`**: `{ "op": "mirror", "box": { "from": [...], "to": [...] }, "axis": "x" | "z", "planeCoord": 10 }`
- **`replace`**: `{ "op": "replace", "from": [...], "to": [...], "target": "stone", "with": "$wall", "chance": 1 }`
- **`scatter`**: `{ "op": "scatter", "from": [...], "to": [...], "onTopOf": ["grass_block"], "block": "short_grass", "density": 0.3 }`

---

## Step 3: Structural & Spatial QA Checklist
1. **Non-Overlapping `zones` + `in_zone`:** Define clean `zones` (`room`, `hallway`, `stairwell`) with `floorY` & `openings`, and isolate room detailing with `in_zone` (`clip: "interior"`, `protectShell: true`, `protectOpenings: true`). Detail density stays creative (zero forced furnishing quotas).
2. **Staircase Endpoints & Openings:** BOTH bottom entry approach AND top exit landing must have unobstructed `1×2` standing space (`STAIR_BOTTOM_UNREACHABLE` / `STAIR_TOP_BLOCKED`). Place floor decks BEFORE `spiral_stairs`/`stairs_run`, and pass `floors: [...]` on `spiral_stairs`.
3. **Hollow Plinths, Windows & Lighting:** Keep raised foundations hollow below floor level (`height: 1` slab / `hollow: true`), keep air inside `glass_pane` windows, add `backingBlock` under gable roofs, use `compound_roof` for intersecting wings, and light every enclosed room/basement/attic (`lantern`, `torch`, `soul_lantern`, lit candles) so `darkClusters === 0`.
4. **Redstone & Bounds:** Keep `redstone_wire` runs `<= 15` blocks between repeaters, keep fluids away from fragile redstone components, place comparators beside 2-hopper clocks, and keep every `[x, y, z]` strictly inside `[0..sizeX-1, 0..sizeY-1, 0..sizeZ-1]`.

---

## Step 4: Full Minecraft `1.21.4` Aesthetics & Architectural Craft Guide

*Grounded in pro builder craft (Grian's silhouette/proportion/depth, BdoubleO100's value-matched layering & texturing, and Keralis's lived-in detailing & three-layer lighting). These are **creative craft principles, never rigid linter quotas**.*

### 4.1 The 8 Ugly-Build Anti-Patterns & Instant Fixes

| # | Why a Build Looks "Ugly" | Instant Fix |
|---|---|---|
| 1 | **Soup Texturing** (mixing diorite, granite, oak, and cobble randomly) | Use **Parent + Child** texturing: 60–75% one dominant Parent block + 25–40% subtle Children of the **same brightness and hue family**. |
| 2 | **Shoebox Syndrome** (one flat rectangle, 90° box, single roofline) | Build **composite silhouettes**: L/T/U/stepped footprints, projecting bays or towers, and staggered ridge heights. |
| 3 | **Flat Cardboard Walls** (pillars, walls, glass, doors all on one plane) | Enforce **3-Plane Depth**: Frame/pillars **+1 outward**, wall infill at **0**, glass panes & doors **-1 recessed** inward. |
| 4 | **Undertone Clashes** (cool blue-gray stone touching harsh bright white or warm orange without intent) | Lock **one undertone temperature** per material family and buffer transitions with a trim/depth break or darker plinth. |
| 5 | **Flush / Paper-Thin Roofs** (roof stops right at the wall edge) | Always set `overhang >= 1`, contrast roof color against walls, add `backingBlock` + `soffitTrimBlock`, and break long ridges with dormers, gables, or chimneys. |
| 6 | **Floating / Unanchored Bases** (wood or plaster touching grass directly) | Ground every build with a **heavier, darker stone plinth** (1–2+ blocks tall) plus clustered weathering near ground contact. |
| 7 | **Torch-Grid Spam** (flat torches every 3 blocks on walls) | Use **Three-Layer Lighting**: hidden ambient glow + hanging `lantern` on `chain` / desk `candle`s + warm fireplace/accent contrast. |
| 8 | **Void Placement & Popping Paths** (isolated house on flat grass, or paths accidentally stacked 1 block too high at `$groundY + 1`) | Lock `$groundY` in `vars`: **paths ALWAYS replace blocks AT `y = $groundY`** (flush with grass!), never popped on top. Step up ONLY at intentional porch stairs. |
| 9 | **Blank Gradient Walls** (nice gradient, zero windows or wall architecture) | **Max 4–5 Block Unbroken Span Rule:** Gradient is the canvas, NOT the decoration — add recessed framed windows, pilasters, storey moldings, alcoves, lanterns, or ivy every 4–5 blocks! |
| 10 | **Empty Box Interiors (1 Bed + 2 Chests)** | Build **5-Layer Lived-In Rooms** (ceiling beams, wall wainscoting/shelves, floor inlays/rugs, 2–3 curated furniture vignettes, clear 2-wide walkway) whenever furnishing an interior! |
| 11 | **Awkward Empty Hollow Roof Caverns** | On tall/multi-story builds, **cap the top floor with a finished flat/beamed ceiling** leaving the decorative roof cavity cleanly sealed — OR in vaulted halls, add exposed timber trusses + chandeliers every 3–4 blocks! |

### 4.2 Core Design System: 60-30-10, Parent/Child Texturing & Gradients
- **60% Dominant Body:** Walls and primary massing. Calm, cohesive, medium contrast.
- **30% Structural Frame & Roof:** Corner pillars, floor bands, foundation plinth, and roof slopes. Anchors silhouette against the sky.
- **10% Focal Accent & Light:** Shutters, trim lines, oxidized copper highlights, resin bricks, greenery, and warm/cool light sources. *Restraint makes the 10% sing.*
- **Parent + Child Texturing (NOT Random Polka Dots):** 1 Parent (60–75%) + 1–2 Children (25–40%) matching brightness/hue (e.g., `stone_bricks` 65 + `cracked_stone_bricks` 20 + `mossy_stone_bricks` 15; cluster wear near ground/corners/eaves).
- **Value-Matched Gradient Ladders (Dark Base -> Light Upper; feather organically, never straight stripes):**
  - *Cool Stone:* `cobbled_deepslate` -> `tuff` -> `cobblestone` -> `andesite` -> `stone_bricks` -> `polished_andesite`
  - *Dark Gothic:* `blackstone` -> `polished_basalt` -> `cobbled_deepslate` -> `cracked_deepslate_bricks` -> `deepslate_bricks` -> `tuff_bricks`
  - *Warm Earth:* `packed_mud` -> `mud_bricks` -> `terracotta` -> `bricks`
  - *Pale / White:* `tuff` -> `light_gray_concrete_powder` -> `diorite` -> `calcite` -> `smooth_quartz` -> `white_concrete`
  - *Copper Aging:* `cut_copper_stairs` -> `exposed_cut_copper_stairs` -> `weathered_cut_copper_stairs` -> `waxed_oxidized_cut_copper_stairs` -> `dark_prismarine`
  - *Pale Amber (1.21.4):* `tuff_bricks` -> `pale_moss_block` -> `pale_oak_planks` -> `calcite` (+ tight 10% `resin_bricks` / `chiseled_resin_bricks`)

### 4.3 The 7-Step Aesthetic Decision Loop
1. **Concept & Focal Point:** Name style, mood, and **one hero feature** (arched porch, curved pagoda roof, bay window tower, sunlit atrium).
2. **Undertone & 60-30-10 Lock:** Pick one verified palette below and place weighted mixes in `palettes`.
3. **Silhouette & Proportions:** Combine >= 2 intersecting/stepped volumes; rule of thirds (heavy base -> light upper story -> generous roof ~35–45% of pitched build height).
4. **3-Plane Depth Carving:** Pillars `+1` outward (`box` `mode: "frame"`), horizontal floor trim bands, recessed `glass_pane` windows & `door`s `-1` inward with stair sills/lintels and open trapdoor shutters.
5. **Roofing, Overhangs & Skyline:** `compound_roof` with `overhang: 1..2`, contrasting `soffitTrimBlock`, solid `backingBlock`, broken by dormers, `campfire` chimney, or `lightning_rod` finial.
6. **Three-Layer Lighting:** Ambient hidden glow (`ochre_froglight`, `shroomlight`, `sea_lantern` under carpet, leaves, or `oxidized_copper_grate`) + task fixtures (`lantern[hanging=true]` on `chain`, `candle[lit=true,candles=2]`) + accent glow (`campfire` hearth, `soul_lantern` contrast).
7. **Ground Integration:** Ground plinth below `floorY`, curved mixed path (`coarse_dirt` + `rooted_dirt` + `cobblestone` / `andesite`), flower boxes, and clustered `azalea_leaves` / `flowering_azalea_leaves` bushes.

### 4.4 Ten Verified 1.21.4 Master Style Palettes

*Every block ID below is verified in MC 1.21.4 (`mcmeta/blocks.json`).*

1. **Warm Medieval / Storybook Cottage:**
```json
{
  "$plaster": [{ "block": "calcite", "weight": 72 }, { "block": "white_terracotta", "weight": 28 }],
  "$stone": [{ "block": "stone_bricks", "weight": 65 }, { "block": "cracked_stone_bricks", "weight": 20 }, { "block": "mossy_stone_bricks", "weight": 15 }],
  "$frame": "stripped_spruce_log",
  "$roof": "deepslate_tile_stairs",
  "$roof_trim": "spruce_stairs"
}
```
   *Accent:* `spruce_trapdoor` shutters, `lantern`, `azalea_leaves`. *Avoid:* raw `cobblestone` upper walls or same-wood roof on walls.

2. **Dark Gothic / Cathedral & Citadel:**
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
   *Accent:* backlit `oxidized_copper_grate` over `ochre_froglight`, `copper_bulb[lit=true]`, `chain`. *Avoid:* flooding every wall with bright unoxidized copper.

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
   *Accent:* `pale_hanging_moss`, `closed_eyeblossom` / `open_eyeblossom`, burnt-amber resin arches. *Avoid:* random warm oak/birch mixing.

5. **Japanese Pagoda / Cherry Shrine:**
```json
{
  "$wall": [{ "block": "calcite", "weight": 65 }, { "block": "white_concrete", "weight": 35 }],
  "$frame": "stripped_dark_oak_log",
  "$roof": "deepslate_tile_stairs",
  "$accent": "mangrove_planks",
  "$foliage": "cherry_leaves"
}
```
   *Accent:* tiered curved eaves, `bamboo_trapdoor`, `red_nether_bricks` vermilion trim, `lantern`. *Avoid:* flat flush gables.

6. **Arcane / Elven Fantasy Tower:**
```json
{
  "$wall": [{ "block": "calcite", "weight": 65 }, { "block": "smooth_quartz", "weight": 35 }],
  "$trim": "prismarine_bricks",
  "$roof": [{ "block": "waxed_oxidized_cut_copper_stairs", "weight": 60 }, { "block": "dark_prismarine", "weight": 40 }],
  "$glow": "pearlescent_froglight",
  "$accent": "amethyst_block"
}
```
   *Accent:* curved `cone` spire (`curve: 0.65`), corbeled upper observatory, `flowering_azalea_leaves`. *Avoid:* muddy cobblestone walls.

7. **Modern Minimalist Architectural Villa:**
```json
{
  "$wall": [{ "block": "white_concrete", "weight": 70 }, { "block": "smooth_quartz", "weight": 30 }],
  "$frame": "gray_concrete",
  "$soffit": "spruce_planks",
  "$light": "sea_lantern"
}
```
   *Accent:* cantilevered boxes, full-height `glass_pane` curtain walls, manicured `azalea_leaves`. *Avoid:* mossy/cracked noise.

8. **Nordic / Viking Longhouse:**
```json
{
  "$wall": [{ "block": "packed_mud", "weight": 65 }, { "block": "spruce_planks", "weight": 35 }],
  "$base": [{ "block": "cobblestone", "weight": 55 }, { "block": "tuff", "weight": 45 }],
  "$frame": "stripped_spruce_log",
  "$roof": "dark_oak_stairs"
}
```
   *Accent:* steep sweeping A-frame, `chain`, `iron_bars`, `campfire` smoke vents, crossed gable beams. *Avoid:* pastel concrete.

9. **Desert Oasis Sandstone Pueblo:**
```json
{
  "$wall": [{ "block": "smooth_sandstone", "weight": 68 }, { "block": "cut_sandstone", "weight": 32 }],
  "$trim": "mud_bricks",
  "$roof": "sandstone_stairs",
  "$accent": "dark_prismarine",
  "$warm_accent": "terracotta"
}
```
   *Accent:* crenellated roofs, shaded `arch` colonnades, oasis `azalea_leaves`. *Avoid:* dark cold spruce roofs or mossy stone.

10. **Rustic Woodland Cabin / Apothecary:**
```json
{
  "$wall": [{ "block": "mud_bricks", "weight": 60 }, { "block": "packed_mud", "weight": 40 }],
  "$base": [{ "block": "mossy_cobblestone", "weight": 55 }, { "block": "mossy_stone_bricks", "weight": 45 }],
  "$frame": "stripped_spruce_log",
  "$roof": "dark_oak_stairs",
  "$chimney": "bricks"
}
```
   *Accent:* deep porch, `barrel`, `flower_pot`, `azalea_leaves`, `lantern`. *Avoid:* sterile polished quartz.

### 4.5 DSL `v1.1` Beauty Recipes
- **3-Plane Timber Frame Wall:** Inner `box` `mode: "walls"` at `[x+1..x2-1]`, outer corner `box` `mode: "frame"` using `$frame` logs at `[x..x2]`.
- **Recessed Window + Shutters:** Carve opening, place `glass_pane` on inner plane, upside-down stair lintel above, stair/slab sill below, open trapdoors on sides.
- **Multi-Wing Roof:** `compound_roof` with `overhang: 1..2`, contrasting `soffitTrimBlock`, solid `backingBlock`, matching `gableWallBlock`.
- **Weathered Ground Contact:** Bottom-row `replace` (`chance: 0.25–0.35`) swapping `stone_bricks` -> `mossy_stone_bricks` / `cracked_stone_bricks`.
- **Hanging Lantern:** `chain` hanging from soffit/beam, `lantern[hanging=true]` directly beneath.
- **Smoking Chimney:** Tapered `bricks`/`tuff_bricks` stack topped with `campfire` wrapped in open `spruce_trapdoor` or `brick_stairs` collar, 2+ blocks above ridge.
- **Organic Hedges & Paths:** `scatter` (`density: 0.35–0.55`) mixing `coarse_dirt` / `rooted_dirt` / `cobblestone`, asymmetric `azalea_leaves` + `flowering_azalea_leaves` corner clusters.
- **Ceilings & Floors:** Exposed `$frame`/stair beams across ceilings, bordered plank inlays/carpets, purposeful `bookshelf`/`chiseled_bookshelf`/`lectern`/`barrel`/`flower_pot` clusters.

### 4.5b Deep Interior Craft, Wall Breaks, Flush Paths & Finished Roofs
- **Strict Ground-Datum & Flush Paths (Zero Popping Y-Levels!):** Always define an explicit Y-table in `vars` (`groundY`, `plinthTopY`, `floor1Y`, `floor2Y`, `roofBaseY`). Exterior paths/roads/courtyards (`dirt_path`, `coarse_dirt`, `rooted_dirt`, `cobblestone`, `andesite`) **MUST REPLACE blocks AT `y = $groundY`** (flush with grass — NEVER placed ON TOP at `$groundY + 1`!). Step up ONLY at deliberate door stoop stairs/slabs.
- **No-Blank-Gradient-Wall Rule (Max 4–5 Blocks Unbroken!):** Gradient texturing is ONLY the canvas! Break every 4–5 blocks of exterior wall with a framed recessed window (sill + lintel + shutters + flower box), horizontal storey-divider molding band, protruding `+1` pilaster/buttress, arched alcove, chimney breast, lantern sconce, balcony, or climbing foliage.
- **5-Layer Lived-In Interiors (Never Just 1 Bed & 2 Chests in a Box):** Whenever furnishing rooms (zero forced linter quotas if empty shell requested): (1) reserve a clear 2-wide walkway first; (2) run exposed ceiling beams every 3–4 blocks + hanging `chain` & `lantern` chandeliers; (3) add two-tone wainscoting + recessed `bookshelf`/`chiseled_bookshelf`/backward `barrel` cabinetry + stair shelves with `flower_pot` & lit `candle`s; (4) frame floors with border inlays & `*_carpet` zone rugs; (5) build 2–3 distinct furniture vignettes per room (hearth `campfire` + stair sofa + coffee table; kitchen `barrel` counters + `cauldron` sink + `lever` faucet + `smoker` stove; bedroom canopy `bed` + nightstands + wardrobe + `stairs`/`sign`/`lectern` desk; study alchemy/enchanting nook + corner `fence`/`azalea_leaves` plants) and break wide halls (`> 10` blocks) with interior `arch` frames/pillars!
- **Finished Ceilings & Clean Roof Volumes on Tall Buildings:** Cap top habitable floors of tall/multi-story buildings with a clean flat/beamed ceiling so decorative steep roofs/spires stay cleanly sealed off (no awkward empty hollow attic voids!). In open vaulted great halls/cathedrals, frame exposed timber roof trusses/beams + chandeliers every 3–4 blocks. Only connect stairs to an attic if it is genuinely furnished as a cozy loft/study/observatory.

### 4.6 Eight-Point Visual Beauty Self-Critique Rubric
When inspecting `<slug>_preview.png` (and opt-in `snap` PNGs), honestly check:
1. **Silhouette:** Dynamic & stepped outline — not a single cube?
2. **60-30-10 Balance:** Calm dominant body (~60%), contrasting frame/roof (~30%), restrained accents (~10%)?
3. **Texture Cohesion:** Value/undertone harmony, wear clustered near ground/corners (zero polka-dot soup)?
4. **3-Plane Depth:** Pillars forward, windows/doors recessed, floor trim bands visible?
5. **Roof Weight & Overhang:** `overhang >= 1`, strong wall/roof contrast, dormers/chimney/finial breaks?
6. **Grounded Plinth:** Heavy anchored base tied cleanly to terrain/path?
7. **Lighting Atmosphere:** Warm/intentional layered fixtures instead of dark pockets or torch grids?
8. **Focal Point:** Clear main entrance/hero feature?
9. **No Blank Walls & Flush Paths:** Architectural break every 4–5 wall blocks, and exterior paths strictly flush at `$groundY` (zero 1-block Y-pop bugs)?
10. **Lived-In Interiors & Finished Ceilings:** 5-layer furnished rooms (beams, shelving, rugs, vignettes) and cleanly capped or timber-trussed roofs (zero hollow roof voids)?
**If any 2+ items feel weak**, refine those specific zones/passes, re-run `check`, and re-inspect before delivering!

### 4.7 Quick "Never Do This" List
- Never build walls out of `diamond_block`, `emerald_block`, `gold_block`, or raw `cobblestone` alone.
- Never place bright `white_concrete` flush next to `blackstone` with zero mid-tone trim transition.
- Never use identical block colors for walls **and** roof without a strong trim separator.
- Never scatter 5+ unrelated block types evenly across one wall ("rainbow gravel soup").
- Never place a `glass_pane` flush on the outermost block face without a frame/sill/lintel.
