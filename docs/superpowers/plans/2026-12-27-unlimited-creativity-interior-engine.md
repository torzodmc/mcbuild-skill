# Unlimited-Creativity Interior Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate blindfolded interior coordinate math and hollow/glitchy interiors without restricting AI creativity via hardcoded furniture presets, by adding visual 3D ASCII `layers` authoring, zone-aware `place_in_zone` auto-rotating wall/corner/ceiling anchoring, generic `room_trim` surface finishing, a `mcbuild room-map` shell scanner, and automatic `<slug>_interiors.png` eye-level visual QA.

**Architecture:** All new interior primitives live cleanly inside DSL `v1.2` (`src/core/schema.ts` + a new focused `src/core/compiler/ops-interior.ts` module) so they compile identically across CLI, Browser 3D Studio, offline HTML exports, and `/mcbuild-large` modules. A live compiled-shell analyzer (`analyzeZoneShell`) powers both `place_in_zone`/`room_trim` (real wall/window/door/ceiling detection) and the new `mcbuild room-map` CLI command, while `mcbuild check` automatically stitches eye-level room perspectives into `<slug>_interiors.png` whenever an aesthetic/hybrid build defines interior zones.

**Tech Stack:** TypeScript 5.7, Zod 3.24, Vitest 3.2, Node.js CLI (`scripts/mcbuild.mjs`), Pure-Node PNG Perspective Renderer, Python 3.8+ (`tools/stitch_to_html.py` pre-flight mirror).

**Spec:** Agreed interactively in conversation `3c672fd7-aa8f-41a9-8a7d-b0ea158f3699` (4-pillar Unlimited Creativity Interior Engine: `room-map` scanner, `layers` 3D ASCII drawing, `place_in_zone` + `room_trim` generic spatial ops, automatic `<slug>_interiors.png` eye-level QA + richness telemetry).

## Global Constraints

- **Zero hardcoded furniture presets** — every new DSL op is 100% style-agnostic; the AI chooses all blocks and shapes freely.
- **Zero forced furnishing quotas** — interior richness stats (`floor%`, `wallDetail`, `ceilDetail`) are informational/advisory; intentionally empty shells still compile with `0 errors`.
- **Zero `.bat` files** anywhere in the repo or installed skills; keep `tools/standalone-template.html` 100% self-contained offline.
- **Strict full-stack parity** — every new DSL op & component form must be supported in TypeScript compiler (`src/core/`), pure-Python validator (`tools/stitch_to_html.py`), bundled CLI (`scripts/mcbuild.mjs`), offline template (`tools/standalone-template.html`), and all installed skills (`/mcbuild`, `/mcbuild-large`, `/mcbuild-redstone`).
- **Windows PowerShell compatibility** — commands in skills/docs never use `&&` chaining.

## Review Focus

1. **Uneven rows, unknown symbols, and `$palette` / blockstates inside `layers`:** Short rows must pad safely as skip (`.`), unknown key characters must throw an error naming `(layer, row, col, char)`, and `$palette` refs + directional blockstates (`oak_stairs[facing=north]`) must resolve and rotate cleanly under `rotate`/`mirror`. (Pinned in Task 1 tests.)
2. **`place_in_zone` colliding with a window/door or snapping under a sloped roof:** `avoidWindows`/`avoidOpenings` must search safe lateral shifts along the target wall before falling back with a clean `INTERIOR_ANCHOR_BLOCKED` warning instead of covering glass or blocking doors; `ceiling_center` must snap flush beneath the actual local ceiling Y (even under a sloped gable roof) rather than floating or piercing the roof. (Pinned in Task 2 tests.)
3. **`room_trim` near windows, doorways, and staircases:** Must never overwrite glass/panes, doors, archways, or stair treads, and must respect `protectShell`/`protectOpenings` locks inside `in_zone`. (Pinned in Task 3 tests.)
4. **`mcbuild room-map` on builds with zero zones, single-door rooms, or sloped ceilings:** Must return a clean fallback message when no zones exist, protect a 2×2 door entry apron even when a room has only 1 door, and report exact min/max ceiling height + per-wall solid/window spans. (Pinned in Task 4 tests.)
5. **Pure-Python parity in `tools/stitch_to_html.py`:** Must validate `layers`, `place_in_zone`, `room_trim`, and `{ key, layers, front }` shorthand components cleanly in pure-Python mode — accepting valid blueprints and rejecting unknown blocks inside `key` or invalid anchors. (Pinned in Task 6 tests.)

---

### Task 1: Visual 3D ASCII `layers` Op & Shorthand ASCII `components`

**Files:**
- Modify: `src/core/schema.ts`
- Create: `src/core/compiler/ops-interior.ts`
- Modify: `src/core/compiler/compile.ts`
- Modify: `src/core/compiler/ops-composition.ts`
- Test: `tests/interior-engine.test.ts`

**Interfaces:**
- Consumes: `CompileContext`, `resolveVec3Expr`, `transformCoord`, `transformBlockState`, `transformSize`, `BlockSpecSchema`, `RotationSchema`, `MirrorAxisSchema`
- Produces:
  - `LayersOpSchema` (`op: 'layers'`, `at: Vec3Expr`, `key: Record<string, BlockSpec>`, `layers: string[][]`, `rotate?: 0|90|180|270`, `mirror?: 'none'|'x'|'z'`, `mask?`, `seed?`)
  - Extended `ComponentDefSchema` accepting either `{ size, ops, front? }` OR `{ key, layers, front? }` (normalized via `resolveComponentSizeAndOps(comp)`)
  - `executeLayersOp(grid, op, ctx, seed)` exported from `src/core/compiler/ops-interior.ts`
  - `resolveComponentDefinition(comp)` returning `{ size: Vec3, ops: BuildOp[], front: HorizontalDir }`

- [ ] **Step 1: Write failing tests in `tests/interior-engine.test.ts`**

Test cases covering:
1. Direct `layers` op builds multi-Y custom piece (`layers[dy][dz][dx]`) with `.` / space as skip (preserves underlying block), `_` as explicit `minecraft:air` carve, `$palette` refs, and blockstate properties (`oak_stairs[facing=north]`) rotated accurately by `rotate: 90` and `mirror: 'x'`.
2. Shorthand `components` entry `{ key, layers, front: "south" }` auto-computes exact `size: [maxX, layers.length, maxZ]` and works with `place` (including uneven row lengths safely padded as `.`).
3. Unknown character in `layers` throws a clear error naming the offending character and `(layer, row, col)`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/interior-engine.test.ts`
Expected: FAIL (`layers` op not in `BuildOpSchema`).

- [ ] **Step 3: Implement `LayersOpSchema`, extended `ComponentDefSchema`, and `executeLayersOp`**

1. In `src/core/schema.ts`:
   - Add `LayersOpSchema` and include it in `BuildOp` union + `BuildOpSchema`.
   - Extend `ComponentDefSchema` to accept `{ size?: Vec3, ops?: BuildOp[], key?: Record<string, BlockSpec>, layers?: string[][], front?: HorizontalDir }` (refined so either `ops` or `key`+`layers` is provided).
2. In `src/core/compiler/ops-interior.ts`:
   - Implement `computeLayersSize(layers: string[][]): Vec3` and `resolveComponentDefinition(comp: ComponentDef)`.
   - Implement `executeLayersOp(grid, op, ctx, seed)`: compute bounding size `[W, H, D]`, iterate `dy = 0..H-1`, `dz = 0..D-1`, `dx = 0..W-1`; skip `.` or `' '`, carve `minecraft:air` on `_`, resolve `key[ch]` (throwing with `(layer, row, col, ch)` if unknown), apply `transformCoord([dx, dy, dz], size, rot, mir)` and `transformBlockState(state, rot, mir)`, place via `ctx.placeState`.
3. In `src/core/compiler/ops-composition.ts`:
   - Add `case 'layers'` to `offsetBuildOp` (shifts `op.at`).
   - Update `executePlaceOp` to use `resolveComponentDefinition(comp)` so shorthand `{ key, layers }` components compile identically via `place`, `repeat`, and `polar_repeat`.
4. In `src/core/compiler/compile.ts`:
   - Wire `case 'layers'` in `executeSingleOp`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/interior-engine.test.ts`
Expected: PASS (all Task 1 tests green).

- [ ] **Step 5: Commit**

```powershell
git add src/core/schema.ts src/core/compiler/ops-interior.ts src/core/compiler/ops-composition.ts src/core/compiler/compile.ts tests/interior-engine.test.ts
git commit -m "feat(dsl): add visual 3D ASCII layers op and shorthand layer components"
```

---

### Task 2: Live Zone Shell Analyzer & `place_in_zone` Auto-Anchor Op

**Files:**
- Modify: `src/core/schema.ts`
- Modify: `src/core/compiler/ops-interior.ts`
- Modify: `src/core/compiler/ops-composition.ts`
- Modify: `src/core/compiler/compile.ts`
- Test: `tests/interior-engine.test.ts`

**Interfaces:**
- Consumes: `resolveComponentDefinition`, `executePlaceOp`, `CompileContext.resolvedZones`, `dirOffset`, `oppositeDir`, `transformSize`
- Produces:
  - `ZoneAnchorSchema`: `'north_wall' | 'south_wall' | 'east_wall' | 'west_wall' | 'nw_corner' | 'ne_corner' | 'sw_corner' | 'se_corner' | 'center' | 'ceiling_center'`
  - `PlaceInZoneOpSchema` (`op: 'place_in_zone'`, `zone?: string`, `component: string`, `anchor: ZoneAnchor`, `align?: 'start'|'center'|'end'`, `offsetAlong?: IntExpr`, `inset?: IntExpr`, `yOffset?: IntExpr`, `front?: HorizontalDir`, `mirror?: MirrorAxis`, `avoidOpenings?: boolean`, `avoidWindows?: boolean`, `mask?`, `seed?`)
  - `ZoneShellAnalysis` & `analyzeZoneShell(grid: VoxelVolume, zone: ResolvedZone): ZoneShellAnalysis` (detects exact inner bounds `innerMin/innerMax`, `floorY`, local `ceilingYAt(x, z)`, glass/window cells on each wall, doorway/stair cells, and wall free spans)
  - `executePlaceInZoneOp(grid, op, ctx, seed, runOps)`

- [ ] **Step 1: Write failing tests in `tests/interior-engine.test.ts`**

Test cases covering:
1. Placing a `front: "south"` asymmetric custom `layers` component with `anchor: "east_wall"` auto-rotates it `90°` so its stairs/front face **west** (into the room) and snaps flush against the inner face of the East wall at `floorY`.
2. Placing a component on `north_wall` when a `glass_pane` window sits at center with `avoidWindows: true` automatically nudges laterally to an unobstructed solid wall span rather than covering the glass; if no unobstructed span fits, emits `INTERIOR_ANCHOR_BLOCKED` warning instead of silently breaking the window.
3. Placing a hanging chandelier component with `anchor: "ceiling_center"` inside a room beneath a sloped gable roof snaps flush underneath the actual local ceiling Y without floating or punching through the roof.
4. Works both inside `in_zone` (inheriting active zone automatically when `zone` is omitted) and top-level with explicit `zone: "living_room"`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/interior-engine.test.ts`
Expected: FAIL (`place_in_zone` not supported).

- [ ] **Step 3: Implement `analyzeZoneShell` and `executePlaceInZoneOp`**

1. In `src/core/compiler/compile-context.ts` (or `CompileContext` field): store `activeZoneName: string | null = null` and set/restore it inside `executeInZoneOp` so `place_in_zone` and `room_trim` automatically know the active zone when `zone` is omitted.
2. In `src/core/schema.ts`: add `ZoneAnchorSchema` and `PlaceInZoneOpSchema` to `BuildOp` & `BuildOpSchema`.
3. In `src/core/compiler/ops-interior.ts`:
   - Implement `analyzeZoneShell(grid, zone)`:
     - Detects inner walkable bounds (insetting 1 block on any side where the perimeter boundary holds solid wall/glass blocks, keeping boundary if open archway/hallway).
     - Scans each of the 4 perimeter walls (`north`, `south`, `east`, `west`) for windows (`glass`, `*_stained_glass`, `glass_pane`, `*_stained_glass_pane`, `iron_bars`), openings (`*_door`, declared `zone.openings`, or air gaps `>= 2` tall), and contiguous solid wall spans.
     - Computes `ceilingYAt(x, z)` by scanning upward from `floorY` until hitting the first solid/slab/stair ceiling block (clamped to `zone.to[1]`).
   - Implement `rotationToFace(componentFront: HorizontalDir, desiredFacing: HorizontalDir): Rotation`.
   - Implement `executePlaceInZoneOp(grid, op, ctx, seed, runOps)`:
     - Resolves target zone (`op.zone ?? ctx.activeZoneName`), runs `analyzeZoneShell`, determines desired room-facing direction per anchor (`north_wall -> south`, `south_wall -> north`, `east_wall -> west`, `west_wall -> east`, corners facing inward, `center`/`ceiling_center` keeping `op.front` or `south`).
     - Computes rotated component footprint `[rw, rh, rd]` via `transformSize`.
     - Computes base anchor `[ax, ay, az]` (for `ceiling_center`, sets `ay = minLocalCeilY - rh + yOffset` so top of component meets actual ceiling!).
     - When `avoidOpenings` (default `true`) or `avoidWindows` (default `true`), checks footprint against wall windows, declared openings, and door aprons; if blocked on a wall anchor, tries deterministic lateral shifts (`+1, -1, +2, -2, ...`) staying within inner wall bounds; if still blocked, emits `INTERIOR_ANCHOR_BLOCKED` warning and skips destructive overwrite.
     - Delegates final voxel + tile-entity placement to `executePlaceOp` with `at` already in world coordinates (temporarily neutralizing `ctx.originOffset` during the world-space call).
4. Wire `place_in_zone` into `offsetBuildOp` (`ops-composition.ts`) and `executeSingleOp` (`compile.ts`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/interior-engine.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/core/schema.ts src/core/compiler/compile-context.ts src/core/compiler/ops-interior.ts src/core/compiler/ops-composition.ts src/core/compiler/compile.ts tests/interior-engine.test.ts
git commit -m "feat(dsl): add live zone shell analyzer and place_in_zone auto-anchor op"
```

---

### Task 3: Style-Agnostic `room_trim` Architectural Surface Helper

**Files:**
- Modify: `src/core/schema.ts`
- Modify: `src/core/compiler/ops-interior.ts`
- Modify: `src/core/compiler/ops-composition.ts`
- Modify: `src/core/compiler/compile.ts`
- Test: `tests/interior-engine.test.ts`

**Interfaces:**
- Consumes: `analyzeZoneShell`, `CompileContext`, `BlockSpecSchema`
- Produces:
  - `RoomTrimOpSchema` (`op: 'room_trim'`, `zone?: string`, `floorBorderBlock?: BlockSpec`, `baseboardBlock?: BlockSpec`, `wainscotBlock?: BlockSpec`, `wainscotHeight?: number` (1..3, default 1), `cornerPillarBlock?: BlockSpec`, `ceilingBeamBlock?: BlockSpec`, `beamAxis?: 'x'|'z'|'auto'`, `beamSpacing?: number` (2..8, default 3), `corniceStairsBlock?: BlockSpec`, `skipOpenings?: boolean`, `skipWindows?: boolean`, `mask?`, `seed?`)
  - `executeRoomTrimOp(grid, op, ctx, seed)`

- [ ] **Step 1: Write failing tests in `tests/interior-engine.test.ts`**

Test cases covering:
1. `room_trim` adds floor border inlay (replacing floor deck edge at `floorY - 1`), corner pillars, ceiling beams with auto-aligned log `axis=x|z`, and upside-down cornice stairs facing into the room.
2. `room_trim` automatically skips every `*_door`, declared opening, `glass_pane` window, and `*_stairs` tread — never sealing an entrance, blocking a window, or clipping a staircase.
3. Works with any style blocks (e.g. `oxidized_copper_grate`, `polished_blackstone`, `stripped_pale_oak_log`) and respects `in_zone` `protectShell` / `protectOpenings`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/interior-engine.test.ts`
Expected: FAIL (`room_trim` not supported).

- [ ] **Step 3: Implement `RoomTrimOpSchema` and `executeRoomTrimOp`**

1. Add `RoomTrimOpSchema` to `src/core/schema.ts` (`BuildOp` & `BuildOpSchema`).
2. Implement `executeRoomTrimOp` in `src/core/compiler/ops-interior.ts` using `analyzeZoneShell`:
   - `floorBorderBlock`: sets inner perimeter ring at `floorY - 1` (only replacing existing solid floor blocks, never cutting air/stairwells).
   - `cornerPillarBlock`: runs vertical pillar at the 4 inner corners from `floorY` to `ceilY - 1` (auto-setting `axis=y` on logs; skipping any cell touching a door/window/stair).
   - `baseboardBlock` / `wainscotBlock`: places along solid perimeter interior walls (`y = floorY .. floorY + wainscotHeight - 1`, `only_air` or replacing interior liner without touching windows/doors/stairs).
   - `ceilingBeamBlock`: runs horizontal beams directly below `ceilY` spaced every `beamSpacing` blocks along `beamAxis` (`auto` spans the shorter horizontal room dimension), auto-setting `axis=x|z` on logs and skipping stair headroom clearances.
   - `corniceStairsBlock`: runs upside-down (`half=top`) stairs facing inward along the upper wall-ceiling perimeter edge (skipping windows & stair openings).
3. Wire `room_trim` into `offsetBuildOp` (`ops-composition.ts`) and `executeSingleOp` (`compile.ts`).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/interior-engine.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/core/schema.ts src/core/compiler/ops-interior.ts src/core/compiler/ops-composition.ts src/core/compiler/compile.ts tests/interior-engine.test.ts
git commit -m "feat(dsl): add style-agnostic room_trim interior surface helper"
```

---

### Task 4: Room Blueprint Scanner (`mcbuild room-map`) & Interior Richness Telemetry

**Files:**
- Create: `src/core/ascii/room-map.ts`
- Modify: `src/core/linter/spatial-linter.ts`
- Modify: `src/core/types.ts`
- Modify: `src/cli/index.ts`
- Test: `tests/room-map-and-interior-qa.test.ts`

**Interfaces:**
- Consumes: `analyzeZoneShell`, `lintSpatial`, `VoxelGrid`, `ResolvedZone`
- Produces:
  - `RoomMapReport` & `analyzeRoomMap(grid, zone, spatial)` in `src/core/ascii/room-map.ts`
  - `renderRoomMapsText(grid, zones, spatial, opts?: { zoneFilter?: string[] }): string`
  - New CLI command `mcbuild room-map <file.mcbuild.json> [--zone <id>] [--json]`
  - Non-blocking `WINDOW_COVERED_INTERIOR` warning in `lintSpatial` when an opaque interior block directly covers the interior face of a window pane/glass
  - Per-zone interior richness metrics on `SpatialZoneStats`: `floorCoveragePct`, `wallDetailCount`, `ceilingDetailCount`, `coveredWindowsCount`

- [ ] **Step 1: Write failing tests in `tests/room-map-and-interior-qa.test.ts`**

Test cases covering:
1. `analyzeRoomMap` + `renderRoomMapsText` on a multi-room cottage shell outputs exact inner bounds, min/max ceiling Y, 2D ASCII floor/wall grid showing `#` walls, `G` windows, `D` doors, `S` stairs, `*` protected walkways (including a 2×2 door apron for single-door rooms), and exact per-wall free solid spans.
2. `renderRoomMapsText` gracefully returns a clear message when a build has zero declared `zones`.
3. `lintSpatial` emits `WINDOW_COVERED_INTERIOR` warning (not hard error) when a solid bookshelf/block is placed flush against the inside of a `glass_pane` window, and reports accurate `floorCoveragePct` / `wallDetailCount` / `ceilingDetailCount` without failing an intentionally empty shell (`errorCount === 0`).
4. CLI `node scripts/mcbuild.mjs room-map <file> [--json]` exits `0` and prints readable maps / valid JSON.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/room-map-and-interior-qa.test.ts`
Expected: FAIL (`room-map.ts` missing).

- [ ] **Step 3: Implement `room-map.ts`, spatial telemetry, and CLI `room-map` subcommand**

1. Create `src/core/ascii/room-map.ts`:
   - Uses `analyzeZoneShell` + BFS shortest path between every pair of openings (`door`/`archway`/`stair_entry`/`stair_exit`) inside the room (plus a 2×2 entry apron around every opening for single-door rooms) to mark `*` reserved walkway tiles.
   - Renders compact 2D ASCII grid (`#` wall, `G` window, `D` door/opening, `S` stair, `*` reserved path, `o` existing interior block, `.` free floor) with local `x`/`z` axis ticks matching `in_zone` coordinates!
   - Summarizes each wall's solid free spans (e.g. `North (z=0): free solid x=1..7 [7 blk]; East (x=8): window z=3..5, free z=1..2 [2 blk]`).
   - Computes `floorCoveragePct`, `wallDetailCount`, `ceilingDetailCount`, `coveredWindowsCount`.
2. In `src/core/types.ts` and `src/core/linter/spatial-linter.ts`:
   - Add optional richness fields on `SpatialZoneStats` and detect `WINDOW_COVERED_INTERIOR` (warning severity) when a non-transparent solid block sits on the indoor side of a window block.
3. In `src/cli/index.ts`:
   - Register `room-map` command in `printHelp()` and command dispatcher (`--zone <id>` repeatable, `--json` structured output).

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/room-map-and-interior-qa.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/core/ascii/room-map.ts src/core/types.ts src/core/linter/spatial-linter.ts src/cli/index.ts tests/room-map-and-interior-qa.test.ts
git commit -m "feat(cli): add mcbuild room-map shell scanner and interior richness telemetry"
```

---

### Task 5: Automatic `<slug>_interiors.png` Eye-Level Contact Sheet in `mcbuild check`

**Files:**
- Create: `src/core/render/interior-contact-sheet.ts`
- Modify: `src/cli/index.ts`
- Test: `tests/room-map-and-interior-qa.test.ts`

**Interfaces:**
- Consumes: `planRoomCameraShots`, `planStairCameraShots`, `renderPerspectivePng`, `computeLightGrid`, `RgbaCanvas`, `encodePng`
- Produces:
  - `renderInteriorContactSheetPng(grid: VoxelGrid, zones: Record<string, ResolvedZone>, spatial: SpatialLintResult, issues: LintIssue[]): { png: Uint8Array; shotCount: number; labels: string[] } | null`
  - Auto-output of `<slug>_interiors.png` in `mcbuild check` whenever `blueprint.meta.mode !== 'technical'` and interior zones exist (skip with `--no-interiors`, force with `--interiors`), plus compact per-room richness line in `check` stdout.

- [ ] **Step 1: Write failing tests in `tests/room-map-and-interior-qa.test.ts`**

Test cases covering:
1. `renderInteriorContactSheetPng` renders a valid PNG (`1280×860` grid up to 6 eye-level room/stair panels) when interior zones exist, and returns `null` when no interior zones exist.
2. Running `mcbuild check` on an aesthetic multi-room blueprint creates BOTH `<slug>_preview.png` and `<slug>_interiors.png` (and skips `<slug>_interiors.png` when `--no-interiors` is passed or when `meta.mode === 'technical'`).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/room-map-and-interior-qa.test.ts`
Expected: FAIL (`interior-contact-sheet.ts` missing).

- [ ] **Step 3: Implement `renderInteriorContactSheetPng` and wire into `mcbuild check`**

1. Create `src/core/render/interior-contact-sheet.ts`:
   - Collects up to 6 highest-value eye-level shots (`planRoomCameraShots` with `corners: 1` for each room/hallway, filling remaining slots up to 6 with 2nd corner of the largest room + `planStairCameraShots`).
   - Renders each panel via `renderPerspectivePng` (shared `lightGrid`, panel dimensions sized cleanly for 1×1, 2×1, 2×2, or 3×2 tile layouts inside `1280×860` with crisp dark gutter & panel header labels).
2. In `src/cli/index.ts` (`check` command):
   - After rendering `<slug>_preview.png`, if `!noRender && !noInteriors && (forceInteriors || (bp.meta.mode !== 'technical' && interiorZones.length > 0))`, write `<slug>_interiors.png` and log its path + compact room richness summary line.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/room-map-and-interior-qa.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```powershell
git add src/core/render/interior-contact-sheet.ts src/cli/index.ts tests/room-map-and-interior-qa.test.ts
git commit -m "feat(render): auto-generate eye-level interior contact sheet in mcbuild check"
```

---

### Task 6: Pure-Python Pre-Flight Parity (`tools/stitch_to_html.py`) & All Skills Sync

**Files:**
- Modify: `tools/stitch_to_html.py`
- Modify: `skills/mcbuild/SKILL.md`
- Modify: `skills/mcbuild/aesthetics.md`
- Modify: `skills/mcbuild/standalone-SKILL.md`
- Modify: `skills/mcbuild-large/SKILL.md`
- Modify: `skills/mcbuild-large/standalone-SKILL.md`
- Modify: `skills/mcbuild-redstone/SKILL.md`
- Test: `tests/stitch-validation.test.ts`

**Interfaces:**
- Consumes: Finalized schemas for `layers`, `place_in_zone`, `room_trim`, shorthand `{ key, layers, front }` components, `mcbuild room-map`, and `<slug>_interiors.png`.
- Produces:
  - 100% pure-Python validation parity in `tools/stitch_to_html.py`
  - Updated **Two-Phase Interior Workflow** (`Shell -> mcbuild room-map -> custom layers + place_in_zone + room_trim -> mcbuild check + inspect _preview.png & _interiors.png`) across all local & standalone skills
  - Freshly built `tools/standalone-template.html`, `scripts/mcbuild.mjs`, and installed global skills (`npm run install:skill`)

- [ ] **Step 1: Add failing parity tests in `tests/stitch-validation.test.ts`**

Test cases covering:
1. Pure-Python mode of `tools/stitch_to_html.py --check-only` accepts a blueprint using `layers`, shorthand `{ key, layers, front }` components, `place_in_zone`, and `room_trim`.
2. Pure-Python mode rejects an unknown block inside `layers.key`, an undefined symbol inside `layers.layers`, and an invalid `anchor` in `place_in_zone` (refusing to write HTML).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/stitch-validation.test.ts`
Expected: FAIL (`layers` / `place_in_zone` / `room_trim` rejected as unknown ops in Python mirror).

- [ ] **Step 3: Update `tools/stitch_to_html.py` and all skill docs**

1. In `tools/stitch_to_html.py`:
   - Add `"layers"`, `"place_in_zone"`, `"room_trim"` to `VALID_OPS` and `ZONE_ANCHORS` constant.
   - Validate `layers` (`at`, `key` block specs + palette refs, `layers` 2D string array symbol lookup allowing `.`, `' '`, `_`), `place_in_zone` (`component` ref, `zone` ref if provided, `anchor`, `align`, `front`, `mirror`), `room_trim` (`zone` ref if provided, all optional block specs, `wainscotHeight`, `beamAxis`, `beamSpacing`), and shorthand `{ key, layers, front }` component definitions.
2. Update `skills/mcbuild/SKILL.md`, `skills/mcbuild/aesthetics.md`, `skills/mcbuild/standalone-SKILL.md`, `skills/mcbuild-large/SKILL.md`, `skills/mcbuild-large/standalone-SKILL.md`, and `skills/mcbuild-redstone/SKILL.md`:
   - Document the **Two-Phase Interior Workflow** (`mcbuild room-map` → custom `layers` components + `place_in_zone` + `room_trim` → `mcbuild check` inspecting BOTH `<slug>_preview.png` and `<slug>_interiors.png`).
   - Show crisp 6-line examples of `layers` + `place_in_zone` + `room_trim` so both local CLI AIs and web-sandbox AIs use them effortlessly without any hardcoded furniture catalog.

- [ ] **Step 4: Rebuild bundle, reinstall skills & run complete verification suite**

Run:
```powershell
npm run install:skill; if ($LASTEXITCODE -eq 0) { npm test }
```
Expected: `tsc --noEmit` clean, Vite + offline template + bundled CLI rebuilt, all 3 skills installed, and **100% of Vitest suites pass**.

- [ ] **Step 5: Smoke-test a real multi-room build end-to-end & inspect `<slug>_interiors.png`**

Verify `room-map` + `check` on a real multi-room test blueprint using `layers`, `place_in_zone`, and `room_trim`, and visually inspect the generated `<slug>_interiors.png` via `read_file` to confirm crisp interior geometry, lighting, and zero blocked doors/windows.

- [ ] **Step 6: Commit**

```powershell
git add tools/stitch_to_html.py skills/ tools/standalone-template.html scripts/mcbuild.mjs tests/stitch-validation.test.ts
git commit -m "feat(interiors): complete unlimited-creativity interior engine, python parity, and skills"
```
