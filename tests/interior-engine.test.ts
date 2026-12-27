import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseBuildBlueprint } from '../src/core/schema.ts';
import { compileBlueprint } from '../src/core/compiler/compile.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

describe('Task 1: Visual 3D ASCII layers op & shorthand layer components', () => {
  it('compiles layers op with skip (.), explicit air carve (_), $palette refs, and rotate/mirror', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Layers Test', size: [12, 8, 12] },
      palettes: {
        $base: 'polished_blackstone',
      },
      passes: [
        {
          id: 'p1_floor',
          ops: [{ op: 'box', from: [0, 0, 0], to: [11, 1, 11], block: 'stone' }],
        },
        {
          id: 'p2_layers',
          ops: [
            {
              op: 'layers',
              at: [2, 1, 2],
              key: {
                B: '$base',
                S: 'oak_stairs[facing=north]',
                L: 'sea_lantern',
              },
              layers: [
                ['B_B', '.S.'],
                ['.L.', '...'],
              ],
            },
            {
              op: 'layers',
              at: [7, 2, 2],
              rotate: 90,
              key: {
                S: 'oak_stairs[facing=north]',
                P: 'oak_planks',
              },
              layers: [['PS']],
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const g = compiled.grid;

    // '.' preserved existing stone at [2,1,3] and [4,1,3]
    expect(g.getName(2, 1, 3)).toBe('minecraft:stone');
    expect(g.getName(4, 1, 3)).toBe('minecraft:stone');
    // '_' carved explicit air into stone at [3,1,2]
    expect(g.isAir(3, 1, 2)).toBe(true);
    // '$base' resolved at [2,1,2] and [4,1,2]
    expect(g.getName(2, 1, 2)).toBe('minecraft:polished_blackstone');
    expect(g.getName(4, 1, 2)).toBe('minecraft:polished_blackstone');
    // Stairs placed at [3,1,3] facing north
    expect(g.get(3, 1, 3).name).toBe('minecraft:oak_stairs');
    expect(g.get(3, 1, 3).properties.facing).toBe('north');
    // Second layer sea_lantern at [3,2,2]
    expect(g.getName(3, 2, 2)).toBe('minecraft:sea_lantern');

    // Rotated 90° clockwise: size [2,1,1] -> [1,1,2]; P at (0,0,0)->(0,0,0), S at (1,0,0)->(0,0,1) facing east
    expect(g.getName(7, 2, 2)).toBe('minecraft:oak_planks');
    expect(g.get(7, 2, 3).name).toBe('minecraft:oak_stairs');
    expect(g.get(7, 2, 3).properties.facing).toBe('east');
  });

  it('supports shorthand { key, layers, front } components with uneven row lengths via place', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Shorthand Comp', size: [10, 8, 10] },
      components: {
        cyber_desk: {
          front: 'south',
          key: {
            B: 'deepslate_bricks',
            C: 'cyan_stained_glass',
            L: 'lantern',
          },
          layers: [
            ['BBB', 'B'],
            ['.C', ''],
            ['.L'],
          ],
        },
      },
      passes: [
        {
          id: 'p1',
          ops: [{ op: 'place', component: 'cyber_desk', at: [2, 1, 2], rotate: 0 }],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const g = compiled.grid;
    expect(g.getName(2, 1, 2)).toBe('minecraft:deepslate_bricks');
    expect(g.getName(4, 1, 2)).toBe('minecraft:deepslate_bricks');
    expect(g.getName(2, 1, 3)).toBe('minecraft:deepslate_bricks');
    expect(g.isAir(3, 1, 3)).toBe(true);
    expect(g.getName(3, 2, 2)).toBe('minecraft:cyan_stained_glass');
    expect(g.getName(3, 3, 2)).toBe('minecraft:lantern');
  });

  it('throws a clear error naming the unknown symbol and (layer, row, col)', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Bad Symbol', size: [6, 6, 6] },
      passes: [
        {
          id: 'p1',
          ops: [
            {
              op: 'layers',
              at: [1, 1, 1],
              key: { B: 'stone' },
              layers: [['BX']],
            },
          ],
        },
      ],
    });

    expect(() => compileBlueprint(bp, registry)).toThrow(/X.*layer 0.*row 0.*col 1/i);
  });
});

describe('Task 2: Live Zone Shell Analyzer & place_in_zone Auto-Anchor', () => {
  it('auto-rotates a front=south custom component to face into the room and snaps flush against east_wall', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Anchor Room', size: [12, 8, 12] },
      zones: {
        study: {
          kind: 'room',
          floorY: 1,
          from: [1, 1, 1],
          to: [10, 5, 10],
          openings: [{ id: 'entry', pos: [5, 1, 10], facing: 'south', kind: 'door', connectsTo: 'exterior' }],
        },
      },
      components: {
        // 3 wide (X), 2 tall (Y), 2 deep (Z): back is z=0 (bookshelves), front is z=1 (stairs facing south)
        desk_unit: {
          front: 'south',
          key: {
            B: 'bookshelf',
            S: 'oak_stairs[facing=south]',
            L: 'lantern',
          },
          layers: [
            ['BBB', '.S.'],
            ['.L.', '...'],
          ],
        },
      },
      passes: [
        {
          id: 'p1_shell',
          ops: [
            { op: 'box', from: [1, 0, 1], to: [10, 0, 10], block: 'oak_planks' },
            { op: 'box', from: [1, 1, 1], to: [10, 5, 10], block: 'stone_bricks', mode: 'walls' },
            { op: 'box', from: [1, 6, 1], to: [10, 6, 10], block: 'oak_planks' },
            { op: 'door', pos: [5, 1, 10], block: 'oak_door', facing: 'south' },
          ],
        },
        {
          id: 'p2_interior',
          ops: [
            {
              op: 'in_zone',
              zone: 'study',
              clip: 'interior',
              protectShell: true,
              ops: [
                {
                  op: 'place_in_zone',
                  component: 'desk_unit',
                  anchor: 'east_wall',
                  align: 'center',
                },
              ],
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const g = compiled.grid;
    expect(compiled.issues.filter((i) => i.severity === 'error')).toHaveLength(0);

    // East wall is x=10, so inner face is x=9. Rotated 90° clockwise (south -> west):
    // Back row (bookshelves) sits flush at x=9; front chair (stairs) sits at x=8 facing west!
    let bookshelvesAtX9 = 0;
    let westFacingStairsAtX8 = 0;
    for (let z = 2; z <= 9; z++) {
      if (g.getName(9, 1, z) === 'minecraft:bookshelf') bookshelvesAtX9++;
      const st = g.get(8, 1, z);
      if (st.name === 'minecraft:oak_stairs' && st.properties.facing === 'west') {
        westFacingStairsAtX8++;
      }
    }
    expect(bookshelvesAtX9).toBe(3);
    expect(westFacingStairsAtX8).toBe(1);
    // Exterior wall at x=10 untouched
    expect(g.getName(10, 1, 5)).toBe('minecraft:stone_bricks');
  });

  it('nudges wall-anchored components away from glass windows and emits INTERIOR_ANCHOR_BLOCKED when no span fits', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Window Avoid Room', size: [12, 8, 12] },
      zones: {
        parlor: {
          kind: 'room',
          floorY: 1,
          from: [1, 1, 1],
          to: [10, 5, 10],
        },
      },
      components: {
        tall_cabinet: {
          front: 'south',
          key: { B: 'bookshelf' },
          layers: [['BB'], ['BB'], ['BB']],
        },
        giant_wall_unit: {
          front: 'south',
          key: { B: 'bookshelf' },
          layers: [['BBBBBBB'], ['BBBBBBB']],
        },
      },
      passes: [
        {
          id: 'p1_shell',
          ops: [
            { op: 'box', from: [1, 0, 1], to: [10, 0, 10], block: 'oak_planks' },
            { op: 'box', from: [1, 1, 1], to: [10, 5, 10], block: 'stone_bricks', mode: 'walls' },
            // Center window on North wall (z=1) spanning x=5..6, y=2..3
            { op: 'box', from: [5, 2, 1], to: [6, 3, 1], block: 'glass_pane' },
          ],
        },
        {
          id: 'p2_furnish',
          ops: [
            // 2-wide cabinet should nudge away from center x=5..6 window so z=2 in front of glass stays air!
            {
              op: 'place_in_zone',
              zone: 'parlor',
              component: 'tall_cabinet',
              anchor: 'north_wall',
              align: 'center',
              avoidWindows: true,
            },
            // 7-wide unit CANNOT fit on an 8-wide inner wall with center window -> must warn & NOT cover window
            {
              op: 'place_in_zone',
              zone: 'parlor',
              component: 'giant_wall_unit',
              anchor: 'north_wall',
              align: 'center',
              avoidWindows: true,
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const g = compiled.grid;
    // Window interior face at x=5..6, y=2..3, z=2 MUST remain unobstructed air!
    expect(g.isAir(5, 2, 2)).toBe(true);
    expect(g.isAir(6, 2, 2)).toBe(true);
    // The 2-wide cabinet WAS successfully placed elsewhere along z=2
    let placedCols = 0;
    for (let x = 2; x <= 9; x++) {
      if (g.getName(x, 1, 2) === 'minecraft:bookshelf') placedCols++;
    }
    expect(placedCols).toBe(2);
    // The impossible 7-wide unit emitted INTERIOR_ANCHOR_BLOCKED warning
    expect(compiled.issues.some((i) => i.code === 'INTERIOR_ANCHOR_BLOCKED')).toBe(true);
  });

  it('snaps ceiling_center components flush beneath a sloped gable roof without floating or piercing', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Sloped Ceiling Room', size: [13, 14, 13] },
      zones: {
        hall: {
          kind: 'room',
          floorY: 1,
          from: [2, 1, 2],
          to: [10, 11, 10],
        },
      },
      components: {
        chandelier: {
          key: { C: 'chain', L: 'lantern[hanging=true]' },
          layers: [['L'], ['C']],
        },
      },
      passes: [
        {
          id: 'p1_shell',
          ops: [
            { op: 'box', from: [2, 0, 2], to: [10, 0, 10], block: 'oak_planks' },
            { op: 'box', from: [2, 1, 2], to: [10, 5, 10], block: 'stone_bricks', mode: 'walls' },
            {
              op: 'gable_roof',
              from: [2, 6, 2],
              to: [10, 6, 10],
              ridgeAxis: 'x',
              overhang: 0,
              stairsBlock: 'spruce_stairs',
              slabBlock: 'spruce_slab',
              gableWallBlock: 'stone_bricks',
              backingBlock: 'spruce_planks',
            },
          ],
        },
        {
          id: 'p2_chandelier',
          ops: [
            {
              op: 'place_in_zone',
              zone: 'hall',
              component: 'chandelier',
              anchor: 'ceiling_center',
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const g = compiled.grid;
    // Center x=6, z=6: find the lantern and verify chain sits directly above it and roof block sits directly above the chain!
    let lanternY = -1;
    for (let y = 1; y < 13; y++) {
      if (g.getName(6, y, 6) === 'minecraft:lantern') lanternY = y;
    }
    expect(lanternY).toBeGreaterThanOrEqual(4);
    expect(g.getName(6, lanternY + 1, 6)).toBe('minecraft:chain');
    expect(g.isAir(6, lanternY + 2, 6)).toBe(false); // Directly attached to roof underside — NOT floating!
  });
});

describe('Task 3: Style-agnostic room_trim architectural surface helper', () => {
  it('adds floor border, corner pillars, ceiling beams (auto-aligned axis), and inward cornice stairs while skipping doors, windows, and stairs', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Room Trim Test', size: [14, 9, 12] },
      zones: {
        hall: {
          kind: 'room',
          floorY: 1,
          from: [1, 1, 1],
          to: [12, 6, 10],
          openings: [{ id: 'front_door', pos: [6, 1, 10], facing: 'south', kind: 'door', connectsTo: 'exterior' }],
        },
      },
      passes: [
        {
          id: 'p1_shell',
          ops: [
            { op: 'box', from: [1, 0, 1], to: [12, 0, 10], block: 'oak_planks' },
            { op: 'box', from: [1, 1, 1], to: [12, 6, 10], block: 'calcite', mode: 'walls' },
            { op: 'box', from: [1, 7, 1], to: [12, 7, 10], block: 'spruce_planks' },
            { op: 'door', pos: [6, 1, 10], block: 'spruce_door', facing: 'south' },
            // Window on North wall z=1 at x=5..7, y=2..3
            { op: 'box', from: [5, 2, 1], to: [7, 3, 1], block: 'glass_pane' },
            // Interior stairs near west wall
            {
              op: 'stairs_run',
              from: [2, 1, 8],
              direction: 'north',
              steps: 3,
              stairsBlock: 'spruce_stairs',
            },
          ],
        },
        {
          id: 'p2_trim',
          ops: [
            {
              op: 'room_trim',
              zone: 'hall',
              floorBorderBlock: 'stripped_spruce_log',
              wainscotBlock: 'polished_deepslate',
              wainscotHeight: 2,
              cornerPillarBlock: 'stripped_dark_oak_log',
              ceilingBeamBlock: 'stripped_spruce_log',
              beamAxis: 'auto',
              beamSpacing: 3,
              corniceStairsBlock: 'spruce_stairs',
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const g = compiled.grid;
    expect(compiled.issues.filter((i) => i.severity === 'error')).toHaveLength(0);

    // 1. Floor border placed at inner perimeter edge y=0 (floorY - 1)
    expect(g.getName(2, 0, 2)).toBe('minecraft:stripped_spruce_log');
    expect(g.getName(11, 0, 9)).toBe('minecraft:stripped_spruce_log');
    // Interior center floor remains oak_planks
    expect(g.getName(6, 0, 5)).toBe('minecraft:oak_planks');

    // 2. Corner pillar placed at inner NE corner [11, 1..6, 2] with axis=y
    expect(g.get(11, 1, 2).name).toBe('minecraft:stripped_dark_oak_log');
    expect(g.get(11, 1, 2).properties.axis).toBe('y');
    expect(g.get(11, 5, 2).name).toBe('minecraft:stripped_dark_oak_log');

    // 3. Ceiling beams at y=6 (ceilY - 1) spanning shorter axis (Z: innerZ 2..9 = 8 vs innerX 2..11 = 10 -> axis='z')
    let zAlignedBeams = 0;
    for (let x = 3; x <= 10; x++) {
      const st = g.get(x, 6, 5);
      if (st.name === 'minecraft:stripped_spruce_log' && st.properties.axis === 'z') {
        zAlignedBeams++;
      }
    }
    expect(zAlignedBeams).toBeGreaterThanOrEqual(2);

    // 4. Doorway [6, 1..2, 10] and its interior apron [6, 1..2, 9] completely unobstructed
    expect(g.getName(6, 1, 10)).toBe('minecraft:spruce_door');
    expect(g.isAir(6, 1, 9)).toBe(true);
    expect(g.isAir(6, 2, 9)).toBe(true);

    // 5. Window glass at [5..7, 2..3, 1] and its interior face [5..7, 2..3, 2] completely unobstructed!
    expect(g.getName(6, 2, 1)).toBe('minecraft:glass_pane');
    expect(g.isAir(6, 2, 2)).toBe(true);
    expect(g.isAir(6, 3, 2)).toBe(true);

    // 6. Stair treads at [2, 1, 8], [2, 2, 7], [2, 3, 6] completely preserved!
    expect(g.getName(2, 1, 8)).toBe('minecraft:spruce_stairs');
    expect(g.getName(2, 2, 7)).toBe('minecraft:spruce_stairs');
    expect(g.getName(2, 3, 6)).toBe('minecraft:spruce_stairs');

    // 7. Cornice upside-down stairs placed along solid East wall inner face (x=11, y=6) facing west (half=top)
    const eastCornice = g.get(11, 6, 5);
    expect(eastCornice.name).toBe('minecraft:spruce_stairs');
    expect(eastCornice.properties.half).toBe('top');
  });

  it('does not treat ceiling cornice stairs from room_trim as floor staircases when anchoring wall components afterwards', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Cornice + Wall Anchor', size: [12, 9, 12] },
      zones: {
        hall: { kind: 'room', floorY: 1, from: [1, 1, 1], to: [10, 6, 10] },
      },
      components: {
        hearth: {
          front: 'south',
          key: { B: 'bricks', F: 'campfire' },
          layers: [['BBB', 'BFB']],
        },
      },
      passes: [
        {
          id: 'p1',
          ops: [
            { op: 'box', from: [1, 0, 1], to: [10, 0, 10], block: 'oak_planks' },
            { op: 'box', from: [1, 1, 1], to: [10, 6, 10], block: 'calcite', mode: 'walls' },
            { op: 'box', from: [1, 7, 1], to: [10, 7, 10], block: 'spruce_planks' },
            {
              op: 'room_trim',
              zone: 'hall',
              ceilingBeamBlock: 'stripped_spruce_log',
              corniceStairsBlock: 'spruce_stairs',
            },
            {
              op: 'place_in_zone',
              zone: 'hall',
              component: 'hearth',
              anchor: 'north_wall',
              align: 'center',
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    expect(compiled.issues.some((i) => i.code === 'INTERIOR_ANCHOR_BLOCKED')).toBe(false);
    // Hearth placed cleanly at north inner wall z=2
    expect(compiled.grid.getName(5, 1, 2)).toBe('minecraft:bricks');
  });
});

describe('Real-World Interior Regression Fixes (Stairs, Doors, FloorY, Occupancy)', () => {
  it('spiral_stairs reaches top floor in floors[] and opens clean landings toward every adjacent room doorway without railing blocking exits', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Multi-Floor Spiral Tower', size: [18, 22, 20] },
      zones: {
        stairwell: {
          kind: 'stairwell',
          floorY: 1,
          from: [6, 1, 2],
          to: [10, 18, 6],
          openings: [
            { id: 'sw_f1', pos: [8, 2, 6], facing: 'south', kind: 'stair_exit', connectsTo: 'floor1' },
            { id: 'sw_f2', pos: [8, 9, 6], facing: 'south', kind: 'stair_exit', connectsTo: 'floor2' },
            { id: 'sw_f3', pos: [8, 16, 6], facing: 'south', kind: 'stair_exit', connectsTo: 'floor3' },
          ],
        },
        floor1: { kind: 'room', floorY: 2, from: [3, 2, 7], to: [13, 7, 15] },
        floor2: { kind: 'room', floorY: 9, from: [3, 9, 7], to: [13, 14, 15] },
        floor3: { kind: 'room', floorY: 16, from: [3, 16, 7], to: [13, 20, 15] },
      },
      passes: [
        {
          id: 'p1',
          ops: [
            // 3 stacked rooms + attached north stairwell shaft
            { op: 'box', from: [3, 1, 7], to: [13, 1, 15], block: 'oak_planks' },
            { op: 'box', from: [3, 8, 7], to: [13, 8, 15], block: 'oak_planks' },
            { op: 'box', from: [3, 15, 7], to: [13, 15, 15], block: 'oak_planks' },
            { op: 'box', from: [3, 2, 7], to: [13, 20, 15], block: 'stone_bricks', mode: 'walls' },
            { op: 'box', from: [5, 1, 1], to: [11, 20, 7], block: 'stone_bricks', mode: 'walls' },
            // Front door on floor 1 south wall
            { op: 'door', pos: [8, 2, 15], block: 'oak_door', facing: 'south' },
            // Archways connecting stairwell south wall (z=7) to all 3 floors
            { op: 'box', from: [7, 2, 7], to: [9, 4, 7], block: 'air' },
            { op: 'box', from: [7, 9, 7], to: [9, 11, 7], block: 'air' },
            { op: 'box', from: [7, 16, 7], to: [9, 18, 7], block: 'air' },
            // Spiral stair from y=1 height=14 with floors=[1, 8, 15] (1 + 14 = 15!)
            {
              op: 'spiral_stairs',
              center: [8, 1, 4],
              height: 14,
              radius: 2,
              clockwise: true,
              stepsPerTurn: 8,
              floors: [1, 8, 15],
              pillarBlock: 'polished_tuff',
              stairsBlock: 'spruce_stairs',
              slabBlock: 'spruce_slab',
              railingBlock: 'iron_bars',
              protectClearance: true,
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const g = compiled.grid;
    // Top floor y=15 MUST have a solid landing leading to south exit z=6..7, with NO iron_bars blocking [8, 16, 6..7]!
    expect(g.isAir(8, 15, 6)).toBe(false);
    expect(g.isAir(8, 16, 6)).toBe(true);
    expect(g.isAir(8, 17, 6)).toBe(true);
    // Floor 2 landing at y=8 MUST bridge to south exit z=6 with clear headroom and NO iron_bars blocking it!
    expect(g.isAir(8, 8, 6)).toBe(false);
    expect(g.isAir(8, 9, 6)).toBe(true);
    expect(g.isAir(8, 10, 6)).toBe(true);
  });

  it('auto-seals accidental 1-block air gaps above wall-mounted doors instead of leaving empty holes over doors', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'Door Header Seal', size: [12, 8, 12] },
      passes: [
        {
          id: 'p1',
          ops: [
            { op: 'box', from: [1, 0, 1], to: [10, 0, 10], block: 'oak_planks' },
            { op: 'box', from: [1, 1, 1], to: [10, 5, 10], block: 'stone_bricks', mode: 'walls' },
            // Carve an oversized 3-tall hole (y=1..3) for a 2-tall double door (classic AI bug!)
            { op: 'box', from: [5, 1, 10], to: [6, 3, 10], block: 'air' },
            { op: 'door', pos: [5, 1, 10], block: 'spruce_door', facing: 'south', hinge: 'left' },
            { op: 'door', pos: [6, 1, 10], block: 'spruce_door', facing: 'south', hinge: 'right' },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const g = compiled.grid;
    expect(g.getName(5, 1, 10)).toBe('minecraft:spruce_door');
    expect(g.getName(5, 2, 10)).toBe('minecraft:spruce_door');
    // Header at y=3 above BOTH doors must be sealed cleanly with flanking wall block (stone_bricks), NOT left as empty air!
    expect(g.getName(5, 3, 10)).toBe('minecraft:stone_bricks');
    expect(g.getName(6, 3, 10)).toBe('minecraft:stone_bricks');
  });

  it('auto-detects solid floor deck when AI sets zone.floorY to the slab Y and prevents sunk or floating furniture', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'FloorY Auto-Detect', size: [12, 8, 12] },
      zones: {
        // AI sets floorY=2 and from.y=2, where y=2 IS the solid oak_planks floor slab!
        study: { kind: 'room', floorY: 2, from: [1, 2, 1], to: [10, 6, 10] },
      },
      components: {
        desk: {
          front: 'south',
          key: { P: 'spruce_planks', L: 'lantern' },
          layers: [['PPP'], ['.L.']],
        },
      },
      passes: [
        {
          id: 'p1',
          ops: [
            { op: 'box', from: [1, 2, 1], to: [10, 2, 10], block: 'oak_planks' },
            { op: 'box', from: [1, 3, 1], to: [10, 6, 10], block: 'calcite', mode: 'walls' },
            { op: 'box', from: [1, 7, 1], to: [10, 7, 10], block: 'spruce_planks' },
            {
              op: 'room_trim',
              zone: 'study',
              floorBorderBlock: 'dark_oak_planks',
            },
            {
              op: 'place_in_zone',
              zone: 'study',
              component: 'desk',
              anchor: 'north_wall',
              align: 'center',
            },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const g = compiled.grid;
    // Floor border replaced the actual floor slab at y=2 (NOT y=1 below!)
    expect(g.getName(2, 2, 2)).toBe('minecraft:dark_oak_planks');
    expect(g.isAir(2, 1, 2)).toBe(true);
    // Desk sits cleanly ON TOP of the floor slab at y=3 (NOT sunk into y=2 and NOT floating at y=4!)
    expect(g.getName(5, 3, 2)).toBe('minecraft:spruce_planks');
    expect(g.getName(5, 4, 2)).toBe('minecraft:lantern');
  });

  it('prevents place_in_zone from stacking multiple pieces on top of each other by nudging to unoccupied space', () => {
    const bp = parseBuildBlueprint({
      version: '1.2',
      meta: { name: 'No Overlap Piles', size: [14, 8, 12] },
      zones: {
        hall: { kind: 'room', floorY: 1, from: [1, 1, 1], to: [12, 5, 10] },
      },
      components: {
        unitA: { front: 'south', key: { A: 'bookshelf' }, layers: [['AA'], ['AA']] },
        unitB: { front: 'south', key: { B: 'barrel' }, layers: [['BB'], ['BB']] },
      },
      passes: [
        {
          id: 'p1',
          ops: [
            { op: 'box', from: [1, 0, 1], to: [12, 0, 10], block: 'oak_planks' },
            { op: 'box', from: [1, 1, 1], to: [12, 5, 10], block: 'calcite', mode: 'walls' },
            { op: 'box', from: [1, 6, 1], to: [12, 6, 10], block: 'spruce_planks' },
            // Both request north_wall center — second MUST slide beside first, NOT overwrite/mash into it!
            { op: 'place_in_zone', zone: 'hall', component: 'unitA', anchor: 'north_wall', align: 'center' },
            { op: 'place_in_zone', zone: 'hall', component: 'unitB', anchor: 'north_wall', align: 'center' },
          ],
        },
      ],
    });

    const compiled = compileBlueprint(bp, registry);
    const g = compiled.grid;
    let shelves = 0;
    let barrels = 0;
    for (let x = 2; x <= 11; x++) {
      if (g.getName(x, 1, 2) === 'minecraft:bookshelf') shelves++;
      if (g.getName(x, 1, 2) === 'minecraft:barrel') barrels++;
    }
    expect(shelves).toBe(2);
    expect(barrels).toBe(2);
  });
});
