---
name: mcbuild
description: >-
  Use whenever the user invokes /mcbuild or asks to design or build any Minecraft structure,
  house, castle, tower, organic statue, farm, item sorter, or redstone contraption. Writes a
  parametric .mcbuild.json blueprint, iterates with the built-in compiler, ASCII slice inspector,
  and physics/redstone linter, then generates a click-to-view .bat file that opens the build
  directly in the built-in 3D WebGL Viewer & .litematic Exporter.
---

# MCBuild — AI Minecraft Architect & Built-in 3D Studio (`/mcbuild`)

You design Minecraft Java Edition (`1.21.4`) structures and working technical farms as **parametric `.mcbuild.json` blueprints**, verify them iteratively through the skill's built-in compiler and ASCII cross-section inspector, and **always hand the user a double-clickable `.bat` launcher** in their working folder that opens their build straight into the built-in Browser 3D Viewer + `.litematic` / `.schem` / `.nbt` Exporter.

## 0. Built-in CLI & Viewer Resolution (Works From Any Folder)

Let `<skill-dir>` be the directory containing this `SKILL.md` file (for example `C:\Users\johnp\.gemini\config\skills\mcbuild`). The bundled zero-dependency engine and pre-built 3D Viewer live inside `<skill-dir>`:
- Engine CLI: `node "<skill-dir>/scripts/mcbuild.mjs"`
- Available commands (run inside the user's current working folder):
  - `node "<skill-dir>/scripts/mcbuild.mjs" inspect <file.mcbuild.json> [--slice-y 0,2,5] [--slice-z N] [--elevation]`
  - `node "<skill-dir>/scripts/mcbuild.mjs" blocks <search-query>`
  - `node "<skill-dir>/scripts/mcbuild.mjs" export <file.mcbuild.json> -o <out.litematic|out.schem|out.nbt> [--mc-version 1.21.4]`
  - `node "<skill-dir>/scripts/mcbuild.mjs" launcher <file.mcbuild.json> [-o view_<slug>.bat]`
  - `node "<skill-dir>/scripts/mcbuild.mjs" view [file.mcbuild.json]`

*(If working inside the `mcbuild-skill` source repo where `scripts/mcbuild.mjs` has not been built yet, run `npm run build:skill` once or replace `node "<skill-dir>/scripts/mcbuild.mjs"` with `npm run mcbuild --`.)*

---

## 1. Coordinate System & Core Rules

- **Right-handed Minecraft world coords:** `+X = East`, `-X = West`, `+Y = Up` (`y = 0` is ground level), `+Z = South`, `-Z = North`.
- **Bounding box `[0..sizeX-1, 0..sizeY-1, 0..sizeZ-1]`:** Size `meta.size` generously to include roof overhangs (`+1` each side) and exterior lanterns/foliage. Prefer **odd dimensions** (`9, 11, 13, 15, 17...`) for centered ridges, doors, and arches.
- **No floating/broken physics:** Doors, beds, double chests, repeaters, comparators, rails, crops, and wall torches MUST be properly supported. Always prefer semantic ops (`door`, `bed`, `double_chest`, `redstone_component`, `hopper_chain`, `water_stream`, `gable_roof`).

---

## 2. Mandatory Iterative Workflow + Automatic `.bat` Launcher

**NEVER emit a complex build blind in one unverified pass.** Build iteratively and verify with `inspect`:

### Pre-Flight Blueprint Plan (Think First)
1. **Mode & Grid:** `aesthetic`, `technical`, or `hybrid`; `meta.size: [W, H, D]`; `meta.front` (`"south"` recommended).
2. **Palette Hierarchy:** Primary (`60%`), Secondary (`25%`), Accent/Lighting (`15%`). Use weighted block lists in `palettes` (`$stone`, `$plaster`, `$roof`) for natural texture variation instead of flat single-block walls.
3. **Components:** Any repeated architectural bay (window bay, buttress) or farm module (1-wide sorter slice, crop cell) MUST live once in `components` and tile with `place` / `repeat` / `polar_repeat`.
4. **Causal Graph (for Farms / Redstone):** Trace item/mob/signal flow coordinate-by-coordinate inside the local component before writing ops.

### Cycles 1–5 — Write, Inspect ASCII Slices, Fix, Launch
- **Cycle 1 (`1_foundation_and_skeleton`):** Build ground plinth (`y=0..1`), timber/stone wireframe (`box mode="frame"`), floor plates, and main wing bounds.
  - Run: `node "<skill-dir>/scripts/mcbuild.mjs" inspect <build>.mcbuild.json --slice-y 0,2 --elevation`
- **Cycle 2 (`2_shell_and_roofs`):** Add recessed walls (`1` block inward from corner pillars), `gable_roof` / `hip_roof` / `cone` / `dome`, `arch` portals, chimneys, and interior `stairs_run` / `spiral_stairs`.
  - Run: `node "<skill-dir>/scripts/mcbuild.mjs" inspect <build>.mcbuild.json --slice-y 1,5,9 --elevation`
- **Cycle 3 (`3_mechanics_and_redstone` — Farms/Technical):** Author local `components` using `redstone_component`, `hopper_chain`, `water_stream`, `double_chest`, then tile via `repeat`.
  - Run: `node "<skill-dir>/scripts/mcbuild.mjs" inspect <build>.mcbuild.json --slice-z <sliceZ> --slice-x <sliceX> --slice-y 1,2,3`
  - Verify every hopper, observer, piston, comparator, repeater, and water containment wall aligns cleanly.
- **Cycle 4 (`4_facade_and_interior`):** Add `door`, window `glass_pane`, sill stairs (`half=top`), shutters (`trapdoor[open=true]`), flower boxes, `lantern[hanging=true]`, interior furniture (`bed`, `crafting_table`, `furnace`, `bookshelf`, labeled `sign`).
- **Cycle 5 (`5_weathering_and_qa`):** Add subtle moss/cracked weathering (`replace` with `chance: 0.2`) and exterior flora (`scatter`, `bezier_tube` trees).
  - Run final QA gate: `node "<skill-dir>/scripts/mcbuild.mjs" inspect <build>.mcbuild.json` -> MUST show **0 errors** and **0 unintended warnings**.
- **Cycle 6 (MANDATORY Deliverable — Click-to-View `.bat` Launcher):**
  1. Generate the Windows launcher inside the user's current working folder right beside `<build>.mcbuild.json`:
     ```bash
     node "<skill-dir>/scripts/mcbuild.mjs" launcher <build>.mcbuild.json
     ```
     This creates `view_<build>.bat` which launches the built-in Browser 3D Studio with `<build>.mcbuild.json` **already loaded** — no manual file upload needed!
  2. Optionally also export `.litematic` directly if requested (`node "<skill-dir>/scripts/mcbuild.mjs" export <build>.mcbuild.json -o <build>.litematic`).
  3. Tell the user the exact clickable path to `<build>.mcbuild.json` and `view_<build>.bat`, explaining that **double-clicking `view_<build>.bat` opens the live 3D render and 1-click `.litematic` / `.schem` / `.nbt` Export button in their browser.**

---

## 3. Architectural Excellence Playbook (Anti-Shoebox Rules)

1. **The 3-Layer Wall Depth Rule:** Never build flat 1-block walls!
   - **Outer Layer:** Structural corner pillars (`box mode="frame"`), horizontal belt courses between stories, buttresses, roof eaves (`overhang: 1` with upside-down soffit stairs), and window shutters (`trapdoor[open=true]`).
   - **Middle Layer:** Wall infill (`$plaster`, `$stone`) recessed 1 block inside the outer frame.
   - **Inner Layer:** Interior wood floors, ceiling beams, window reveals, and furniture.
2. **Foundation & Grounding:** Always anchor walls on a heavier stone plinth (`y=0..1`, e.g., `$cobble_mix` or `deepslate_bricks`) so timber/plaster never touches dirt directly.
3. **Roof Complexity:** On footprints wider than `11` blocks, break up long rooflines with a perpendicular cross-gable, dormer window, or stone chimney (`stone_bricks` + `campfire` + slab cap). For wizard towers, use `cone` with `"curve": 0.65` for an authentic concave spire.
4. **Lighting & Warmth:** Hang `lantern[hanging=true]` under solid beams/fences/arches, place `wall_torch` only against solid walls, and check that zero lanterns float over air.

---

## 4. Technical Farm & Redstone Engineering Playbook

### Golden Rule: Use Semantic Redstone Ops
Mojang's `DiodeBlock` (`repeater`, `comparator`) stores `facing` as the **INPUT** side (opposite signal direction!), whereas `observer` stores its **LENS** side, and `hopper`/`piston` store their **OUTPUT/PUSH** side. **Always use `redstone_component` and `hopper_chain` instead of raw `facing` strings:**

| Component | `redstone_component` Parameter | Compiled Mojang BlockState |
| :--- | :--- | :--- |
| **Repeater** | `signalDir: "north"` | `repeater[facing=south]` (input South -> outputs North!) |
| **Comparator** | `readsFrom: "north"` | `comparator[facing=north]` (reads North -> outputs South!) |
| **Observer** | `watches: "north"` | `observer[facing=north]` (lens North, pulse exits South!) |
| **Piston / Sticky** | `pushesTo: "north"` | `piston[facing=north]` (extends North) |
| **Dropper / Dispenser** | `firesTo: "down"` | `dropper[facing=down]` (ejects Down) |
| **Hopper** | `outputsTo: "west"` | `hopper[facing=west]` (or use `hopper_chain`!) |

### Proven Reference Pattern A: Overflow-Proof ImpulseSV Item Sorter Slice (`size: [1, 6, 7]`)
When tiled along `+X` (`step: [1, 0, 0]`) facing North (`-Z` = walkway, `+Z` = redstone back):
- `y=0`: `[0,0,2]` = `chest[facing=north]`; `[0,0,3..6]` = `stone_bricks`.
- `y=1`: `[0,1,2]` = `chest[facing=north]`; `[0,1,3]` = `redstone_wall_torch[facing=north]` (attached to `[0,1,4]`); `[0,1,4]` = `stone_bricks`; `[0,1,5]` = `repeater` (`signalDir: "north"`); `[0,1,6]` = `stone_bricks`.
- `y=2`: `[0,2,2]` = `chest[facing=north]`; `[0,2,1]` = optional `spruce_sign` (`facing: "north"`); `[0,2,3]` = `hopper` (`outputsTo: "north"` into chest, locked by torch below); `[0,2,4..5]` = `stone_bricks`; `[0,2,6]` = `redstone_wire`.
- `y=3`: `[0,3,3]` = filter `hopper[facing=south]` (41 filter items + 4 filler sticks); `[0,3,4]` = `comparator` (`readsFrom: "north"`); `[0,3,5]` = `redstone_wire`.
- Top bus (`y=4` local / `y=5` world): `hopper_chain` running above filter hoppers at `z=3` local (`z=5` world) into overflow chest!

### Proven Reference Pattern B: Zero-Loss Observer-Piston Sugarcane / Bamboo Bay (`size: [1, 6, 5]`)
- `y=0`: `[0,0,1]` = `packed_ice` (under water stream), `[0,0,2..4]` = solid base.
- `y=1`: `[0,1,2]` = `mud` (or `sand`/`grass_block`), `[0,1,3]` = `oak_stairs[facing=north,waterlogged=true]` (hydrates mud safely), `[0,1,4]` = solid casing.
- `y=2`: `[0,2,1]` = `water_stream` channel along `-X` / `+X`, `[0,2,2]` = `sugar_cane`, `[0,2,3..4]` = solid casing.
- `y=3`: `[0,3,3]` = `piston` (`pushesTo: "north"`), `[0,3,4]` = solid block.
- `y=4`: `[0,4,3]` = `observer` (`watches: "north"`), `[0,4,4]` = `redstone_wire`.
- `y=5`: `smooth_stone_slab[type=bottom]` spawn-proof roof + `glass` viewing front!

### Proven Reference Pattern C: Mob / Iron Farm Rules
- Water channels: `water_stream` max `length: 8` per source. Drop chutes `>= 2×2` or `3×3` so mobs never catch on corners.
- Collection: `hopper_chain` covered with `campfire` or `slab[type=bottom]`.
- Spawn-proofing: Cover non-spawning roofs with `_slab[type=bottom]`, `leaves`, or `carpet`.

---

## 5. Complete `.mcbuild.json` v1.0 Quick Reference

```json
{
  "version": "1.0",
  "meta": {
    "name": "Build Name",
    "author": "MCBuild Architect",
    "description": "Short summary",
    "style": "medieval",
    "mode": "aesthetic | technical | hybrid",
    "size": [21, 18, 21],
    "front": "south",
    "mcDataVersion": 4189
  },
  "palettes": {
    "$stone": [
      { "block": "stone_bricks", "weight": 60 },
      { "block": "mossy_stone_bricks", "weight": 25 },
      { "block": "cracked_stone_bricks", "weight": 15 }
    ],
    "$timber": "stripped_spruce_log"
  },
  "components": {
    "my_slice": { "size": [3, 6, 6], "ops": [ ... ] }
  },
  "passes": [
    { "id": "1_foundation", "description": "...", "ops": [ ... ] }
  ]
}
```

### Supported `op` Catalog
Optional on ALL ops: `"mask": "replace_all" | "only_air" | "only_solid" | { "only": ["air", "stone"] }`, `"seed": 123`.

- **Primitives:**
  - `set`: `{ "op": "set", "pos": [x,y,z], "block": BlockSpec }`
  - `points`: `{ "op": "points", "entries": [[x,y,z, BlockSpec], ...] }`
  - `box`: `{ "op": "box", "from": [x1,y1,z1], "to": [x2,y2,z2], "block": BlockSpec, "mode": "solid"|"hollow"|"walls"|"frame", "wallThickness": 1 }` *(Note: `frame` auto-aligns log `axis=x|y|z` along beams and pillars!)*
  - `plane`: `{ "op": "plane", "from": Vec3, "to": Vec3, "block": BlockSpec }`
  - `line`: `{ "op": "line", "from": Vec3, "to": Vec3, "block": BlockSpec, "radius": 0 }`
  - `cylinder`: `{ "op": "cylinder", "center": [cx,y0,cz], "radius": 5|[5,4], "height": 10, "axis": "y"|"x"|"z", "hollow": true, "thickness": 1, "block": BlockSpec }`
  - `sphere` / `dome`: `{ "op": "dome", "center": Vec3, "radius": 6|[6,5,6], "hollow": true, "thickness": 1.2, "hemisphere": "top"|"bottom"|"full", "block": BlockSpec }`
  - `cone` / `pyramid`: `{ "op": "cone", "baseCenter": Vec3, "radius": 6, "height": 10, "hollow": true, "curve": 0.65, "block": BlockSpec }` *(`curve < 1` = concave spire, `1` = linear, `> 1` = onion dome)*
  - `bezier_tube`: `{ "op": "bezier_tube", "points": [Vec3, Vec3, ...], "radiusStart": 1.5, "radiusEnd": 0.5, "block": BlockSpec }`
- **Architectural & Multi-Block:**
  - `gable_roof`: `{ "op": "gable_roof", "from": Vec3, "to": Vec3, "ridgeAxis": "x"|"z", "pitch": "normal"|"steep"|"shallow", "overhang": 1, "stairsBlock": BlockSpec, "slabBlock": BlockSpec, "gableWallBlock": BlockSpec, "soffitTrimBlock": BlockSpec }`
  - `hip_roof`: `{ "op": "hip_roof", "from": Vec3, "to": Vec3, "overhang": 1, "stairsBlock": BlockSpec, "slabBlock": BlockSpec }`
  - `arch`: `{ "op": "arch", "from": Vec3, "to": Vec3, "style": "round"|"pointed_gothic"|"segmental", "block": BlockSpec, "trimStairs": BlockSpec, "carveInterior": true }`
  - `stairs_run`: `{ "op": "stairs_run", "from": Vec3, "direction": HDir, "steps": 5, "width": 1, "stairsBlock": BlockSpec, "supportBlock": BlockSpec, "headroomClear": 3 }`
  - `spiral_stairs`: `{ "op": "spiral_stairs", "center": [cx,y0,cz], "height": 10, "radius": 2, "clockwise": true, "pillarBlock": BlockSpec, "stairsBlock": BlockSpec, "slabBlock": BlockSpec }`
  - `door`: `{ "op": "door", "pos": Vec3, "block": "spruce_door", "facing": HDir, "hinge": "left"|"right", "open": false }`
  - `bed`: `{ "op": "bed", "footPos": Vec3, "facing": HDir, "color": "red" }`
  - `double_chest`: `{ "op": "double_chest", "leftPos": Vec3, "facing": HDir, "trapped": false, "items": [{ "slot": 0, "id": "diamond", "count": 1 }] }`
  - `sign`: `{ "op": "sign", "pos": Vec3, "block": "oak_sign", "facing": HDir, "rotation": 0..15, "lines": ["Line 1", "Line 2"] }`
  - `container`: `{ "op": "container", "pos": Vec3, "block": "barrel", "facing": Dir6, "items": [...] }`
- **Redstone & Fluids:**
  - `redstone_component`: `{ "op": "redstone_component", "kind": "repeater"|"comparator"|"observer"|"piston"|"sticky_piston"|"dispenser"|"dropper"|"hopper"|"crafter"|"copper_bulb", "pos": Vec3, "signalDir"?, "delay"?, "locked"?, "readsFrom"?, "mode"?, "watches"?, "pushesTo"?, "firesTo"?, "outputsTo"?, "lit"? }`
  - `hopper_chain`: `{ "op": "hopper_chain", "path": [Vec3, ...], "into": Vec3 }`
  - `water_stream`: `{ "op": "water_stream", "source": Vec3, "direction": HDir, "length": 1..8, "channelBlock"?: BlockSpec }`
- **Composition & Detailing:**
  - `place`: `{ "op": "place", "component": "name", "at": Vec3, "rotate": 0|90|180|270, "mirror": "none"|"x"|"z" }`
  - `repeat`: `{ "op": "repeat", "count": [nx,ny,nz], "step": [dx,dy,dz], "component"?: "name", "at"?: Vec3, "rotate"?, "mirror"?, "template"?: BuildOp, "ops"?: BuildOp[] }`
  - `polar_repeat`: `{ "op": "polar_repeat", "component": "name", "center": Vec3, "radius": 4, "count": 4|8, "baseRotate": 0 }`
  - `mirror`: `{ "op": "mirror", "box": { "from": Vec3, "to": Vec3 }, "axis": "x"|"z", "planeCoord": 10 }`
  - `replace`: `{ "op": "replace", "from": Vec3, "to": Vec3, "target": "stone_bricks", "with": "$mossy", "chance": 0.2 }`
  - `scatter`: `{ "op": "scatter", "from": Vec3, "to": Vec3, "onTopOf": ["grass_block"], "block": "short_grass", "density": 0.3 }`

---

## 6. Compact Block Naming Grammar (1.21.4) + Lookup

To query exact IDs & valid blockstates at any time:
```bash
node "<skill-dir>/scripts/mcbuild.mjs" blocks copper
```

- **12 Woods (`oak`, `spruce`, `birch`, `jungle`, `acacia`, `dark_oak`, `mangrove`, `cherry`, `bamboo`, `crimson`, `warped`, `pale_oak`):**
  `{wood}_{planks, log, stripped_log, wood, stripped_wood, stairs, slab, fence, fence_gate, door, trapdoor, button, pressure_plate, sign, hanging_sign}` *(Exception: `bamboo_block` / `stripped_bamboo_block` instead of `log`; `crimson`/`warped` use `stem`/`hyphae`.)*
- **Stone Families (`cobblestone`, `mossy_cobblestone`, `stone`, `stone_brick`, `mossy_stone_brick`, `andesite`, `polished_andesite`, `diorite`, `polished_diorite`, `granite`, `polished_granite`, `cobbled_deepslate`, `polished_deepslate`, `deepslate_brick`, `deepslate_tile`, `tuff`, `polished_tuff`, `tuff_brick`, `brick`, `mud_brick`, `nether_brick`, `red_nether_brick`, `sandstone`, `red_sandstone`, `blackstone`, `polished_blackstone`, `polished_blackstone_brick`, `prismarine`, `prismarine_brick`, `dark_prismarine`, `end_stone_brick`, `quartz`, `smooth_quartz`, `purpur`):**
  Singular stem on `_stairs` / `_slab` / `_wall` vs plural full blocks (`stone_bricks` -> `stone_brick_stairs`).
- **16 Dye Colors (`white`, `orange`, `magenta`, `light_blue`, `yellow`, `lime`, `pink`, `gray`, `light_gray`, `cyan`, `purple`, `blue`, `brown`, `green`, `red`, `black`):**
  `{color}_{wool, carpet, terracotta, glazed_terracotta, concrete, concrete_powder, stained_glass, stained_glass_pane, bed, candle, banner, shulker_box}`.
- **Copper Oxidation:** Prefix with optional `waxed_` + optional `{exposed_, weathered_, oxidized_}` + `copper_block` / `cut_copper` / `cut_copper_stairs` / `cut_copper_slab` / `chiseled_copper` / `copper_grate` / `copper_bulb` / `copper_door` / `copper_trapdoor`.
- **Top Naming Traps (Normalizer also catches these automatically):** `short_grass` (not `grass`), `redstone_wire` (not `redstone_dust`), `bricks` (not `brick_block`), `stone_brick_stairs`, `oak_planks`, `oak_slab[type=top|bottom|double]` (uses `type`, not `half`), `wall_torch[facing=...]` (distinct from `torch`).
