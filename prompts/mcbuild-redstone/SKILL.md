---
name: mcbuild-redstone-standalone
description: All-in-one self-contained Minecraft Java 1.21.4 Redstone & Working Farms skill for VM/sandbox AI agents. Clones torzodmc/mcbuild-skill, engineers authentic redstone circuits, mob farms, iron golem farms, sheep wool farms, ImpulseSV item sorters, 45-degree sloped railways with minecart mob boarding, bubble-column elevators, and piston contraptions in DSL v1.2 (`blockEntities`, `simulation`, `rail_track`), verifies live loot output via `mcbuild check` + `mcbuild sim`, and outputs a clickable offline WebGL 2 `view_<slug>.html` with playable 20 TPS simulation, clickable switches, and container inspectors.
---

# MCBuild Redstone & Working Farms — All-in-One Standalone Skill (`Java 1.21.4` / DSL `v1.2`)

Upload this single file as a **Skill** (or paste as a system prompt) into any AI running inside a **VM / sandbox** (or plain web chat). **Everything is embedded inside this one file** — repo cloning setup, live simulation verification workflow (`mcbuild check` + `mcbuild sim`), complete `.mcbuild.json` v1.2 redstone/container/rail/simulation DSL schema, and the full Java 1.21.4 Redstone & Farm Engineering Bible.

> **Architecture / Single Buildings:** Use `prompts/mcbuild/SKILL.md`. **Mega-Scale Complexes (100–500+ blocks):** Use `prompts/mcbuild-large/SKILL.md`.

---

## Step 0: Clone & Bootstrap MCBuild Inside Your VM / Sandbox

Run this once at the start of a session:
```bash
if [ -d "mcbuild-skill/.git" ]; then
  git -C mcbuild-skill pull --ff-only
else
  git clone https://github.com/torzodmc/mcbuild-skill.git
fi
```
*(Windows PowerShell 5.1: NEVER use `&&`; chain native commands with `; if ($LASTEXITCODE -eq 0) { ... }`.)*

### Path A — Full CLI, Redstone/Physics Linter, Live Headless Simulator (`mcbuild sim`) & Offline WebGL 2 Viewer *(Recommended if Node.js 20+ is available)*
```bash
cd mcbuild-skill
npm install
npm run build:skill
cd ..
```
This builds `mcbuild-skill/scripts/mcbuild.mjs` (DSL v1.2 compiler, Redstone/Physics/Spatial linter, **20 TPS Java 1.21.4 Simulation Engine (`mcbuild sim`)**, 6-panel PNG renderer, `.litematic`/`.schem`/`.nbt` exporter) and `tools/standalone-template.html` (offline clickable WebGL 2 3D Studio with **playable 20 TPS simulation**, **3D mobs/minecarts/dropped items**, **clickable levers/buttons/doors**, and **live chest/hopper inventory inspectors**!).

### Path B — Instant Python-Only Mode *(Zero Node.js / zero `npm install` needed!)*
```bash
python3 mcbuild-skill/tools/stitch_to_html.py "<slug>.mcbuild.json"
```
This **validates & compiles the full v1.2 blueprint first** (schema, `simulation`, `blockEntities`, `rail_track`, `redstone_component`, `$var` expressions, `$palette` / `component` references, and all Minecraft 1.21.4 block IDs & properties).
- **If ANY compilation error exists**, `stitch_to_html.py` **writes NO HTML file**, prints the exact errors to stderr, and exits with code `1` — fix the JSON and re-run until it succeeds!
- **When validation passes**, it outputs the standalone clickable offline **`view_<slug>.html`** (with full live 20 TPS WebGL 2 simulation right inside the browser HTML file!).

### Path C — Offline / No-Shell Fallback
Output **one** complete valid `.mcbuild.json` (`version: "1.2"`) with `blockEntities` and `simulation` configured, and give the user the 1-line command to generate the live interactive HTML viewer locally:
`python tools/stitch_to_html.py <slug>.mcbuild.json` (from `https://github.com/torzodmc/mcbuild-skill`).

---

## Step 1: Mandatory Build, Live Simulation & Visual QA Workflow

1. **Design Mechanics First (Java 1.21.4 Exact Rules — Section 3 Below):**
   - Set `"version": "1.2"` and `"mode": "technical"` (or `"hybrid"` if housed inside a watertight building).
   - Always include top-level **`blockEntities`** (container inventories, renamed filter sticks, shears in dispensers, spawner mobs, crafter disabled slots) and top-level **`simulation`** (`autoStart: true`, `spawners`, initial `entities`, and `triggers`) so the user sees the farm/machine working live immediately!
   - In Path A, check exact 1.21.4 block IDs via `node mcbuild-skill/scripts/mcbuild.mjs blocks <query>`.

2. **Compile, Lint & Render Preview (`mcbuild check`):**
   - **Path A:**
     ```bash
     node mcbuild-skill/scripts/mcbuild.mjs check <slug>.mcbuild.json
     ```
     Ensures `0 errors` and `0 warnings`, renders `<slug>_preview.png`, and generates offline **`view_<slug>.html`** (zero `.bat` files!).
   - **Path B:**
     ```bash
     python3 mcbuild-skill/tools/stitch_to_html.py <slug>.mcbuild.json
     ```

3. **Empirically Prove the Farm / Redstone Works (`mcbuild sim` — Path A MANDATORY!):**
   ```bash
   node mcbuild-skill/scripts/mcbuild.mjs sim <slug>.mcbuild.json --ticks 450 --inspect <chestX>,<chestY>,<chestZ>
   ```
   Use `--trigger <id>` to test switches/injections and `--inspect x,y,z` to verify exact container slot contents, comparator signal (`0–15`), and redstone strong/weak power!
   - **Iterate until `mcbuild sim` proves real items arrive in output chests, filters never drain, minecarts climb 45° slopes cleanly, and zero lint errors remain!**

4. **Visual Inspection & Delivery:**
   - Open `<slug>_preview.png` (Path A) to verify sloped rails, fluid containment, glass sightlines, and wiring.
   - Optional schematic export: `node mcbuild-skill/scripts/mcbuild.mjs export <slug>.mcbuild.json -o <slug>.litematic` (preserves 1.21.4 container `Items`, `customName`, `disabled_slots`, and `SpawnData`!).
   - Deliver **`<slug>.mcbuild.json`** and **`view_<slug>.html`** — tell the user to double-click `view_<slug>.html` offline to watch the **live 20 TPS 3D simulation**, click levers/buttons/doors to toggle them, click chests/hoppers/minecarts/mobs to inspect live inventories & HP, or click **Run / +1t / Speed / Spawn** in the top-left Sim bar!

---

## Step 2: Complete `.mcbuild.json` (`version: "1.2"`) Redstone & Simulation Schema

```json
{
  "version": "1.2",
  "meta": {
    "name": "Working Farm or Redstone Machine",
    "author": "MCBuild Architect",
    "description": "Concise mechanical summary.",
    "style": "technical_farm",
    "mode": "technical",
    "size": [18, 13, 15],
    "front": "north",
    "mcDataVersion": 4189
  },
  "vars": { "groundY": 0 },
  "palettes": { "$base": "polished_deepslate", "$wall": "stone_bricks" },
  "components": { "slice": { "size": [1, 6, 8], "ops": [] } },
  "passes": [{ "id": "1_structure", "description": "...", "ops": [] }],
  "blockEntities": [
    {
      "pos": [3, 4, 5],
      "items": [
        { "slot": 0, "item": "iron_ingot", "count": 41 },
        { "slot": 1, "item": "stick", "count": 1, "customName": "Filter" }
      ],
      "spawnerMob": "zombie",
      "crafterDisabledSlots": [0, 2, 6, 8]
    }
  ],
  "simulation": {
    "enabled": true,
    "autoStart": true,
    "tickRate": 20,
    "randomTickSpeed": 60,
    "mobGriefing": true,
    "dayTime": 6000,
    "dimension": "overworld",
    "maxEntities": 120,
    "spawners": [
      {
        "id": "golem_spawner",
        "type": "villager_golem",
        "mob": "iron_golem",
        "from": [4, 7, 6], "to": [9, 7, 8],
        "intervalTicks": 100, "count": 1, "maxNearby": 3, "enabled": true
      }
    ],
    "entities": [
      { "type": "villager", "pos": [6.5, 2, 6.5], "facing": "east" },
      { "type": "zombie", "pos": [9.5, 2.06, 7.5], "inMinecart": true, "nameTag": "Scarecrow" },
      { "type": "minecart", "pos": [2.5, 1.06, 3.5], "velocity": [0.3, 0, 0] },
      { "type": "hopper_minecart", "pos": [3.5, 2.06, 5.5], "velocity": [0.22, 0, 0] },
      { "type": "sheep", "pos": [4.5, 4, 5.5], "woolColor": "white", "sheared": true }
    ],
    "triggers": [
      { "id": "toggle", "label": "Toggle Lever", "action": "toggle_lever", "pos": [3, 2, 10] },
      { "id": "pulse", "label": "Fire Piston", "action": "pulse_button", "pos": [9, 2, 10] },
      { "id": "inject", "label": "Inject Loot", "action": "inject_items", "pos": [2, 6, 5], "items": [{ "item": "iron_ingot", "count": 12 }] },
      { "id": "grow", "label": "Grow Crops", "action": "grow_crops" },
      { "id": "spawn", "label": "Spawn Wave", "action": "trigger_spawner", "spawnerId": "golem_spawner" }
    ]
  }
}
```

### Key Build Ops
- Primitives: `set`, `points`, `box` (`mode: "solid"|"hollow"|"walls"|"frame"`), `plane`, `line`, `cylinder`, `sphere`, `dome`, `cone`, `pyramid`, `bezier_tube`, `replace`, `scatter`, `place`, `repeat`, `polar_repeat`, `mirror`, `in_zone`, `clearance`.
- Architecture: `door`, `bed`, `double_chest` (`leftPos`, `facing`, `trapped?`, `items?`), `sign`, `container`, `stairs_run`, `spiral_stairs`, `arch`, `gable_roof`, `hip_roof`, `compound_roof`.
- **Redstone & Transport Ops:**
  - `redstone_component`:
    - `kind`: `"repeater" | "comparator" | "observer" | "piston" | "sticky_piston" | "dispenser" | "dropper" | "hopper" | "crafter" | "copper_bulb"`
    - `repeater`: `signalDir`, `delay: 1..4`, `locked?`
    - `comparator`: `readsFrom` (or `signalDir`), `mode: "compare" | "subtract"`
    - `observer`: `watches` (`north|south|east|west|up|down`; back emits 2gt pulse!)
    - `piston` / `sticky_piston`: `pushesTo` (`Dir6`)
    - `dispenser` / `dropper` / `crafter`: `firesTo` (`Dir6`), `items?`, `disabledSlots?`
    - `hopper`: `outputsTo: "down"|"north"|"south"|"east"|"west"`, `items?`
    - `copper_bulb`: `lit?`, `powered?`
  - `rail_track`: `{ "op": "rail_track", "path": [[x,y,z], ...], "poweredIndices?": [1,2], "detectorIndices?": [0], "activatorIndices?": [5], "supportBlock?": "stone_bricks" }` — auto-shapes straight, curves, and 45° `ascending_*` slopes!
  - `hopper_chain`: `{ "op": "hopper_chain", "path": [[x,y,z], ...], "into": [tx,ty,tz] }`
  - `water_stream`: `{ "op": "water_stream", "source": [x,y,z], "direction": "east", "length": 8, "channelBlock?": "packed_ice" }`
- **Supported Mobs (21):** `zombie`, `skeleton`, `creeper`, `spider`, `witch`, `enderman`, `iron_golem`, `villager`, `chicken`, `cow`, `sheep`, `pig`, `slime`, `zombified_piglin`, `blaze`, `wither_skeleton`, `guardian`, `drowned`, `cat`, `snow_golem`, `endermite`.
- **Supported Spawner Types:** `point`, `zone`, `dark_room`, `villager_golem`, `cage`.

---

## Step 3: Hardcore Java 1.21.4 Redstone & Farm Engineering Bible

1. **Redstone Conductors vs Transparent Upward-Only Diode:**
   - Conductors (`stone`, `stone_bricks`, `planks`, `wool`, `concrete`, `target`, `slime_block`, `packed_ice`, `blue_ice`, `mud`, `soul_sand`, `redstone_lamp`, `copper_bulb`, `dispenser`, `dropper`, `crafter`, `double_slab`) conduct strong & weak power and cut diagonal vertical dust connections.
   - Non-Conductors (`glass`, `glowstone`, `sea_lantern`, `ice`, `honey_block`, single `_slab`, `_stairs`, `piston`, `observer`, `hopper`, `chest`, `tnt`) do NOT cut wire and transmit dust **UPWARD ONLY** (never downward!).
   - Dust power decays 1 per block (`15 -> 0`); use repeaters every `<= 15` blocks.
2. **NEVER Lock Your Own Unloading Hopper With a `redstone_block`!**
   - A `redstone_block` adjacent to a hopper powers & **locks** it (`enabled=false`). Because `powered_rail` propagates power **8 rails**, put a normal solid block next to the unloading hopper and place `redstone_block` 1–2 blocks further down the rail!
3. **True Overflow-Proof ImpulseSV Item Sorter (3-Dust Rule!):**
   - Filter hopper (`41` target + `4 × 1` renamed `"Filter"` items = `45` items) outputs Comparator signal **2** (`46+` items -> signal **3**).
   - MUST have **3 dust blocks** behind the comparator (`power 2 -> 1 -> 0` at rest; `3 -> 2 -> 1` on 46th item) feeding a conductor -> Repeater -> conductor -> Redstone Wall Torch locking the lower drain hopper!
   - Use `chest[facing=north,type=single]` (or alternate `chest` / `trapped_chest`) so adjacent 1-wide slices stay separate.
4. **8-Block Water Streams & Zero Accidental Infinite Sources:**
   - Water flows **8 blocks total** (`level=0..7`). End the floor edge right under `level=7` so even wide 1.4-block Iron Golems drop straight off the lip!
   - Place `water[level=0]` sources along ONE wall ONLY (`water_stream`), NEVER along perpendicular walls — 2 horizontal sources over a floor turn flowing cells into dead still infinite water!
5. **Head-Height Lava Blade (Zero Burned Loot!):**
   - Hold `lava[level=0]` at `Y+2` above hoppers using **`oak_fence_gate[open=true]`** or **`oak_wall_sign`** at `Y+1` (`Y` = hoppers).
   - Tall adult mobs (Iron Golem `2.7` tall, Zombie/Villager `1.95` tall) burn at head height while dropped loot falls safely onto `Y` hoppers without ever touching lava! Animals dying on fire drop **cooked meat**!
6. **Hopper vs Hopper Minecart Pickup Reach:**
   - Stationary `hopper` (8gt cooldown) sucks items through partial blocks (`bottom_slab`, `soul_sand`, `mud`, `carpet`, `farmland`, `chest`, `honey_block`), NOT full solid blocks.
   - **`hopper_minecart`** sucks items **every 1gt (20/s) THROUGH a full 1.0 solid block** (essential beneath `grass_block`/`dirt` in Sheep Wool Farms, Sugarcane/Bamboo/Pumpkin farms, and Mob Grinders!).
7. **Sloped 45° Rails, Curves, Mob Boarding & Activator Ejection:**
   - Stepping rails up `(x, y, z) -> (x+1, y+1, z)` MUST have a solid block at `(x+1, y, z)` so `auto-state` shapes it `ascending_east` (45° ramp!).
   - Place `powered_rail` every 3–4 blocks on steep climbs (powered by `redstone_block` below) and solid bumper blocks at track ends for infinite shuttle loops.
   - Empty `minecart` auto-boards colliding mobs (except `iron_golem` & large `slime`); powered **`activator_rail`** ejects the riding mob cleanly and disables `hopper_minecart` pickup!
8. **Core Mob Farm AI & Hazard Formulas:**
   - **Open Trapdoors (`open=true`)** trick wandering mobs into walking straight off drop ledges!
   - **Exact Fall Damage:** `ceil(fallDist - 3)` -> **23-block fall** kills 20 HP Zombies/Skeletons/Creepers (22b leaves 1 HP; Iron Golems/Chickens/Cats/Blazes are fall-immune!).
   - **Soul Sand Bubble Column:** Vertical stack of `water[level=0]` over `soul_sand` lifts mobs & items fast; add a ceiling glass block 2–3 blocks above water and exit via horizontal `water_stream`!
   - **Iron Golem Farm:** 3 `villager`s + 3 `bed`s + trapped `zombie` (`inMinecart: true`, <= 8 blocks LOS) + `villager_golem` spawner over an 8-block water deck flushing into a Lava Blade!
   - **Sheep Auto-Wool Farm:** `sheep` on `grass_block` flanked by spreading `grass_block`s + rear `observer` watching grass -> solid block + dust -> `dispenser` with `shears` -> `hopper_minecart` underneath sucking wool through solid grass/dirt!
   - **Creeper-Only Farm:** Ceiling top-half trapdoors (`1.8125` blocks tall excludes Zombies/Skeletons) + 3×3 carpet grid (blocks Spiders) + sitting `cat` repelling Creepers!
9. **Pistons, Slime/Honey, Copper Bulbs & Crafters (1.21.4):**
   - Push limit **12 movable blocks** (`DESTROY` crops/shulkers don't count toward 12). **`slime_block` does NOT stick to `honey_block`**; neither sticks to `*_glazed_terracotta` or immovable `obsidian`/containers.
   - Sticky piston pulsed **1–2 gt** (e.g., observer 2gt pulse) **spits its block** and retracts empty!
   - **`copper_bulb`** = 0gt rising-edge T-Flip-Flop (Comparator outputs `15` when lit, `0` when unlit).
   - **`crafter`** = 9-slot auto-crafter (`disabledSlots`, Comparator outputs `occupied + disabled` `0..9`, compresses 9× iron/gold/slime/kelp/bone/melon/bamboo, 4× wool/quartz/snow, 3× sugarcane->paper, 3× wheat->bread!).
