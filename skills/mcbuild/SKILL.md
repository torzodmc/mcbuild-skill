---
name: mcbuild
description: Use whenever the user invokes /mcbuild or asks to design or build any Minecraft structure, house, castle, tower, organic statue, farm, item sorter, or redstone contraption. Supports interior area partitioning (`zones`, `in_zone` clip/shell locks, optional `areaFiles`), compiles & lints via `mcbuild check` (1x2 walkability, staircase bottom/top endpoints, room entrances, sky-leaks, block-light, redstone & physics QA), visually inspects rendered PNGs via `read_file` (with opt-in `--split` floorplans and `mcbuild snap` eye-level 3D perspective cameras), and generates a standalone clickable offline `view_<slug>.html` viewer paired with `launch_studio.py` (zero `.bat` files).
---

# MCBuild Architect Skill (`v2`)

You design and verify build-ready Minecraft structures using the bundled **MCBuild DSL v1.1 compiler, Spatial/Redstone/Physics QA Linter, Pure-Node Multi-Angle PNG Renderer, ASCII Inspector, and 3D WebGL Studio (`scripts/mcbuild.mjs`)**.

> **LOCATING THE CLI:** Resolve `MCBUILD_CLI` dynamically relative to this skill directory:
> - Inside the skill folder: `scripts/mcbuild.mjs` (or `<skill-root>/scripts/mcbuild.mjs`).
> - On Windows PowerShell **NEVER use `&&`**. Always chain commands cleanly with `; if ($LASTEXITCODE -eq 0) { ... }` or run separate lines.

---

## Mandatory Build & Visual QA Workflow

Follow this closed-loop engineering cycle for **every** build:

### 1. Plan Architecture, Aesthetics & Interior Area Partitioning
1. Choose `meta.mode`: `"aesthetic"`, `"technical"`, or `"hybrid"` and check `meta.size` (`[W, H, D]`) leaves `>= 1–2` margin around overhangs/plinths.
2. For aesthetic or showcase builds, **read `aesthetics.md`** (`<skill-dir>/aesthetics.md`, or `skills/mcbuild/aesthetics.md` in the repo): lock a **60-30-10 undertone-harmonious palette** (Parent + subtle Children, never random soup), plan a **composite silhouette** (L/T/stepped wings), **3-plane depth** (frame `+1`, wall `0`, recessed windows/doors `-1`), overhanging roof + trim, grounded stone plinth, and **three-layer lighting**.
3. Verify authentic block IDs using `node "<MCBUILD_CLI>" blocks <query>` whenever unsure about a 1.21.4 block name or state property.
3. Parameterize dimensions in top-level **`vars`** (e.g., `"w": 14, "h": 11, "d": 12`) and partition multi-room or multi-story builds into explicit **`zones`** (`"room"`, `"hallway"`, `"stairwell"`, `"farm_bay"`, `"exterior"`) with `"floorY"`, optional `"parent"`, `"allowOverlap": false`, and `"openings": [{ "id": "...", "pos": [...], "facing": "north"|"south"|"east"|"west", "kind": "door"|"archway"|"stair_entry"|"stair_exit"|"window", "connectsTo": "..." }]`.
   - For complex buildings with many distinct rooms, you may also store per-area ops in separate **`areas/<room>.mcarea.json`** files referenced by top-level `"areaFiles": { "<zoneName>": "areas/<room>.mcarea.json" }`.
   - Use **`in_zone`** with `"clip": "interior"` (or `"bounds"`), `"protectShell": true`, and `"protectOpenings": true` when working inside an individual room/floor so interior edits NEVER clip neighboring rooms or punch through exterior walls, floor decks, stairwells, or doorways!
   - **Creative Freedom:** Interior furnishing/detail minimums are **never forced** by the linter — keep decoration levels aligned with the user's request while clean room partitioning guarantees connected, bug-free interiors.

### 2. Two-Phase Architecture & Interior Workflow (`version: "1.2"`)
1. **Phase 1 — Build the Shell First:** Author `1_foundation_and_plinth`, `2_shell_floors_stairs_and_roof`, and `3_doors_windows_and_lighting` in `<slug>.mcbuild.json` with clean `zones` (`room`, `hallway`, `stairwell`).
2. **Inspect Real Room Blueprints (`mcbuild room-map`):** Before detailing interiors, run:
   ```powershell
   node "<MCBUILD_CLI>" room-map <slug>.mcbuild.json
   ```
   This scans the REAL compiled shell and prints each room's exact inner size, ceiling height (flat or sloped), per-wall free solid spans vs. windows/doors, and a 2D ASCII floor map (`#` wall, `G` window, `D` door, `S` stair, `*` 2-wide walkway, `.` free floor). Never decorate blindfolded!
3. **Phase 2 — Craft Custom Bespoke Interiors (`layers` + `place_in_zone` + `room_trim`):**
   - Draw ANY custom 3D centerpiece/furniture/fixture in 5–6 visual lines using shorthand **`components`** (`{ front, key, layers }`) or direct **`layers`** ops (`.` skip, `_` air carve, supports `$palettes` & blockstates).
   - Anchor your custom pieces with **`place_in_zone`** (`anchor: "north_wall" | "south_wall" | "east_wall" | "west_wall" | "nw_corner" | "ne_corner" | "sw_corner" | "se_corner" | "center" | "ceiling_center"`) — auto-rotates to face into the room, snaps flush to walls/floors/sloped ceilings, and auto-nudges away from windows & doorways!
   - Finish room surfaces in one op with style-agnostic **`room_trim`** (`floorBorderBlock`, `wainscotBlock`, `cornerPillarBlock`, `ceilingBeamBlock`, `corniceStairsBlock` — automatically skips doors, windows & stairs).

### 3. Compile, QA Lint & Render Preview PNGs (`mcbuild check`)
Run:
```powershell
node "<MCBUILD_CLI>" check <slug>.mcbuild.json
```
This single command:
1. Compiles the blueprint (and any linked `areaFiles`) and runs **Physics**, **Redstone**, and **Spatial QA** linters.
2. Prints compact build & zone stats (`reachableTiles`, `skyLeaks`, `blockedWindows`, `darkClusters`, `unreachableRooms`), **Interior Room Telemetry** (`floor%`, `wallDetail`, `ceilDetail`, `coveredWin`), plus exact issue coordinates.
3. Renders the **6-panel `1280x860` exterior/cutaway contact sheet** (`<slug>_preview.png`) AND — whenever an aesthetic/hybrid build defines interior zones — automatically renders the **eye-level 3D interior contact sheet** (`<slug>_interiors.png`, up to 6 room/corner/stair views; skip with `--no-interiors`).
4. Generates a standalone offline clickable **`view_<slug>.html`** viewer (self-contained single HTML file, zero `.bat` files) when `errors === 0`.

### 4. Visual Inspection (`read_file` on PNGs) & Opt-In Extra Cameras
**ALWAYS call `read_file` on `<slug>_preview.png` AND (when generated) `<slug>_interiors.png` before declaring success!** Never trust metrics blindly when you can inspect both exterior and eye-level interior views directly:
- Inspect rooflines & valleys (no floating slabs, no jagged overlaps, no open gable pinholes).
- Inspect interior cutaway & cross-section (every floor reachable, stair bottom approaches & top landings clear, rooms connected, foundations hollow inside).
- **Beauty Self-Critique (for aesthetic/hybrid builds):** Check silhouette dynamism, 60-30-10 palette restraint (zero soup texturing), 3-plane depth (recessed windows + protruding frame), roof overhang/contrast, grounded plinth, layered lighting, and focal entrance — refine the weakest 1–2 spots if the preview looks flat or box-like.
- **Opt-In Interior Multi-PNG & Eye-Level 3D Camera Inspection (ONLY run when you want a closer look inside specific rooms, floors, or stairs — keep default `check` single-PNG otherwise!):**
  - Separate multi-PNG exterior + per-story annotated floorplans (`floor_y*.png`):
    `node "<MCBUILD_CLI>" check <slug>.mcbuild.json --split [--out-dir <dir>]`
  - Pure-Node **3D Eye-Level Interior Perspective Camera (`mcbuild snap`)**:
    `node "<MCBUILD_CLI>" snap <slug>.mcbuild.json --all-rooms --corners --all-stairs --all-floors --out-dir <dir>`
    or target individual rooms / exact coordinates looking in any direction:
    `node "<MCBUILD_CLI>" snap <slug>.mcbuild.json --zone kitchen --shot "pos=9,3.6,12 dir=north pitch=-8 fov=88 out=kitchen_view.png"`
    Call `read_file` on whichever PNGs you need to verify sightlines, staircases, or furnishings, and clean up temporary snap folders if desired afterward.

### 5. Iterate Until Clean (`0 errors`, `skyLeaks=0`, clean PNG visuals)
Fix any diagnostic or visual flaw in `<slug>.mcbuild.json`, re-run `check`, and re-open `<slug>_preview.png` (and any requested `snap` PNGs) with `read_file` until clean. Remove `<slug>_preview.png` ONLY if you want a tidy folder afterward — **`<slug>.mcbuild.json`** and **`view_<slug>.html`** are your final deliverables.
Explain briefly to the user:
- Final block count, Survival materials highlight (`materials`), and spatial QA status (`0 errors`, `0 leaks`).
- Open or double-click **`view_<slug>.html`** directly in any browser (works completely offline with **Shader Lighting Presets** — `Golden Hour`, `Daylight`, `Sunset`, `Moonlight`, `Overcast`, `Studio Flat` — plus **Orbit**, **Fly**, **First-Person Walk** (`Walk` + WASD + Space jump), **Rooms & Walk Inside** zone jump bar, Layer/Pass slider, Screenshot PNG, and 1-click **Export Schematic** for `.litematic`, `.schem`, or `.nbt`), OR run `python "<skill-dir>/launch_studio.py" "<slug>.mcbuild.json"` (in repo: `python tools/launch_studio.py`) for **Live SSE Hot-Reload** during edits.

---

## DSL `v1.1` Quick Reference

### Top-Level Structure
```json
{
  "version": "1.1",
  "meta": {
    "name": "Build Name",
    "author": "MCBuild Architect",
    "description": "...",
    "style": "medieval_gothic",
    "mode": "aesthetic",
    "size": [21, 21, 21],
    "front": "south",
    "mcDataVersion": 4189
  },
  "vars": { "floorY": 1, "wingW": 11, "wallH": 5 },
  "zones": {
    "foyer": {
      "kind": "hallway", "floorY": 1, "from": [3, 1, 9], "to": [7, 5, 13],
      "openings": [{ "id": "foyer_to_hall", "pos": [5, 1, 9], "facing": "north", "kind": "door", "connectsTo": "main_hall" }]
    },
    "main_hall": {
      "kind": "room", "floorY": 1, "from": [3, 1, 3], "to": ["3 + $wingW", 5, 9],
      "openings": [{ "id": "hall_to_foyer", "pos": [5, 1, 9], "facing": "south", "kind": "door", "connectsTo": "foyer" }]
    }
  },
  "areaFiles": { "optional_split_room": "areas/study.mcarea.json" },
  "palettes": {
    "$wall": [{ "block": "stone_bricks", "weight": 70 }, { "block": "cracked_stone_bricks", "weight": 30 }],
    "$roof": "deepslate_tile_stairs"
  },
  "components": { "window_bay": { "size": [3, 3, 2], "ops": [] } },
  "passes": [{ "id": "p1", "ops": [] }]
}
```

### Expressions, Zones, Border Locks & Clearance (Universal v1.1 Power)
- **Arithmetic Expressions (`vars` & `Vec3Expr`/`IntExpr`):** Any `[x, y, z]` coordinate or `count`/`height`/`steps` may be a safe formula string using `$var` identifiers (`floor`, `ceil`, `round`, `abs`, `min`, `max`, `+ - * / %`), e.g. `["$wingW - 1", "$floorY + $wallH", "floor($d / 2)"]`. Zero `eval`.
- **`in_zone` With Automatic Border & Shell Protection:**
  `{ "op": "in_zone", "zone": "main_hall", "clip": "interior", "protectShell": true, "protectOpenings": true, "ops": [...] }`
  Shifts coordinates relative to `zone.from`, binds `$zw`, `$zh`, `$zd`, `$zcx`, `$zcz`, clips interior writes cleanly within the zone (`"interior"` or `"bounds"`, raising `ZONE_BOUNDARY_VIOLATION` on out-of-bounds writes unless `"clip": "none"`), and freezes existing perimeter shell blocks & declared doorways (`SHELL_BORDER_VIOLATION`)!
- **Negative Masks (`mask.except`):** Protect key architectural blocks when carving or infilling:
  `"mask": { "except": ["$roof", "stripped_spruce_log", "oak_door"] }` (supports both palette refs like `"$roof"` and vanilla IDs). `"mask": "only_air"` or `{ "only": [...] }` are also supported.
- **Airspace Reservation (`clearance`):** `{ "op": "clearance", "from": [...], "to": [...], "label": "entry", "enforce": "block" }` warns and blocks accidental later writes inside hallways/doorways/stairwells.

### Geometric Primitives
- `set`: `{ "op": "set", "pos": [x,y,z], "block": "..." }`
- `box`: `{ "op": "box", "from": [...], "to": [...], "block": "...", "mode": "solid"|"hollow"|"walls"|"frame", "wallThickness": 1 }` (`frame` auto-orients log `axis=y/x/z`)
- `plane`: `{ "op": "plane", "from": [...], "to": [...], "block": "..." }`
- `line`: `{ "op": "line", "from": [...], "to": [...], "block": "...", "radius": 0 }`
- `cylinder`: `{ "op": "cylinder", "center": [...], "radius": 5, "height": 10, "axis": "y"|"x"|"z", "hollow": false, "thickness": 1 }`
- `sphere` / `dome`: `{ "op": "dome", "center": [...], "radius": 6, "hollow": true, "thickness": 1.2, "hemisphere": "top"|"full"|"bottom" }` (6-connected watertight shell!)
- `cone` / `pyramid`: `{ "op": "cone", "baseCenter": [...], "radius": 7, "height": 10, "hollow": true, "curve": 0.65, "block": "..." }` (watertight even on concave spires `curve < 1`)
- `bezier_tube`: `{ "op": "bezier_tube", "points": [[...],...], "radiusStart": 1, "radiusEnd": 0.5, "block": "..." }`

### Architectural, Roof & Staircase Ops
- **`compound_roof` (PREFERRED for L/T/H multi-wing roofs):** Computes exact `max`-height surface across overlapping sections with zero interior eaves or valley leaks:
  ```json
  {
    "op": "compound_roof",
    "sections": [
      { "from": [2, 12, 4], "to": [16, 12, 16], "style": "gable", "ridgeAxis": "x", "overhang": 1 },
      { "from": [6, 12, 12], "to": [12, 12, 18], "style": "gable", "ridgeAxis": "z", "overhang": 1 }
    ],
    "stairsBlock": "$roof", "slabBlock": "deepslate_tile_slab",
    "gableWallBlock": "$plaster", "backingBlock": "spruce_planks", "soffitTrimBlock": "spruce_stairs"
  }
  ```
- `gable_roof` / `hip_roof`: Supports `pitch: "normal"|"steep"|"shallow"`, `overhang`, `backingBlock`, `openGables: ["north"|"south"|"east"|"west"]`, `watertight: true` (default).
- `arch`: `{ "op": "arch", "from": [...], "to": [...], "style": "round"|"pointed_gothic"|"segmental", "block": "...", "trimStairs": "...", "carveInterior": true }`
- `stairs_run`: `{ "op": "stairs_run", "from": [...], "direction": "north"|"south"|"east"|"west", "steps": 6, "width": 1, "stairsBlock": "...", "supportBlock": "...", "headroomClear": 3, "landingStart": 1, "landingEnd": 1, "railingBlock": "...", "protectClearance": true }`
- `spiral_stairs`: `{ "op": "spiral_stairs", "center": [...], "height": 16, "radius": 2, "clockwise": true, "stepsPerTurn": 8, "floors": [1, 16], "pillarBlock": "...", "stairsBlock": "...", "slabBlock": "...", "railingBlock": "...", "protectClearance": true }` — Gap-free annular treads + under-tread soffits + automatic 3-block headroom shaft + radial exit bridge landings!
- `door`: `{ "op": "door", "pos": [...], "block": "spruce_door", "facing": "south", "hinge": "left" }` (places both halves; warns if doorway blocked!)
- `bed`, `double_chest`, `sign`, `container`.

### Unlimited-Creativity Interior Ops (`v1.2`)
- **`layers` (Visual 3D ASCII Drawing — works standalone OR as shorthand `components` `{ front, key, layers }`):**
  **CRITICAL AXIS ORDER:** Outer array = **Y slices bottom-to-top** (`layers[0]` = bottom floor layer, `layers[1]` = 1 block higher, `layers[2]` = top). Inner array = **Z rows North-to-South**. String chars = **X West-to-East**. Never put vertical height slices inside one inner array!
  ```json
  "components": {
    "custom_hearth": {
      "front": "south",
      "key": { "B": "bricks", "F": "campfire", "I": "iron_bars", "S": "brick_stairs[facing=north]" },
      "layers": [
        ["BBB", "BFB"],
        ["BBB", ".I."],
        ["SSS", "..."]
      ]
    }
  }
  ```
  `.` or space = skip, `_` = explicit air carve. Also usable inline: `{ "op": "layers", "at": [...], "key": {...}, "layers": [...], "rotate": 0|90|180|270, "mirror": "none"|"x"|"z" }`.
- **`place_in_zone` (Auto-Rotate, Wall/Corner/Sloped-Ceiling Snap, Window/Door & Occupancy Collision Guard):**
  `{ "op": "place_in_zone", "zone": "living", "component": "custom_hearth", "anchor": "north_wall"|"south_wall"|"east_wall"|"west_wall"|"nw_corner"|"ne_corner"|"sw_corner"|"se_corner"|"center"|"ceiling_center", "align": "start"|"center"|"end", "offsetAlong": 0, "inset": 0, "yOffset": 0, "avoidWindows": true, "avoidOpenings": true }` *(Auto-detects floor slab vs standing air `floorY` and nudges past existing furniture so pieces never collide into piles!)*
- **`room_trim` (Style-Agnostic Interior Surface Helper — skips doors, windows & stairs automatically):**
  `{ "op": "room_trim", "zone": "living", "floorBorderBlock": "...", "wainscotBlock": "...", "wainscotHeight": 1, "cornerPillarBlock": "...", "ceilingBeamBlock": "...", "beamAxis": "auto"|"x"|"z", "beamSpacing": 3, "corniceStairsBlock": "..." }`.

### Redstone & Composition Ops
- `redstone_component` (`kind`: `"repeater" | "comparator" | "observer" | "piston" | "sticky_piston" | "dispenser" | "dropper" | "hopper" | "crafter" | "copper_bulb"`), wire `"redstone_wire"` / `"redstone_torch"` via `set`/`line`/`box`, `hopper_chain`, `water_stream`.
- `place` (`rotate`: `0|90|180|270`, `mirror`: `'x'|'z'`), `repeat`, `polar_repeat`, `mirror`, `replace`, `scatter`.

---

## Architecture & Redstone Golden Rules
1. **Partition Multi-Room Interiors Cleanly:** Define non-overlapping `zones` (`room`, `hallway`, `stairwell`) with `floorY` & `openings`, and isolate room detailing via `in_zone` (`clip: "interior"`, `protectShell: true`, `protectOpenings: true`) or `areaFiles`. Linter enforces `ZONE_OVERLAP`, `ZONE_BOUNDARY_VIOLATION`, `SHELL_BORDER_VIOLATION`, `UNREACHABLE_ROOM`, and `OPENING_BLOCKED` — never forced furniture quotas.
2. **Staircases Endpoints & Clearances:** Ensure BOTH bottom entry approach AND top exit landing of every staircase have unobstructed `1x2` standing space (`STAIR_BOTTOM_UNREACHABLE` / `STAIR_TOP_BLOCKED`). Place floor decks BEFORE `spiral_stairs`/`stairs_run`, and pass `floors: [y0, y1]` on `spiral_stairs` with `protectClearance: true`.
3. **Hollow Plinths, Unblocked Windows & Lighting:** Keep raised foundations hollow below interior floors (`height: 1` slab / `hollow: true`), keep air inside `glass_pane` windows, and light every enclosed room/basement/attic (`lantern`, `torch`, `soul_lantern`, lit candles) so `darkClusters === 0`.
4. **Redstone Safety:** Keep `redstone_wire` runs `<= 15` blocks between repeaters/sources, keep `water`/`lava` strictly separated from `redstone_wire`/`repeater`/`comparator`/`redstone_torch`, and place adjacent `comparator` blocks beside 2-hopper Etho clocks.

---

## Other Useful CLI Tools
- `node "<MCBUILD_CLI>" room-map <file.mcbuild.json> [--zone <id>] [--json]` — Scans real compiled walls, windows, doors, stairs, and walkways (`#`, `G`, `D`, `S`, `*`, `.`) for every interior room.
- `node "<MCBUILD_CLI>" materials <file.mcbuild.json|.litematic> [--json]` — Full Survival material list with stacks & shulker counts.
- `node "<MCBUILD_CLI>" import <file.litematic|.schem|.nbt> [-o out.mcbuild.json]` — Reverse-compile any existing Minecraft schematic into cuboid-compressed `.mcbuild.json`.
- `node "<MCBUILD_CLI>" snap <file> [--all-rooms] [--all-stairs] [--all-floors] [--zone <id>] [--shot "pos=... dir=..."]` — Opt-in eye-level 3D interior perspectives & per-floor plans.
- `python "<skill-dir>/launch_studio.py" <file.mcbuild.json>` — Launch Studio with live `fs.watch` hot-reload (updates browser 3D view + linked `areas/` as you save edits!).
