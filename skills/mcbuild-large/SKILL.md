---
name: mcbuild-large
description: Use whenever the user invokes `/mcbuild-large` or asks to design or build a massive multi-building Minecraft complex (castles, palaces, citadels, medieval towns, estates, megabases, 100–500+ blocks wide up to 1024×384×1024). Orchestrates a 3-stage Masterplan -> Module Deep Build -> Stitch & Seam QA pipeline using `.mcassembly.json` + modular `.mcbuild.json` files, sparse compilation, wireframe/overview/focus PNG visual inspection, multi-region `.litematic` export, and Live SSE Hot-Reload 3D Studio.
---

# MCBuild Large (`/mcbuild-large`) — Mega-Scale Modular Minecraft Architect

When the user invokes `/mcbuild-large` or asks for a massive castle, palace, citadel, walled town, campus, or megabase (`100–500+` blocks wide, up to `1024 × 384 × 1024`), **do NOT cram the entire complex into one gigantic single-file `.mcbuild.json`**. Instead, orchestrate the **3-Stage Modular Assembly Pipeline** built around `<slug>.mcassembly.json` and reusable `modules/*.mcbuild.json` files compiled in a sparse `16×16×16` chunk world (`SparseChunkGrid`).

> **Scope rule:** Keep normal `/mcbuild` single-structure builds untouched. Only use `/mcbuild-large` and `.mcassembly.json` when designing multi-structure complexes or footprints exceeding ~96–128 blocks.

---

## Core Architecture & File Layout

Every large project lives cleanly in one dedicated folder:

```text
<project-dir>/
├── <slug>.mcassembly.json      # Masterplan: global palette, sitePasses terrains/roads/moats, modules + sockets, placements, connections
└── modules/
    ├── curtain_wall_bay.mcbuild.json
    ├── corner_tower.mcbuild.json
    ├── gatehouse.mcbuild.json
    └── royal_keep.mcbuild.json
```

Quick scaffolding helper:
```powershell
node "<skill-dir>/scripts/mcbuild.mjs" init-assembly "<project-dir>" --size 320x84x320 --name "Grand Citadel"
```

*(Locate `<skill-dir>` automatically: in Antigravity global installs it is `$env:USERPROFILE\.gemini\config\skills\mcbuild-large`; inside the repo it is the repo root.)*

> **Windows PowerShell 5.1 rule:** Never chain shell commands with `&&`. Always chain sequentially with `; if ($LASTEXITCODE -eq 0) { ... }` or check `$LASTEXITCODE`.

---

## The 3-Stage Context-Proof Workflow

### Stage 1: Masterplan & Socket Contract (`<slug>.mcassembly.json`)
1. Lock the architectural style (**read `<skill-dir>/aesthetics.md`**, or `skills/mcbuild/aesthetics.md` in the repo, for 60-30-10 undertone harmony, Parent+Child texturing, and verified 1.21.4 style palettes across the entire complex!), **shared global `palettes`**, **shared `vars`**, total bounding **`meta.size`** (up to `[1024, 384, 1024]`), world **`sitePasses`** (moats, bailey lawns, cobbled causeways, stone bridges, courtyard plazas, decorative trees/fountains), and every building's footprint **`at`** + **`rotate`** + **`sockets`** contract inside `<slug>.mcassembly.json`.
2. Scaffold clean module shells (or create minimal valid footprints first if massing first) and verify the spatial layout BEFORE spending tokens on micro-detail:
   ```powershell
   node "<skill-dir>/scripts/mcbuild.mjs" render "<project-dir>/<slug>.mcassembly.json" --wireframe -o "<project-dir>/_wireframe.png"
   ```
3. Visually inspect `_wireframe.png` via `read_file` to confirm court geometry, symmetry, setbacks, bridges, socket lines, and proportions.

### Stage 2: Module Deep Build & Solo QA (`modules/*.mcbuild.json`)
Design each unique module (`16–96` blocks) using the full `/mcbuild` v1.2 blueprint DSL (`box`, `cylinder`, `cone`, `arch`, `spiral_stairs` with `floors`, `gable_roof` / `hip_roof` / `compound_roof`, plus **unlimited-creativity interior ops**: `layers` visual 3D ASCII drawing, `place_in_zone` auto-rotating wall/corner/ceiling anchoring, `room_trim` surface finishing, and `mcbuild room-map` shell scanning!).

**CRITICAL rule against context rot:**
- **Default (`1–4` distinct modules): Sequential Single-Agent Loop.**
  Work on **one module at a time**. For furnished hero modules (keeps, halls, taverns, inns), run `mcbuild room-map "<project-dir>/modules/<name>.mcbuild.json"` after the shell to inspect exact room walls/windows/walkways, furnish using `layers` + `place_in_zone` + `room_trim`, then run:
  ```powershell
  node "<skill-dir>/scripts/mcbuild.mjs" check "<project-dir>/modules/<name>.mcbuild.json" --no-launcher
  ```
  Inspect BOTH `<name>_preview.png` and (when generated) `<name>_interiors.png` via `read_file`, fix every lint/visual issue to **0 errors, 0 warnings, 0 sky leaks** (and check `aesthetics.md` 3-plane depth, roof overhang, cohesive palette, and grounded plinth so modules aren't flat boxes), delete temp PNGs if desired, and move to the next module without re-reading finished modules.
- **Parallel Subagents (`>= 5` distinct large buildings):**
  Spawn independent subagents (`invoke_subagent`) in parallel, giving each subagent ONLY:
  1. Its target file path (`modules/<name>.mcbuild.json`) and exact `meta.size`,
  2. The shared `palettes` and `vars` table from `<slug>.mcassembly.json`,
  3. Its exact **Socket Contract** (`id`, local `pos`, `facing`, `width`, `height`, `kind`) and architectural brief,
  4. Instructions to run `mcbuild check --no-launcher`, inspect the rendered PNG with `read_file`, fix to 0 errors / 0 warnings, and reply with only a concise PASS report + material totals.

**Important Self-Contained Module Best Practices:**
- Keep each module **self-contained** (include its matching local `palettes` and `vars` cleanly inside the module JSON so standalone `mcbuild check modules/<name>.mcbuild.json` passes identically to assembly compilation; assembly overrides/merges `{ ...assembly.vars, ...module.vars }` and `{ ...assembly.palettes, ...module.palettes }`).
- Leave **`>= 1` block margin inside `meta.size`** on exterior door stoops and roof eaves/overhangs so `buildPasses` don't clip at the module border and doorway stoops stay inside bounds!
- Carve every connected `socket` passage (`1×2` or wider/taller, passable air / door / gate / carpet) **all the way to `pos`** so seams open cleanly into adjacent bays or courtyard steps.
- Light every enclosed room thoroughly (chandeliers, wall lanterns, floor torches) so `darkClusters === 0`.

### Stage 3: Stitch, Seam QA, Close-Ups & Launcher Delivery
1. Compile & lint the complete assembly + generate the overview PNG and Live SSE launcher:
   ```powershell
   node "<skill-dir>/scripts/mcbuild.mjs" check "<project-dir>/<slug>.mcassembly.json"
   ```
2. Visually inspect `<project-dir>/<slug>_preview.png` via `read_file` (6 panels: Hero Isometric Overview, North/South & East/West Elevations, Annotated Bird's-Eye Site Map with placement labels, Y-Cutaway Wing Layout, and Cross-Section).
3. Render and inspect high-resolution **Close-Up Focus Crops** on hero wings and tight junctions via `read_file`:
   ```powershell
   node "<skill-dir>/scripts/mcbuild.mjs" render "<project-dir>/<slug>.mcassembly.json" --focus royal_keep -o "<project-dir>/_focus_keep.png"
   ```
4. Fix any assembly-level issues reported by the seam linter:
   - `PLACEMENT_OUT_OF_BOUNDS`: shift `at` inward or expand `meta.size`.
   - `PLACEMENT_OVERLAP`: adjust `at`, set `mask: "only_air"`, or mark `overlapAllowed: true` when intentional.
   - `SOCKET_NOT_FOUND` / `SOCKET_MISMATCH`: align `at`, `rotate`, `mirror`, or socket `pos` (`horizDist <= maxGap + 1.5`, `dy <= 1`).
   - `SEAM_BLOCKED`: carve the socket doorway / wall-walk cleanly through both meeting module outer skins.
5. Verify **0 errors, 0 warnings, 0 sky leaks**. Remove scratch `_wireframe.png` / `_focus_*.png` files if temporary.
6. Export schematics on demand:
   ```powershell
   node "<skill-dir>/scripts/mcbuild.mjs" export "<project-dir>/<slug>.mcassembly.json" -o "<project-dir>/<slug>.litematic"
   node "<skill-dir>/scripts/mcbuild.mjs" export "<project-dir>/<slug>.mcassembly.json" -o "<project-dir>/<slug>.schem"
   ```
7. Tell the user how to open or double-click offline **`view_<slug>.html`** (or stitch with `python "<skill-dir>/stitch_to_html.py" "<project-dir>/<slug>.mcassembly.json"` in Python-only environments, or launch `python "<skill-dir>/launch_studio.py" "<project-dir>/<slug>.mcassembly.json"` for Live SSE Hot-Reload) to open the 3D Studio with:
   - **Atmospheric Shader Lighting Presets** (`Golden Hour`, `Daylight`, `Sunset`, `Moonlight`, `Overcast`, `Studio Flat`, plus PNG snapshot export),
   - **Wing Switcher & Walk Here** (snap orbit or enter First-Person Walk mode right inside any placed building or tower),
   - **Y-Slice & Live SSE Hot-Reload** (automatically watches both `<slug>.mcassembly.json` and `modules/*.mcbuild.json`),
   - **Multi-Region `.litematic` Export** (each named wing / wall segment exports as its own bounded Litematica sub-region — zero empty courtyard air bloat!).

---

## `.mcassembly.json` Schema Reference (`version: "1.0"`)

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
    "groundY": 8
  },
  "palettes": {
    "$wall": "minecraft:stone_bricks",
    "$trim": "minecraft:polished_andesite",
    "$roof": "minecraft:deepslate_tiles"
  },
  "sitePasses": [
    { "id": "moat_and_courtyard", "description": "World-space moat, lawns, roads, and courtyard", "ops": [] }
  ],
  "modules": {
    "curtain_wall": {
      "file": "modules/curtain_wall_bay.mcbuild.json",
      "sockets": [
        { "id": "west", "pos": [0, 8, 4], "facing": "west", "width": 3, "height": 4, "kind": "wall_walk" },
        { "id": "east", "pos": [23, 8, 4], "facing": "east", "width": 3, "height": 4, "kind": "wall_walk" }
      ]
    }
  },
  "placements": [
    {
      "id": "wall_south_west",
      "module": "curtain_wall",
      "at": [64, 8, 224],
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

### Exact Transform & Indexing Rules
- **Rotation (`0`, `90`, `180`, `270` clockwise looking down):**
  - `size = [sx, sy, sz]` becomes `[sz, sy, sx]` under `90` / `270`.
  - Local `[lx, ly, lz]` transforms via:
    - `0`: `[lx, ly, lz]`
    - `90`: `[sz - 1 - lz, ly, lx]`
    - `180`: `[sx - 1 - lx, ly, sz - 1 - lz]`
    - `270`: `[lz, ly, sx - 1 - lx]`
  - Mirroring (`"x"` or `"z"`) applies **after** rotation along the transformed box axes (`"x"` flips `x` across transformed width; `"z"` flips `z` across transformed depth).
- **Repeated Placements:** When `repeat.count` expands to `N > 1` total instances (`x` innermost, then `z`, then `y`), placement IDs become `<id>_0`, `<id>_1`, ..., `<id>_{N-1}`. Single placements keep exact `<id>`.
- **SiteTerrain Execution Order:** `sitePasses` (`{ id, description, ops }`) run **first** on `SparseChunkGrid`, then `placements` stamp on top (`mask: "replace_all"` or `"only_air"`), followed by cross-boundary `resolveSparseAutoStatesAtCoords` stitching fences, walls, panes, stairs, and redstone wires seamlessly across module seams!

---

## Module `.mcbuild.json` (`version: "1.1"`) Format & `ops` Quick Reference

Each `modules/<name>.mcbuild.json` uses the full **MCBuild DSL v1.1** schema (`meta.size` max `[256, 256, 256]`; every op below also works inside `.mcassembly.json` `sitePasses`):

```json
{
  "version": "1.1",
  "meta": { "name": "Keep Module", "author": "MCBuild Architect", "description": "...", "style": "medieval", "mode": "aesthetic", "size": [32, 24, 32], "front": "south", "mcDataVersion": 4189 },
  "vars": { "floorY": 1, "wallH": 5 },
  "zones": {
    "great_hall": {
      "kind": "room", "floorY": 1, "from": [2, 1, 2], "to": [29, 8, 29],
      "openings": [{ "id": "south_gate", "pos": [15, 1, 29], "facing": "south", "width": 3, "height": 4, "kind": "door", "connectsTo": "exterior" }]
    }
  },
  "palettes": { "$wall": "stone_bricks", "$trim": "polished_andesite", "$roof": "deepslate_tile_stairs" },
  "components": {},
  "passes": [{ "id": "1_shell", "description": "Structure and lighting", "ops": [] }]
}
```

- **Expressions & Scope:** Safe math strings (`"$var + 1"`, `floor/ceil/round/abs/min/max`) in coords/counts; `in_zone` (`clip: "interior"|"bounds"|"none"`, `protectShell: true`, `protectOpenings: true`) isolates room detailing & binds `$zw/$zh/$zd/$zcx/$zcz`; `mask` (`"only_air"`, `"only_solid"`, `"replace_all"`, `{ "except": [...] }`, `{ "only": [...] }`); `clearance` reserves stair/walkway air.
- **Primitives:** `set`, `points`, `box` (`solid|hollow|walls|frame`), `plane`, `line`, `cylinder`, `sphere`, `dome`, `cone`/`pyramid`, `bezier_tube`.
- **Architecture & Interiors:** `compound_roof`, `gable_roof`, `hip_roof`, `arch`, `stairs_run`, `spiral_stairs` (`floors: [...]`), `door`, `bed`, `double_chest`, `sign`, `container`.
- **Redstone & Composition:** `redstone_component` (`kind`: `repeater|comparator|observer|piston|sticky_piston|dispenser|dropper|hopper|crafter|copper_bulb`), `"redstone_wire"` via `set`/`line`/`box`, `hopper_chain`, `water_stream`, `place`, `repeat`, `polar_repeat`, `mirror`, `replace`, `scatter`.

---

## Complete CLI Command Reference

```powershell
# Scaffold a project workspace
node "<skill-dir>/scripts/mcbuild.mjs" init-assembly <project-dir> --size 320x84x320 --name "Name"

# Compile, lint modules + seams, render 6-panel overview PNG, and generate view_<slug>.html
node "<skill-dir>/scripts/mcbuild.mjs" check <file.mcassembly.json> [--no-render] [--no-launcher] [--png out.png]

# Optional eye-level perspective shots into any courtyard/hall (when requested)
node "<skill-dir>/scripts/mcbuild.mjs" snap <file.mcassembly.json> --shot "pos=x,y,z dir=north" --out-dir snaps

# Stage 1 wireframe massing or Stage 3 close-up crop
node "<skill-dir>/scripts/mcbuild.mjs" render <file.mcassembly.json> --wireframe -o wireframe.png
node "<skill-dir>/scripts/mcbuild.mjs" render <file.mcassembly.json> --focus <placementId|x0,y0,z0,x1,y1,z1> -o focus.png

# Full BOM across entire mega-build
node "<skill-dir>/scripts/mcbuild.mjs" materials <file.mcassembly.json> [--json]

# Export multi-region .litematic or cropped Sponge .schem
node "<skill-dir>/scripts/mcbuild.mjs" export <file.mcassembly.json> -o <out.litematic|out.schem>

# Launch 3D Studio with Live SSE Hot-Reload watching assembly + modules/
node "<skill-dir>/scripts/mcbuild.mjs" view <file.mcassembly.json> [--port 4173] [--no-open]
```
