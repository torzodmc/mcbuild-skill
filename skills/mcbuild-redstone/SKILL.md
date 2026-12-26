---
name: mcbuild-redstone
description: Use whenever the user invokes /mcbuild-redstone or asks to design, engineer, or simulate working Minecraft 1.21.4 redstone contraptions, mob farms, iron golem farms, creeper/enderman/wool/crop farms, ImpulseSV item sorters, piston doors/machines, bubble-column elevators, railways, or minecart pickup systems. Uses DSL v1.2 (`blockEntities`, `simulation`, `rail_track`, `redstone_component` with `items`), verifies mechanical & loot throughput via `mcbuild check` + `mcbuild sim` (full 20 TPS Java 1.21.4 simulation of redstone, fluids, hoppers, sloped rails, minecarts, mobs, AI, fall/lava damage, and loot drops), visually inspects rendered PNGs, and outputs a clickable offline WebGL 2 `view_<slug>.html` with live playable 3D simulation, clickable switches, and container inventory inspectors (zero `.bat` files).
---

# MCBuild Redstone & Working Farms Skill (`Java 1.21.4` / DSL `v1.2`)

You design, mechanically simulate, and empirically prove build-ready Minecraft **Java Edition 1.21.4** redstone contraptions and working farms using the bundled **MCBuild DSL v1.2 Compiler, Redstone/Physics Linter, Live 20 TPS Simulation Engine (`mcbuild sim`), PNG Renderer, and WebGL 2 3D Studio (`scripts/mcbuild.mjs`)**.

> **LOCATING THE CLI:** Resolve `MCBUILD_CLI` relative to this skill directory (`scripts/mcbuild.mjs`).
> On Windows PowerShell **NEVER use `&&`** — chain commands with `; if ($LASTEXITCODE -eq 0) { ... }` or run separate lines.

---

## Mandatory Engineering & Live-Simulation QA Workflow

Never guess whether a redstone circuit or farm works — **simulate it empirically and verify real items reaching the output chest!**

### 1. Engineer Mechanics First (Java 1.21.4 Exact Rules)
- Set `meta.mode: "technical"` (or `"hybrid"` if enclosed in a watertight architectural shell) and `"version": "1.2"`.
- Verify exact 1.21.4 block IDs/properties with `node "<MCBUILD_CLI>" blocks <query>` whenever unsure.
- Always configure top-level **`blockEntities`** (container inventories, renamed filter items, spawner mobs, crafter disabled slots) and top-level **`simulation`** (`spawners`, initial `entities`, and clickable `triggers`) so the user can watch the farm/contraption run live in `view_<slug>.html`!

### 2. Write `<slug>.mcbuild.json` (`version: "1.2"`)
Organize passes cleanly:
1. `1_foundation_and_collection` (chests/double chests, hopper chains, underground hopper-minecart rails)
2. `2_redstone_and_mechanics` (repeaters, comparators, observers, pistons, copper bulbs, crafters, sloped `rail_track`, dispensers/droppers)
3. `3_fluids_spawning_and_kill_chamber` (8-block water streams, soul-sand bubble columns, head-height lava blades held by signs/open fence gates, glass viewing walls)
4. `4_lighting_and_labels` (lanterns, signs)
Plus top-level `blockEntities` and `simulation`.

### 3. Compile, Lint & Render Preview (`mcbuild check`)
```powershell
node "<MCBUILD_CLI>" check <slug>.mcbuild.json
```
Verify:
- **`0 errors` and `0 warnings`** (no `HOPPER_INVALID_TARGET`, `UNCONTAINED_FLUID`, `PISTON_IMMOVABLE_BLOCK`, `FLUID_REDSTONE_HAZARD`, `REDSTONE_SIGNAL_OVERLENGTH`, `HOPPER_LOOP`).
- Generates `<slug>_preview.png` and standalone offline clickable **`view_<slug>.html`** (zero `.bat` files).

### 4. Prove It Works Live (`mcbuild sim`) — MANDATORY!
Run the headless 20 TPS Java 1.21.4 simulator on your blueprint and inspect your output chests / redstone nodes:
```powershell
node "<MCBUILD_CLI>" sim <slug>.mcbuild.json --ticks 450 --inspect <chestX>,<chestY>,<chestZ>
```
Optional flags:
- `--trigger <triggerId>` (fire blueprint triggers like `toggle_lever`, `pulse_button`, `inject_items`, `grow_crops`, `trigger_spawner` before ticking)
- `--inspect x,y,z` (repeatable! Inspect exact container slot counts, comparator output 0..15, and redstone strong/weak power after N ticks)
- `--json` (structured output)

**Do NOT declare a farm complete until `mcbuild sim` empirically confirms:**
- Farms: mobs spawn/move as designed, die via fall/lava/campfire/etc., and **real expected loot items arrive inside the output chest/hopper** (`collected > 0`)!
- Item sorters: filter hoppers stay locked at `41+1+1+1+1` (`45` items, comparator signal `2`), sorted items land in their matching chests, and unmatched items reach overflow!
- Railways/minecarts: carts ride smoothly up 45° `ascending_*` rails, board mobs, and eject cleanly on powered `activator_rail`!
- Piston/redstone contraptions: switches/triggers toggle lamps/bulbs/pistons/dispensers cleanly with expected signal strength!

### 5. Visually Inspect `<slug>_preview.png` (`read_file`) & Deliver
Call `read_file` on `<slug>_preview.png` to verify sloped rails, glass viewing windows, water/lava containment, and clean layout.
Deliver **`<slug>.mcbuild.json`** and **`view_<slug>.html`** (plus optional `.litematic`/`.schem`/`.nbt` export). Remind the user they can double-click `view_<slug>.html` offline to watch the **live 20 TPS WebGL 2 simulation**, click levers/buttons/doors to toggle them live, click chests/hoppers/minecarts/mobs to inspect exact inventories & HP, and spawn extra mobs or minecarts!

---

## DSL `v1.2` Redstone, Container, Rail & Simulation Schema

### Redstone & Rail Ops
- **`redstone_component`**:
  - `kind`: `"repeater" | "comparator" | "observer" | "piston" | "sticky_piston" | "dispenser" | "dropper" | "hopper" | "crafter" | "copper_bulb"`
  - `repeater`: `signalDir` (direction signal TRAVELS; engine auto-inverts Mojang `facing`), `delay: 1..4`, `locked?`
  - `comparator`: `readsFrom` (container/rear side) OR `signalDir`, `mode: "compare" | "subtract"`
  - `observer`: `watches` (`north|south|east|west|up|down`; pulses from opposite back face!)
  - `piston` / `sticky_piston`: `pushesTo` (`Dir6`)
  - `dispenser` / `dropper` / `crafter`: `firesTo` (`Dir6`), optional `items: [{ slot?, item, count, customName? }]`, optional `disabledSlots: [0..8]` (crafter)
  - `hopper`: `outputsTo: "down" | "north" | "south" | "east" | "west"`, optional `items`
  - `copper_bulb`: `lit?: boolean`, `powered?: boolean`
- **`rail_track` (Auto-Sloped 45° Rails & Curves!)**:
  ```json
  {
    "op": "rail_track",
    "path": [[2,1,3],[3,1,3],[4,1,3],[5,2,3],[6,3,3],[7,3,3]],
    "poweredIndices": [1, 2, 3, 4],
    "detectorIndices": [0],
    "activatorIndices": [5],
    "supportBlock": "stone_bricks"
  }
  ```
  *Note:* All placed rails (`rail`, `powered_rail`, `detector_rail`, `activator_rail`) automatically compute exact vanilla `ascending_north/south/east/west`, straight, and (for normal `rail`) curved shapes!
- **`hopper_chain`**: `{ "op": "hopper_chain", "path": [[x,y,z], ...], "into": [tx,ty,tz] }`
- **`water_stream`**: `{ "op": "water_stream", "source": [x,y,z], "direction": "east", "length": 8, "channelBlock?": "packed_ice" }`
- **`double_chest`**: `{ "op": "double_chest", "leftPos": [x,y,z], "facing": "north", "trapped?": false, "items?": [...] }` (Mojang `RIGHT=0..26`, `LEFT=27..53`)
- **`container`**: `{ "op": "container", "pos": [x,y,z], "block": "hopper[facing=south]", "items": [...] }`

### Top-Level `blockEntities` (Alias: `containers`)
World-space container contents, sign text, spawner mobs, and crafter disabled slots (applied after passes, supports `$vars`!):
```json
"blockEntities": [
  {
    "pos": [3, 4, 5],
    "items": [
      { "slot": 0, "item": "iron_ingot", "count": 41 },
      { "slot": 1, "item": "stick", "count": 1, "customName": "Filter" },
      { "slot": 2, "item": "stick", "count": 1, "customName": "Filter" },
      { "slot": 3, "item": "stick", "count": 1, "customName": "Filter" },
      { "slot": 4, "item": "stick", "count": 1, "customName": "Filter" }
    ]
  },
  { "pos": [8, 4, 8], "spawnerMob": "skeleton" },
  { "pos": [6, 2, 6], "crafterDisabledSlots": [0, 2, 6, 8] }
]
```

### Top-Level `simulation` Block
```json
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
      "id": "iron_golem_summoner",
      "type": "villager_golem",
      "mob": "iron_golem",
      "from": [4, 7, 6], "to": [9, 7, 8],
      "intervalTicks": 110, "count": 1, "maxNearby": 3, "enabled": true
    }
  ],
  "entities": [
    { "type": "villager", "pos": [6.5, 2, 6.5], "facing": "east" },
    { "type": "zombie", "pos": [9.5, 2.06, 7.5], "inMinecart": true, "nameTag": "Scarecrow" },
    { "type": "minecart", "pos": [2.5, 1.06, 3.5], "velocity": [0.3, 0, 0] },
    { "type": "hopper_minecart", "pos": [3.5, 2.06, 5.5], "velocity": [0.22, 0, 0] },
    { "type": "sheep", "pos": [4.5, 4, 5.5], "woolColor": "cyan", "sheared": true },
    { "type": "item", "pos": [5.5, 3, 5.5], "item": "iron_ingot", "count": 16 }
  ],
  "triggers": [
    { "id": "flip_lever", "label": "Toggle Lever", "action": "toggle_lever", "pos": [3, 2, 10] },
    { "id": "push_btn", "label": "Pulse Button", "action": "pulse_button", "pos": [9, 2, 10] },
    { "id": "feed_chest", "label": "Inject Loot", "action": "inject_items", "pos": [2, 6, 5], "items": [{ "item": "diamond", "count": 8 }] },
    { "id": "grow", "label": "Grow Crops", "action": "grow_crops" },
    { "id": "spawn_now", "label": "Spawn Wave", "action": "trigger_spawner", "spawnerId": "iron_golem_summoner" }
  ]
}
```
- **Supported `spawners[].type`**: `"point"` (exact `pos`), `"zone"` (random valid spot in `from..to`), `"dark_room"` (enforces solid spawnable floor + `blockLight <= 0` + exact mob hitbox clearance!), `"villager_golem"` (requires >=3 villagers + zombie panic, no golem within 16b), `"cage"` (`minecraft:spawner` 9×3×9).
- **Supported Mobs (21)**: `zombie`, `skeleton`, `creeper`, `spider`, `witch`, `enderman`, `iron_golem`, `villager`, `chicken`, `cow`, `sheep`, `pig`, `slime`, `zombified_piglin`, `blaze`, `wither_skeleton`, `guardian`, `drowned`, `cat`, `snow_golem`, `endermite`.
- **Supported Non-Mob Entities**: `minecart`, `hopper_minecart`, `chest_minecart`, `tnt_minecart`, `item`.

---

## Hardcore Java 1.21.4 Redstone & Farm Engineering Bible (Avoid Every Trap!)

1. **Conductors vs Transparent Blocks (Diode Rule):**
   - Conductors: `stone`, `stone_bricks`, `planks`, `wool`, `concrete`, `target`, `slime_block`, `packed_ice`, `blue_ice`, `mud`, `soul_sand`, `redstone_lamp`, `copper_bulb`, `dispenser`, `dropper`, `crafter`, `double_slab`.
   - Non-Conductors: `glass`, `glowstone`, `sea_lantern`, `ice`, `honey_block`, single `_slab`, `_stairs`, `piston`, `observer`, `hopper`, `chest`, `tnt`.
   - Dust on `glass`/`glowstone`/`top_slab` transmits **UP ONLY** (never down!) and does NOT cut diagonal wire step-ups!
2. **NEVER Put a `redstone_block` Adjacent to an Unloading Hopper!**
   - Powered hoppers **LOCK** (`enabled=false`) and refuse to pull from hopper minecarts or push into chests! Because `powered_rail` propagates power **8 rails** along the track, place `stone_bricks`/`polished_deepslate` next to the unloading hopper and place the `redstone_block` 1–2 blocks further down the track!
3. **True Overflow-Proof ImpulseSV Item Sorter Needs 3 Dust Blocks (NOT 2!):**
   - Filter hopper (`41` target + `4 × 1` renamed `"Filter"` sticks = `45` items) outputs Comparator signal **2**.
   - Dust 1 (`power=2`) -> Dust 2 (`power=1`) -> Dust 3 (`power=0` at rest, `power=1` at 46+ items!) -> conductor -> Repeater -> conductor -> Redstone Wall Torch locking the lower drain hopper!
   - With only 2 dust, signal 2 unlocks the filter immediately and drains it down to 22 items!
   - Keep slice chests separate using `chest[facing=north,type=single]` or alternating `chest` / `trapped_chest`.
4. **8-Block Water Edge & Anti-Infinite-Source Rule:**
   - A `water[level=0]` source flows **8 blocks total** (`level=0..7`). End the floor edge directly under `level=7` so wide mobs (like 1.4-wide Iron Golems!) drop cleanly over the lip without a dry ledge!
   - **NEVER line two perpendicular or opposing walls with `water[level=0]` sources** — 2 adjacent horizontal sources over a solid floor immediately convert flowing cells into still `level=0` infinite water (`flow = 0`)! Place sources along ONE edge only (`water_stream`).
5. **Head-Height Lava Blade (Zero Burned Loot!):**
   - Hold `lava[level=0]` at `Y+2` above hoppers using **`oak_fence_gate[open=true]`** or **`oak_wall_sign`** at `Y+1` (`Y` = hoppers).
   - 2.7-tall Iron Golems (or 2-tall adult Zombies/Cows standing on hoppers) burn their heads in `Y+2` lava while their loot drops at `Y+0.35` straight into the `Y` hoppers without EVER touching lava! (And animals dying on fire drop **cooked meat**!)
6. **Hopper vs Hopper Minecart Pickup Reach:**
   - Stationary `hopper` sucks item entities through partial blocks (`bottom_slab`, `soul_sand`, `mud`, `carpet`, `farmland`, `chest`, `honey_block`), **NOT** full 1.0 solid blocks.
   - **`hopper_minecart`** sucks items **every 1 tick (20 items/s) THROUGH a full 1.0 solid block** (essential under `grass_block`/`dirt` in Sheep Wool Farms, Sugarcane/Bamboo/Pumpkin farms, and Mob Grinders!).
7. **Sloped 45° Rails & Mob Boarding:**
   - Stepping rails up `(x, y, z) -> (x+1, y+1, z)` MUST have a solid block at `(x+1, y, z)` so `auto-state` shapes it `ascending_east` (45° slope!).
   - Place `powered_rail` every 3–4 blocks on steep climbs (powered by `redstone_block` underneath) so carts keep `0.4 b/t` speed uphill.
   - Empty `minecart` auto-boards colliding mobs (EXCEPT `iron_golem` and large `slime`); powered **`activator_rail`** ejects the mob passenger cleanly AND disables `hopper_minecart` pickup!
8. **Core Mob Farm AI Tricks:**
   - **Open Trapdoors (`open=true`)** over drop chutes fool mobs into walking straight off ledges!
   - **Lethal Fall Damage:** `damage = ceil(fallDist - 3)` -> **23-block fall** kills 20 HP Zombies/Skeletons/Creepers (22b leaves 1 HP for XP farms; 24b+ kills Witches; Iron Golems/Chickens/Cats/Blazes are fall-immune!).
   - **Soul Sand Bubble Column:** Vertical stack of `water[level=0]` sources above `soul_sand` becomes `bubble_column[drag=false]` lifting mobs & items rapidly; cap the top with a ceiling block 2–3 blocks above water and exit via horizontal `water_stream`!
   - **Creeper-Only Farm:** Top-half trapdoors on ceiling (`1.8125` clearance excludes 1.95 Zombies/Skeletons!) + carpets every 3×3 (blocks 1.4-wide Spiders!) + sitting `cat` repelling Creepers off open trapdoors!
   - **Iron Golem Farm:** 3 `villager`s with 3 `bed`s + trapped `zombie` (`inMinecart: true`, <= 8 blocks LOS) + `villager_golem` spawner over 8-block water deck flushing into a Lava Blade!
   - **Sheep Auto-Wool Farm:** `sheep` on `grass_block` (surrounded by spreading `grass_block`s) + rear `observer` watching grass -> solid block + dust -> `dispenser` with `shears` -> `hopper_minecart` underneath sucking wool through the solid grass/dirt block!
9. **Pistons, Slime/Honey & 1.21 Components:**
   - Push limit **12 movable blocks** (`DESTROY` crops/melon/pumpkin/sugar_cane/shulker_boxes don't count toward 12!).
   - **`slime_block` does NOT stick to `honey_block`**; neither sticks to `*_glazed_terracotta` or immovable `obsidian`/containers.
   - Sticky piston pulsed for **1–2 gt** (e.g., observer 2gt pulse) **spits its block** and retracts empty!
   - **`copper_bulb`** = 1-block 0gt T-Flip-Flop (toggle `lit` on rising edge, Comparator reads `15` or `0`)!
   - **`crafter`** = 9-slot auto-crafting (`disabledSlots`, Comparator reads `occupied + disabled` `0..9`, supports 3×3 iron/gold/slime/kelp/bone/melon/bamboo compression, 2×2 wool/quartz/snow, 3-row paper/bread!).
