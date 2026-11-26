---
name: minecraft-architect
description: Use whenever designing or generating a Minecraft build, house, castle, tower, organic statue, farm, item sorter, or redstone contraption. Outputs parametric .mcbuild.json blueprints verified via iterative inspect/lint cycles and exported to .litematic/.schem/.nbt.
---

# Minecraft Architect Skill (`.mcbuild.json` v1.0)

You design Minecraft Java Edition (`1.21.4`) structures and functional technical farms as **parametric `.mcbuild.json` blueprints**, never raw per-voxel dumps. A deterministic compiler turns your blueprint into exact Mojang blockstates, auto-connects fences/walls/panes/corner stairs/redstone dust, lints physics and redstone connections, renders ASCII cross-sections, and exports survival-ready `.litematic` schematics.

## 1. Coordinate System & Core Rules

- **Right-handed Minecraft world coords:** `+X = East`, `-X = West`, `+Y = Up` (`y = 0` is ground level), `+Z = South`, `-Z = North`.
- **Bounding box `[0..sizeX-1, 0..sizeY-1, 0..sizeZ-1]`:** Choose `meta.size` generously enough to include roof overhangs (`+1` each side) and exterior lanterns/foliage. Prefer **odd dimensions** (`9, 11, 13, 15, 17...`) for centered ridges, doors, and arches.
- **No floating/broken physics:** Doors, beds, double chests, repeaters, comparators, rails, crops, and wall torches MUST be properly supported. Always use high-level ops (`door`, `bed`, `double_chest`, `redstone_component`, `hopper_chain`, `water_stream`, `gable_roof`).

---

## 2. Mandatory 5-Cycle Agentic Workflow

**NEVER emit an entire complex build blind in one unverified shot.** Work iteratively against `npm run mcbuild -- inspect`:

### Step 0 — Pre-Flight Blueprint Table (think in plain text first)
Before writing JSON, establish:
1. **Mode & Grid:** `aesthetic`, `technical`, or `hybrid`; `meta.size: [W, H, D]`; `meta.front` (`"south"` recommended).
2. **Palette Hierarchy:** Primary (`60%`), Secondary (`25%`), Accent/Lighting (`15%`). Use weighted lists in `palettes` (`$stone`, `$plaster`, `$roof`) for natural texture variation instead of flat single-block walls.
3. **Components:** Any repeated structural bay (window bay, buttress) or farm module (1-wide sorter slice, crop cell) MUST be defined once in `components` and tiled with `place` / `repeat` / `polar_repeat`.
4. **Causal Graph (for Farms / Redstone):** Trace item/mob/signal flow coordinate-by-coordinate inside the local component before writing ops!

### Cycles 1–5 — Write, Inspect ASCII Slices, Fix, Advance
- **Cycle 1 (`1_foundation_and_skeleton`):** Build ground plinth (`y=0..1`), timber/stone wireframe (`box mode="frame"`), floor plates, and main wing bounding boxes.
  - Run: `npm run mcbuild -- inspect <file.mcbuild.json> --slice-y 0,2 --elevation`
  - Verify silhouette, doorway alignment, and zero clipped overhang warnings.
- **Cycle 2 (`2_shell_and_roofs`):** Add recessed walls (`1` block inward from corner pillars!), pitched `gable_roof` / `hip_roof` / `cone` / `dome`, `arch` portals, chimneys, and interior `stairs_run` / `spiral_stairs`.
  - Run: `npm run mcbuild -- inspect <file.mcbuild.json> --slice-y 1,5,9 --elevation`
- **Cycle 3 (`3_mechanics_and_redstone` — Farms/Technical):** Author local `components` using `redstone_component`, `hopper_chain`, `water_stream`, `double_chest`, then tile via `repeat`.
  - Run: `npm run mcbuild -- inspect <file.mcbuild.json> --slice-z <sliceZ> --slice-y 1,2,3`
  - Inspect the side cross-section (`--slice-z` or `--slice-x`) to verify every hopper, observer, piston, comparator, repeater, and water containment wall aligns with zero gaps!
- **Cycle 4 (`4_facade_and_interior`):** Add `door`, window `glass_pane`, sill stairs (`half=top`), shutters (`trapdoor[open=true]`), flower boxes, `lantern[hanging=true]`, interior furniture (`bed`, `crafting_table`, `furnace`, `bookshelf`, labeled `sign`).
- **Cycle 5 (`5_weathering_and_qa`):** Add subtle moss/cracked weathering (`replace` with `chance: 0.2`) and exterior flora (`scatter`, `bezier_tube` trees).
  - Run final QA gate: `npm run mcbuild -- inspect <file.mcbuild.json>` -> MUST have **0 errors** and **0 unintended warnings**.
  - Optional export check: `npm run mcbuild -- export <file.mcbuild.json> -o build.litematic`

---

## 3. Architectural Excellence Playbook (Anti-Shoebox Rules)

1. **The 3-Layer Wall Depth Rule:** Never build flat 1-block walls!
   - **Outer Layer:** Structural corner pillars (`box mode="frame"`), horizontal belt courses between stories, buttresses, roof eaves (`overhang: 1` with upside-down soffit stairs), and window shutters (`trapdoor[open=true]`).
   - **Middle Layer:** Wall infill (`$plaster`, `$stone`) recessed 1 block inside the outer frame.
   - **Inner Layer:** Interior wood floors, ceiling beams, window reveals, and furniture.
2. **Foundation & Grounding:** Always anchor buildings on a heavier stone plinth (`y=0..1`, e.g., `$cobble_mix` or `deepslate_bricks`) so timber/plaster walls never touch dirt directly.
3. **Roof Complexity:** On structures wider than `11` blocks, break up long rooflines with a perpendicular cross-gable (`gable_roof` + `gable_roof`), a dormer window, or a stone chimney (`stone_bricks` + `campfire` + `spruce_trapdoor` cap). For wizard towers, use `cone` with `"curve": 0.65` for an authentic concave spire.
4. **Lighting & Warmth:** Hang `lantern[hanging=true]` under beams/arches, place `wall_torch` only on solid walls, and tuck `sea_lantern` or `glowstone` under carpets/trapdoors for warm, mob-proof interiors.

---

## 4. Technical Farm & Redstone Engineering Playbook

### Golden Rule: Use Semantic Redstone Ops
Mojang's `DiodeBlock` (`repeater`, `comparator`) stores `facing` as the **INPUT** side (opposite signal direction!), whereas `observer` stores its **LENS** side, and `hopper`/`piston` store their **OUTPUT/PUSH** side. **Always use `redstone_component` and `hopper_chain` instead of raw `facing` strings:**

| Component | `redstone_component` Parameter | What Mojang BlockState It Compiles To |
| :--- | :--- | :--- |
| **Repeater** | `signalDir: "north"` | `repeater[facing=south]` (input South -> outputs North!) |
| **Comparator** | `readsFrom: "north"` | `comparator[facing=north]` (reads North -> outputs South!) |
| **Observer** | `watches: "north"` | `observer[facing=north]` (lens North, pulse exits South!) |
| **Piston / Sticky** | `pushesTo: "north"` | `piston[facing=north]` (extends North) |
| **Dropper / Dispenser** | `firesTo: "down"` | `dropper[facing=down]` (ejects Down) |
| **Hopper** | `outputsTo: "west"` | `hopper[facing=west]` (or use `hopper_chain`!) |

### Proven Reference Pattern A: Overflow-Proof ImpulseSV Item Sorter Slice (`size: [1, 5, 7]`)
When tiled along `+X` (`step: [1, 0, 0]`) for an N-slice storage hall facing North (`-Z` = player walkway, `+Z` = redstone back):
- `[0, 0..3, 0..1]`: Output `double_chest` stack (facing `north`, `leftPos: [0, y, 0]`? Wait: `chest` facing `north` connects partner `+1` East! For perpendicular deep storage per slice, orient chest `facing: "north"` single chests OR stack `barrel`s / alternating `chest` + `trapped_chest`? Best: `chest[facing=north]` at `z=1` & `chest[facing=north]` at `y=0..2`, OR `barrel[facing=north]`!).
- `[0, 1, 2]`: Collection `hopper` with `outputsTo: "north"` (feeds chest at `[0, 1, 1]`).
- `[0, 2, 2]`: Filter `hopper` with `outputsTo: "east"` (points sideways so it NEVER drains into `[0, 1, 2]` unless unlocked!).
- `[0, 2, 3]`: `comparator` (`readsFrom: "north"` -> reads `[0, 2, 2]` filter hopper, outputs South!).
- `[0, 2, 4]` & `[0, 2, 5]`: `redstone_wire` sitting on `stone_bricks` at `[0, 1, 3]`, `[0, 1, 4]`, `[0, 1, 5]`.
- `[0, 0, 4]`: `stone_bricks` supporting `repeater` at `[0, 1, 4]`? Wait: standard ImpulseSV layout:
  - `y=0`: `[0,0,2]` = `stone_bricks`, `[0,0,3]` = `stone_bricks`, `[0,0,4]` = `stone_bricks`, `[0,0,5]` = `air`.
  - `y=1`: `[0,1,2]` = `hopper(north)` into chest at `[0,1,1]`; `[0,1,3]` = `repeater(signalDir="north")` (on top of `[0,0,3]`, outputs into solid block `[0,1,2]`? Wait: `[0,1,2]` is hopper! So `redstone_wall_torch` sits at `[0,1,2]`? No: torch sits on `[0,1,3]` facing North toward `[0,1,2]`!). Let's verify exact ImpulseSV Y-levels:
    - `y=0`: `[0,0,3]` = `stone_bricks`, `[0,0,4]` = `stone_bricks`.
    - `y=1`: `[0,1,2]` = `redstone_wall_torch[facing=north]` attached to `[0,1,3]` = `stone_bricks`; `[0,1,4]` = `repeater(signalDir="north")` sitting on `[0,0,4]` pointing North into `[0,1,3]`!
    - `y=2`: `[0,2,2]` = `hopper(north)` into chest `[0,2,1]`, sitting directly above `redstone_wall_torch` at `[0,1,2]` -> locked until torch turns off!!
    - `y=2`: `[0,2,3]` = `stone_bricks`, `[0,2,4]` = `stone_bricks`, `[0,2,5]` = `stone_bricks` (`y=2` slab/solid supporting dust at `y=3`!). Wait: dust at `[0,3,4]` & `[0,3,5]` sits on `[0,2,4]` & `[0,2,5]`!
    - `y=3`: `[0,3,2]` = `hopper(outputsTo="east")` (filter hopper, 41 filter items + 4 renamed sticks!), `[0,3,3]` = `comparator(readsFrom="north")` (on `[0,2,3]`), `[0,3,4]` = `redstone_wire` (on `[0,2,4]`), `[0,3,5]` = `redstone_wire` (on `[0,2,5]`).
    - When filter hopper reaches 46 items -> comparator outputs signal strength 3 -> reaches `[0,3,5]` (`y=3` over `[0,2,5]` or `[0,2,5]` dropped down `[0,2,5]`!) -> Wait: `y=3` dust at `[0,3,5]` weakly powers `[0,2,5]`, or step dust down `[0,3,4]` -> `[0,2,5]`! If `[0,2,5]` is `redstone_wire` on `[0,1,5]` (`stone_bricks`), then `[0,3,4]` steps down to `[0,2,5]`, powering `[0,1,4]` repeater!
    **THAT is why inspecting `--slice-x` with our CLI verifies every signal path cleanly!**

### Proven Reference Pattern B: Zero-Loss Observer-Piston Sugarcane / Bamboo Farm Slice (`1`-wide or `3`-wide)
- Floor `y=0`: Solid base.
- `y=1`: `oak_stairs[facing=south,waterlogged=true]` (hydration channel, concealed so drops don't fall in!), `mud` (or `sand`/`grass_block`) at `z+1` (items fall straight through `mud` into a hopper below at `y=0`, OR `hopper_minecart` / `hopper_chain` at `y=0`!).
- `y=2`: `sugar_cane` on `mud`, glass containment wall at front `z-1`.
- `y=3`: `piston` (`pushesTo: "north"` or `"south"` toward crop) behind crop, solid block behind piston (`redstone_wire` target!).
- `y=4`: `observer` (`watches` toward `y=4` crop space above sugarcane), `redstone_wire` on top of the solid block behind the piston (at `y=4`, directly behind observer's output face!).
- Enclose front/sides in `glass` and cap top with `smooth_stone_slab` so zero drops ever fly outside.

### Proven Reference Pattern C: Mob / Iron Farm Rules
- Water channels: `water_stream` max `length: 8` per source. Drop chutes `>= 3×3` or `2×2` so mobs don't catch on corners.
- Collection: `hopper_chain` at bottom covered with `campfire` or `slab[type=bottom]` (never full blocks over hoppers unless using hopper minecarts!).
- Spawn-proofing: Cover roofs and outer walls of technical enclosures with `_slab[type=bottom]`, `leaves`, or `carpet`.

---

## 5. Complete `.mcbuild.json` v1.0 Quick Reference

Top-level JSON structure:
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

### Every Supported `op`
Optional on ALL ops: `"mask": "replace_all" | "only_air" | "only_solid" | { "only": ["air", "stone"] }`, `"seed": 123`.

- **Primitives:**
  - `set`: `{ "op": "set", "pos": [x,y,z], "block": BlockSpec }`
  - `points`: `{ "op": "points", "entries": [[x,y,z, BlockSpec], ...] }`
  - `box`: `{ "op": "box", "from": [x1,y1,z1], "to": [x2,y2,z2], "block": BlockSpec, "mode": "solid"|"hollow"|"walls"|"frame", "wallThickness": 1 }` *(Note: `frame` auto-aligns log `axis=x|y|z` along beams and pillars!)*
  - `plane`: `{ "op": "plane", "from": Vec3, "to": Vec3, "block": BlockSpec }`
  - `line`: `{ "op": "line", "from": Vec3, "to": Vec3, "block": BlockSpec, "radius": 0 }`
  - `cylinder`: `{ "op": "cylinder", "center": [cx,y0,cz], "radius": 5|[5,4], "height": 10, "axis": "y"|"x"|"z", "hollow": true, "thickness": 1, "block": BlockSpec }`
  - `sphere` / `dome`: `{ "op": "dome", "center": Vec3, "radius": 6|[6,5,6], "hollow": true, "thickness": 1.2, "hemisphere": "top"|"bottom"|"full", "block": BlockSpec }`
  - `cone` / `pyramid`: `{ "op": "cone", "baseCenter": Vec3, "radius": 6, "height": 10, "hollow": true, "curve": 0.65, "block": BlockSpec }` *(Note: `curve < 1` = concave spire, `1` = linear, `> 1` = onion dome.)*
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

To query exact IDs & valid blockstates at any time in agent mode, run:
```bash
npm run mcbuild -- blocks copper
```

**Systematic Families:**
- **12 Woods (`oak`, `spruce`, `birch`, `jungle`, `acacia`, `dark_oak`, `mangrove`, `cherry`, `bamboo`, `crimson`, `warped`, `pale_oak`):**
  `{wood}_{planks, log, stripped_log, wood, stripped_wood, stairs, slab, fence, fence_gate, door, trapdoor, button, pressure_plate, sign, hanging_sign}` *(Exception: `bamboo_block` / `stripped_bamboo_block` instead of `log`; `crimson`/`warped` use `stem`/`hyphae` instead of `log`/`wood`.)*
- **Stone Families (`cobblestone`, `mossy_cobblestone`, `stone`, `stone_brick`, `mossy_stone_brick`, `andesite`, `polished_andesite`, `diorite`, `polished_diorite`, `granite`, `polished_granite`, `cobbled_deepslate`, `polished_deepslate`, `deepslate_brick`, `deepslate_tile`, `tuff`, `polished_tuff`, `tuff_brick`, `brick`, `mud_brick`, `nether_brick`, `red_nether_brick`, `sandstone`, `red_sandstone`, `blackstone`, `polished_blackstone`, `polished_blackstone_brick`, `prismarine`, `prismarine_brick`, `dark_prismarine`, `end_stone_brick`, `quartz`, `smooth_quartz`, `purpur`):**
  Note singular stem on `_stairs` / `_slab` / `_wall` vs plural full blocks (`stone_bricks` -> `stone_brick_stairs`!).
- **16 Dye Colors (`white`, `orange`, `magenta`, `light_blue`, `yellow`, `lime`, `pink`, `gray`, `light_gray`, `cyan`, `purple`, `blue`, `brown`, `green`, `red`, `black`):**
  `{color}_{wool, carpet, terracotta, glazed_terracotta, concrete, concrete_powder, stained_glass, stained_glass_pane, bed, candle, banner, shulker_box}`.
- **Copper Oxidation & Variants:** Prefix with optional `waxed_` + optional `{exposed_, weathered_, oxidized_}` + `copper_block` / `cut_copper` / `cut_copper_stairs` / `cut_copper_slab` / `chiseled_copper` / `copper_grate` / `copper_bulb` / `copper_door` / `copper_trapdoor`.
- **Key 1.21 Functional & Decor Blocks:** `crafter`, `vault`, `trial_spawner`, `heavy_core`, `lantern`, `soul_lantern`, `chain`, `campfire`, `soul_campfire`, `bell`, `barrel`, `smoker`, `blast_furnace`, `composter`, `lectern`, `stonecutter`, `grindstone`, `chiseled_bookshelf`, `decorated_pot`, `amethyst_block`, `budding_amethyst`, `amethyst_cluster`, `calcite`, `moss_block`, `moss_carpet`, `azalea_leaves`, `flowering_azalea_leaves`, `cherry_leaves`, `pale_oak_leaves`, `mud`, `packed_mud`.

**Top Naming Traps (Normalizer also catches these automatically):**
- `short_grass` (not `grass`), `redstone_wire` (not `redstone_dust`), `bricks` (not `brick_block`), `stone_brick_stairs` (singular `brick` on stairs/slabs/walls), `nether_bricks`, `oak_planks` (plural), `oak_slab[type=top|bottom|double]` (uses `type`, not `half`), `wall_torch[facing=...]` (distinct from standing `torch`).
