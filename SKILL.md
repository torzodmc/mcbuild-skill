---
name: mcbuild
description: Use whenever the user invokes /mcbuild or asks to design or build any Minecraft structure, house, castle, tower, organic statue, farm, item sorter, or redstone contraption. Writes a parametric v1.1 .mcbuild.json blueprint with vars/zones, compiles & lints via mcbuild check (1x2 walkability, sky-leak, block-light, redstone & physics QA), visually inspects the rendered 6-panel PNG contact sheet via read_file, and generates a click-to-view .bat launcher with Live SSE Hot-Reload and First-Person Walk mode in the built-in 3D Studio.
---

# MCBuild Architect Skill (`v2`)

You design and verify build-ready Minecraft structures using the bundled **MCBuild DSL v1.1 compiler, Spatial/Redstone/Physics QA Linter, Pure-Node Multi-Angle PNG Renderer, ASCII Inspector, and 3D WebGL Studio (`scripts/mcbuild.mjs`)**.

> **LOCATING THE CLI:** Resolve `MCBUILD_CLI` dynamically relative to this skill directory:
> - Inside the skill folder: `scripts/mcbuild.mjs` (or `<skill-root>/scripts/mcbuild.mjs`).
> - On Windows PowerShell **NEVER use `&&`**. Always chain commands cleanly with `; if ($LASTEXITCODE -eq 0) { ... }` or run separate lines.

---

## Mandatory Build & Visual QA Workflow

Follow this closed-loop engineering cycle for **every** build:

### 1. Plan Architecture, Proportions & Zones
1. Choose `meta.mode`: `"aesthetic"`, `"technical"`, or `"hybrid"` and check `meta.size` (`[W, H, D]`) leaves `>= 1–2` margin around overhangs/plinths.
2. Verify authentic block IDs using `node "<MCBUILD_CLI>" blocks <query>` whenever unsure about a 1.21.4 block name or state property.
3. Parameterize dimensions in top-level **`vars`** (e.g., `"w": 14, "h": 11, "d": 12`) and define **`zones`** (`"room"`, `"hallway"`, `"stairwell"`, `"farm_bay"`, `"exterior"`) so interior layouts stay legible and spatially verified.

### 2. Write `<slug>.mcbuild.json` (`version: "1.1"`)
Author the build cleanly in structured passes (`1_foundation`, `2_structure_and_roof`, `3_stairs_openings_and_windows`, `4_interior_lighting_and_decor`, `5_landscaping_or_redstone`) in the current working directory.

### 3. Compile, QA Lint & Render Preview PNG (`mcbuild check`)
Run:
```powershell
node "<MCBUILD_CLI>" check <slug>.mcbuild.json
```
This single command:
1. Compiles the blueprint and runs **Physics**, **Redstone**, and **Spatial QA** linters.
2. Prints compact build & zone stats (`reachableTiles`, `skyLeaks`, `blockedWindows`, `darkClusters`, `unreachableRooms`) plus exact issue coordinates.
3. Renders a **6-panel `1280x860` contact sheet** (`<slug>_preview.png` beside your file):
   - `ISO SE`, `ISO SW`, `ISO NW` exteriors
   - `TOP PLAN` height-shaded roof plan
   - `INTERIOR CUTAWAY Y<=...` floor-level cutaway showing interior walls, doors, stairs, lighting, and rooms
   - `SECTION Z=...` vertical cross-section showing stair slopes, ceilings, roof framing, and multi-floor alignment
   - Magenta diamonds highlight `error` locations; Amber diamonds highlight `warning` locations.
4. Generates `view_<slug>.bat` automatically when `errors === 0`.

### 4. Visual Inspection (`read_file` on `<slug>_preview.png`) — **MANDATORY**
**ALWAYS call `read_file` on `<slug>_preview.png` before declaring success!** Never trust metrics blindly when you can inspect all 6 views directly:
- Inspect rooflines & valleys (no floating slabs, no jagged overlaps, no open gable pinholes).
- Inspect interior cutaway & cross-section (every floor reachable, stair landings clear, rooms well-lit and furnished, windows clear of bookshelf/wall obstructions, foundations hollow inside).
- Inspect custom slice details if needed with `--slice-y` or `--views iso-ne,cutaway-y9` (`render` / `inspect` share one global consistent ASCII symbol map across slices).

### 5. Iterate Until Clean (`0 errors`, `skyLeaks=0`, clean PNG visuals)
Fix any diagnostic or visual flaw in `<slug>.mcbuild.json`, re-run `check`, and re-open `<slug>_preview.png` with `read_file` until clean. Remove `<slug>_preview.png` ONLY if you want a tidy folder afterward — or keep it if helpful; **`<slug>.mcbuild.json`** and **`view_<slug>.bat`** are your final deliverables.
Explain briefly to the user:
- Final block count, Survival materials highlight (`materials`), and spatial QA status (`0 errors`, `0 leaks`).
- Double-click **`view_<slug>.bat`** to launch the 3D Studio in their browser (with **Orbit**, **Fly**, **First-Person Walk** (`Walk` + WASD + Space jump), **Live Hot-Reload**, Layer/Pass slider, and 1-click **Export Schematic** for `.litematic`, `.schem`, or `.nbt`).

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
    "main_hall": { "kind": "room", "from": [3, 1, 3], "to": ["3 + $wingW", 5, 11] }
  },
  "palettes": {
    "$wall": [{ "block": "stone_bricks", "weight": 70 }, { "block": "cracked_stone_bricks", "weight": 30 }],
    "$roof": "deepslate_tile_stairs"
  },
  "components": { "window_bay": { "size": [3, 3, 2], "ops": [] } },
  "passes": [{ "id": "p1", "ops": [] }]
}
```

### Expressions, Zones, Masks & Clearance (Universal v1.1 Power)
- **Arithmetic Expressions (`vars` & `Vec3Expr`/`IntExpr`):** Any `[x, y, z]` coordinate or `count`/`height`/`steps` may be a safe formula string using `$var` identifiers (`floor`, `ceil`, `round`, `abs`, `min`, `max`, `+ - * / %`), e.g. `["$wingW - 1", "$floorY + $wallH", "floor($d / 2)"]`. Zero `eval`.
- **`in_zone` Scoping:** `{ "op": "in_zone", "zone": "main_hall", "ops": [...] }` shifts coordinates inside `ops` relative to `zone.from` and automatically binds `$zw`, `$zh`, `$zd`, `$zcx`, `$zcz`.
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

### Redstone & Composition Ops
- `redstone_line`, `repeater`, `comparator`, `observer`, `piston`, `hopper_chain`, `water_stream`.
- `place` (`rotate`: `0|90|180|270`, `mirror`: `'x'|'z'`), `repeat`, `polar_repeat`, `mirror`, `replace`, `scatter`.

---

## Architecture & Redstone Golden Rules
1. **Hollow Plinths & Reachable Rooms:** Never fill a solid foundation slab above the lowest interior floor Y without carving or keeping `height: 1` for floor + `hollow: true` for raised stone plinths. Every interior door needs clear `1x2` standing space both outside and inside.
2. **Staircases Before/Through Floor Decks:** Place floor decks BEFORE `spiral_stairs`/`stairs_run`, or pass `floors: [y0, y1]` to `spiral_stairs` so stair headroom automatically carves clean stairwell openings and protects airspace via `protectClearance`.
3. **Unblocked Windows & Survival Lighting:** Keep air on the interior face of every `glass_pane` (never slap bookshelves directly over window panes) and illuminate every enclosed room/basement/attic with `lantern`, `torch`, `soul_lantern`, or lit candles so `darkClusters === 0`.
4. **Redstone Safety:** Keep `redstone_wire` runs `<= 15` blocks between repeaters/sources, keep `water`/`lava` strictly separated from `redstone_wire`/`repeater`/`comparator`/`redstone_torch`, and place adjacent `comparator` blocks beside 2-hopper Etho clocks.

---

## Other Useful CLI Tools
- `node "<MCBUILD_CLI>" materials <file.mcbuild.json|.litematic> [--json]` — Full Survival material list with stacks & shulker counts.
- `node "<MCBUILD_CLI>" import <file.litematic|.schem|.nbt> [-o out.mcbuild.json]` — Reverse-compile any existing Minecraft schematic into cuboid-compressed `.mcbuild.json`.
- `node "<MCBUILD_CLI>" view <file.mcbuild.json>` — Launch Studio with live `fs.watch` hot-reload (updates browser 3D view as you save edits!).
