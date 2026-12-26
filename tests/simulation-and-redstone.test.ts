import { describe, expect, it, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { RawBlocksJson } from '../src/core/types.ts';
import { BlockRegistry } from '../src/core/registry/block-registry.ts';
import { parseBuildBlueprint } from '../src/core/schema.ts';
import { compileBlueprint } from '../src/core/compiler/compile.ts';
import {
  SimulationEngine,
  computeContainerComparatorSignal,
} from '../src/core/sim/simulation-engine.ts';

let registry: BlockRegistry;

beforeAll(() => {
  const raw = JSON.parse(
    readFileSync(resolve(process.cwd(), 'public/mcmeta/blocks.json'), 'utf8')
  ) as RawBlocksJson;
  registry = new BlockRegistry(raw);
});

function compileAndSim(bpJson: unknown, seed = 42) {
  const bp = parseBuildBlueprint(bpJson);
  const compiled = compileBlueprint(bp, registry);
  const sim = new SimulationEngine(compiled.grid, registry, {
    config: compiled.simulation,
    seed,
  });
  return { bp, compiled, sim };
}

describe('Hardcore Java 1.21.4 Redstone, Fluid, Rail, Hopper & Mob Farm Simulation', () => {
  it('auto-shapes 45-degree ascending rails and curved turns via rail_track', () => {
    const { compiled } = compileAndSim({
      meta: { name: 'Sloped Rail Test', mode: 'technical', size: [12, 8, 8] },
      passes: [
        {
          id: 'track',
          ops: [
            { op: 'box', from: [0, 0, 0], to: [11, 0, 7], block: 'stone' },
            // Rising staircase eastbound: y=1 at x=2, y=2 at x=3, y=3 at x=4, then corner south at x=5,y=3
            { op: 'set', pos: [3, 1, 3], block: 'stone' },
            { op: 'box', from: [4, 1, 3], to: [6, 2, 5], block: 'stone' },
            {
              op: 'rail_track',
              path: [
                [1, 1, 3],
                [2, 1, 3],
                [3, 2, 3],
                [4, 3, 3],
                [5, 3, 3],
                [5, 3, 4],
                [5, 3, 5],
              ],
              poweredIndices: [1, 2],
            },
          ],
        },
      ],
    });

    expect(compiled.grid.get(2, 1, 3).name).toBe('minecraft:powered_rail');
    expect(compiled.grid.get(2, 1, 3).properties.shape).toBe('ascending_east');
    expect(compiled.grid.get(3, 2, 3).name).toBe('minecraft:powered_rail');
    expect(compiled.grid.get(3, 2, 3).properties.shape).toBe('ascending_east');
    expect(compiled.grid.get(4, 3, 3).properties.shape).toBe('east_west');
    // Regular rail curves from west (4,3,3) to south (5,3,4)
    expect(compiled.grid.get(5, 3, 3).properties.shape).toBe('south_west');
    expect(compiled.grid.get(5, 3, 4).properties.shape).toBe('north_south');
  });

  it('enforces transparent-block upward-only redstone diode, repeater locking, and comparator subtract/read-through', () => {
    const { sim } = compileAndSim({
      meta: { name: 'Circuit Rules Test', mode: 'technical', size: [14, 7, 10] },
      passes: [
        {
          id: 'circuits',
          ops: [
            { op: 'box', from: [0, 0, 0], to: [13, 0, 9], block: 'stone' },

            // 1. Transparent diode: glass at (7,1,2) with dust stepping UP from (6,1,2) -> (7,2,2),
            //    must NOT step DOWN from (7,2,2) -> (8,1,2)!
            { op: 'set', pos: [5, 1, 2], block: 'redstone_block' },
            { op: 'set', pos: [6, 1, 2], block: 'redstone_wire' },
            { op: 'set', pos: [7, 1, 2], block: 'glass' },
            { op: 'set', pos: [7, 2, 2], block: 'redstone_wire' },
            { op: 'set', pos: [8, 1, 2], block: 'redstone_wire' },

            // 2. Repeater side-lock at (4,1,5) outputting east, locked from north by repeater at (4,1,4)
            { op: 'set', pos: [3, 1, 5], block: 'lever[face=floor,facing=east,powered=true]' },
            { op: 'redstone_component', kind: 'repeater', pos: [4, 1, 5], signalDir: 'east', delay: 1 },
            { op: 'set', pos: [4, 1, 3], block: 'lever[face=floor,facing=south,powered=false]' },
            { op: 'redstone_component', kind: 'repeater', pos: [4, 1, 4], signalDir: 'south', delay: 1 },

            // 3. Comparator reading barrel THROUGH an opaque stone block in subtract mode
            {
              op: 'container',
              block: 'barrel',
              pos: [8, 1, 7],
              facing: 'up',
              items: [{ slot: 0, item: 'minecraft:iron_ingot', count: 64 }],
            },
            { op: 'set', pos: [9, 1, 7], block: 'stone' },
            { op: 'redstone_component', kind: 'comparator', pos: [10, 1, 7], readsFrom: 'west', mode: 'subtract' },
            { op: 'set', pos: [11, 1, 7], block: 'redstone_wire' },
          ],
        },
      ],
    });

    // Comparator math sanity check (ImpulseSV threshold: 45 items = signal 2, 46 items = signal 3 in 5-slot hopper)
    expect(
      computeContainerComparatorSignal([{ slot: 0, id: 'minecraft:iron_ingot', count: 45 }], 5)
    ).toBe(2);
    expect(
      computeContainerComparatorSignal([{ slot: 0, id: 'minecraft:iron_ingot', count: 46 }], 5)
    ).toBe(3);

    // First let repeater (4,1,5) power ON, then engage locking lever (4,1,3), then cut input (3,1,5)!
    sim.stepTicks(6);
    expect(sim.grid.get(4, 1, 5).properties.powered).toBe('true');
    expect(sim.grid.get(4, 1, 5).properties.locked).toBe('false');

    // Engage side-lock lever at (4,1,3)
    sim.interactBlock([4, 1, 3]);
    sim.stepTicks(6);

    // Glass step-up transmits UP from (6,1,2) onto (7,2,2), but does NOT travel DOWN onto (8,1,2)!
    expect(Number(sim.grid.get(6, 1, 2).properties.power)).toBeGreaterThanOrEqual(14);
    expect(Number(sim.grid.get(7, 2, 2).properties.power)).toBeGreaterThanOrEqual(13);
    expect(Number(sim.grid.get(8, 1, 2).properties.power)).toBe(0);

    // Repeater at (4,1,5) is locked AND powered; turn OFF input lever at (3,1,5) -> must STAY powered!
    expect(sim.grid.get(4, 1, 5).properties.locked).toBe('true');
    expect(sim.grid.get(4, 1, 5).properties.powered).toBe('true');
    sim.interactBlock([3, 1, 5]);
    sim.stepTicks(8);
    expect(sim.grid.get(4, 1, 5).properties.locked).toBe('true');
    expect(sim.grid.get(4, 1, 5).properties.powered).toBe('true');

    // Comparator reads barrel (64 items in 27 slots -> signal 1) through opaque stone at (9,1,7)
    expect(sim.grid.get(10, 1, 7).properties.powered).toBe('true');
    expect(Number(sim.grid.get(11, 1, 7).properties.power)).toBe(1);
  });

  it('simulates copper bulb T-flip-flop, sticky piston slime vs honey isolation, obsidian slide, and 1.21.4 crafter', () => {
    const { sim } = compileAndSim({
      meta: { name: 'Piston Bulb Crafter Test', mode: 'technical', size: [14, 7, 10] },
      passes: [
        {
          id: 'machines',
          ops: [
            { op: 'box', from: [0, 0, 0], to: [13, 0, 9], block: 'stone' },

            // 1. Copper bulb T-flip-flop at (2,1,2) driven by stone_button at (1,1,2)
            { op: 'set', pos: [1, 1, 2], block: 'stone_button[face=floor,facing=east]' },
            { op: 'set', pos: [2, 1, 2], block: 'copper_bulb' },

            // 2. Sticky piston pushing slime+gold_block over obsidian WITHOUT dragging obsidian or honey_block!
            { op: 'set', pos: [3, 0, 5], block: 'obsidian' },
            { op: 'set', pos: [4, 0, 5], block: 'obsidian' },
            { op: 'set', pos: [1, 1, 5], block: 'lever[face=floor,facing=east,powered=false]' },
            { op: 'set', pos: [2, 1, 5], block: 'sticky_piston[facing=east]' },
            { op: 'set', pos: [3, 1, 5], block: 'slime_block' },
            { op: 'set', pos: [3, 1, 6], block: 'gold_block' },
            { op: 'set', pos: [3, 1, 4], block: 'honey_block' },

            // 3. 1.21.4 Crafter with 9x iron_ingot crafting 1x iron_block into barrel at (10,1,5)
            { op: 'set', pos: [8, 1, 5], block: 'lever[face=floor,facing=east,powered=false]' },
            {
              op: 'redstone_component',
              kind: 'crafter',
              pos: [9, 1, 5],
              firesTo: 'east',
              items: Array.from({ length: 9 }, (_, slot) => ({
                slot,
                item: 'minecraft:iron_ingot',
                count: 1,
              })),
            },
            { op: 'set', pos: [10, 1, 5], block: 'barrel[facing=west]' },
          ],
        },
      ],
    });

    // Press button twice -> copper bulb toggles ON then stays ON after button release, then toggles OFF on 2nd press!
    expect(sim.grid.get(2, 1, 2).properties.lit).toBe('false');
    sim.interactBlock([1, 1, 2]);
    sim.stepTicks(25);
    expect(sim.grid.get(2, 1, 2).properties.lit).toBe('true');
    sim.interactBlock([1, 1, 2]);
    sim.stepTicks(25);
    expect(sim.grid.get(2, 1, 2).properties.lit).toBe('false');

    // Flip piston lever ON -> slime_block (3,1,5) & gold_block (3,1,6) move to x=4,
    // obsidian below stays immovable, and honey_block stays unglued at (3,1,4)!
    sim.interactBlock([1, 1, 5]);
    sim.stepTicks(6);
    expect(sim.grid.get(2, 1, 5).properties.extended).toBe('true');
    expect(sim.grid.get(3, 1, 5).name).toBe('minecraft:piston_head');
    expect(sim.grid.get(4, 1, 5).name).toBe('minecraft:slime_block');
    expect(sim.grid.get(4, 1, 6).name).toBe('minecraft:gold_block');
    expect(sim.grid.get(3, 1, 4).name).toBe('minecraft:honey_block');
    expect(sim.grid.get(3, 0, 5).name).toBe('minecraft:obsidian');

    // Flip crafter lever ON -> crafts 9 iron_ingot -> 1 iron_block inside barrel (10,1,5)!
    sim.interactBlock([8, 1, 5]);
    sim.stepTicks(6);
    const barrelInfo = sim.inspectBlock([10, 1, 5]);
    expect(barrelInfo?.container?.items.some((s) => s.id === 'minecraft:iron_block' && s.count === 1)).toBe(true);
  });

  it('simulates water 8-block flow, cobblestone generator, obsidian mixing, and soul sand bubble columns', () => {
    const { sim } = compileAndSim({
      meta: { name: 'Fluids Test', mode: 'technical', size: [14, 8, 12] },
      passes: [
        {
          id: 'fluids',
          ops: [
            { op: 'box', from: [0, 0, 0], to: [13, 1, 11], block: 'stone' },
            // Water trough at y=2: x=1..10, z=2 with stone walls at z=1 and z=3
            { op: 'box', from: [0, 2, 1], to: [11, 2, 1], block: 'stone' },
            { op: 'box', from: [0, 2, 3], to: [11, 2, 3], block: 'stone' },
            { op: 'set', pos: [0, 2, 2], block: 'stone' },
            { op: 'set', pos: [1, 2, 2], block: 'water[level=0]' },

            // Classic Java Cobblestone Generator at y=2, z=6:
            // water at (1,2,6), step-down pit at (2,1,6) so water flows down into (2,1,6) instead of (3,2,6),
            // lava source at (4,2,6) flows west into (3,2,6) -> hits water at (2,2,6) -> COBBLESTONE at (3,2,6)!
            { op: 'box', from: [0, 2, 5], to: [5, 2, 7], block: 'stone' },
            { op: 'box', from: [1, 2, 6], to: [4, 2, 6], block: 'air' },
            { op: 'set', pos: [2, 1, 6], block: 'air' },
            { op: 'set', pos: [1, 2, 6], block: 'water[level=0]' },
            { op: 'set', pos: [4, 2, 6], block: 'lava[level=0]' },

            // Obsidian mixing at y=2, z=9: water at (1,2,9) reaches lava source at (3,2,9) -> OBSIDIAN!
            { op: 'box', from: [0, 2, 8], to: [4, 2, 10], block: 'stone' },
            { op: 'box', from: [1, 2, 9], to: [3, 2, 9], block: 'air' },
            { op: 'set', pos: [1, 2, 9], block: 'water[level=0]' },
            { op: 'set', pos: [3, 2, 9], block: 'lava[level=0]' },

            // Soul sand bubble column shaft at (9, 2..5, 6)
            { op: 'box', from: [8, 2, 5], to: [10, 5, 7], block: 'glass' },
            { op: 'set', pos: [9, 1, 6], block: 'soul_sand' },
            { op: 'box', from: [9, 2, 6], to: [9, 5, 6], block: 'water[level=0]' },
          ],
        },
      ],
    });

    sim.stepTicks(90);

    // Water spreads exact 8 blocks (x=1 level 0 -> x=8 level 7, x=9 remains air!)
    expect(sim.grid.get(1, 2, 2).name).toBe('minecraft:water');
    expect(sim.grid.get(8, 2, 2).name).toBe('minecraft:water');
    expect(sim.grid.get(8, 2, 2).properties.level).toBe('7');
    expect(sim.grid.get(9, 2, 2).name).toBe('minecraft:air');

    // Cobblestone formed at (3,2,6) where flowing lava touched water while lava source at (4,2,6) stayed intact!
    expect(sim.grid.get(3, 2, 6).name).toBe('minecraft:cobblestone');
    expect(sim.grid.get(4, 2, 6).name).toBe('minecraft:lava');

    // Water flowing into lava source at (3,2,9) formed OBSIDIAN!
    expect(sim.grid.get(3, 2, 9).name).toBe('minecraft:obsidian');

    // Soul sand converted water column into upward bubble_column[drag=false]
    expect(sim.grid.get(9, 2, 6).name).toBe('minecraft:bubble_column');
    expect(sim.grid.get(9, 2, 6).properties.drag).toBe('false');
    expect(sim.grid.get(9, 5, 6).name).toBe('minecraft:bubble_column');
  });

  it('simulates fall damage vs Iron Golem immunity, hopper minecart through-block pickup, and sloped rail boarding/ejection', () => {
    const { sim } = compileAndSim({
      meta: { name: 'Entity Physics Test', mode: 'technical', size: [14, 28, 10] },
      passes: [
        {
          id: 'arena',
          ops: [
            { op: 'box', from: [0, 0, 0], to: [13, 0, 9], block: 'stone' },

            // Hopper minecart under a SOLID grass_block at (3,2,2) with dropped wool above at (3,3,2)
            { op: 'set', pos: [3, 1, 2], block: 'rail' },
            { op: 'set', pos: [3, 2, 2], block: 'grass_block' },

            // Sloped rail viaduct with bumper at x=1, ascending x=3..4, powered activator_rail at x=6
            { op: 'set', pos: [1, 1, 6], block: 'stone' },
            { op: 'set', pos: [4, 1, 6], block: 'stone' },
            { op: 'box', from: [5, 1, 6], to: [9, 2, 6], block: 'stone' },
            { op: 'set', pos: [2, 0, 6], block: 'redstone_block' },
            { op: 'set', pos: [6, 2, 6], block: 'redstone_block' },
            {
              op: 'rail_track',
              path: [
                [2, 1, 6],
                [3, 1, 6],
                [4, 2, 6],
                [5, 3, 6],
                [6, 3, 6],
                [7, 3, 6],
                [8, 3, 6],
              ],
              poweredIndices: [0, 1, 2],
              activatorIndices: [4],
            },
          ],
        },
      ],
      simulation: {
        entities: [
          { type: 'hopper_minecart', pos: [3.5, 1.1, 2.5] },
          { type: 'item', pos: [3.5, 3.3, 2.5], item: 'minecraft:white_wool', count: 3 },
          // Zombie dropped from y=25 onto y=1 stone (fallDist=24 -> 21 dmg -> fatal!)
          { type: 'zombie', pos: [10.5, 25.0, 2.5] },
          // Iron Golem dropped from y=25 onto y=1 stone (immune to fall damage -> full 100 HP!)
          { type: 'iron_golem', pos: [12.0, 25.0, 2.5] },
          // Minecart + Zombie waiting on track to board, climb 45° ramp, and eject at activator rail
          { type: 'minecart', pos: [2.5, 1.1, 6.5], velocity: [0.32, 0, 0] },
          { type: 'zombie', pos: [3.2, 1.0, 6.5] },
        ],
      },
    });

    let sawAscendingPitch = false;
    let sawZombieSeated = false;
    let sawZombieEjectedAtTop = false;

    for (let t = 0; t < 120; t++) {
      sim.stepTick();
      const riderCart = sim.entities.find((e) => e.kind === 'minecart' && e.minecart?.variant === 'minecart');
      if (riderCart?.minecart) {
        if (Math.abs(riderCart.minecart.railPitch) > 0.5 && riderCart.minecart.railShape.startsWith('ascending_')) {
          sawAscendingPitch = true;
        }
        if (riderCart.minecart.passengerId) {
          sawZombieSeated = true;
        } else if (sawZombieSeated && riderCart.x >= 6.0 && riderCart.y >= 2.8) {
          sawZombieEjectedAtTop = true;
        }
      }
    }

    // 1. Hopper Minecart sucked white_wool THROUGH the full solid grass_block!
    const hopperCart = sim.entities.find((e) => e.kind === 'minecart' && e.minecart?.variant === 'hopper_minecart');
    expect(hopperCart?.minecart?.items.some((i) => i.id === 'minecraft:white_wool' && i.count === 3)).toBe(true);

    // 2. Dropped Zombie died of fall damage while Iron Golem survived with full 100 HP!
    const ironGolem = sim.entities.find((e) => e.kind === 'mob' && e.mob?.mobType === 'iron_golem');
    expect(ironGolem).toBeDefined();
    expect(ironGolem?.mob?.hp).toBe(100);
    expect(sim.totalMobsKilled).toBeGreaterThanOrEqual(1);

    // 3. Minecart boarded Zombie, tilted 45° on ascending rail, and ejected Zombie on powered Activator Rail!
    expect(sawZombieSeated).toBe(true);
    expect(sawAscendingPitch).toBe(true);
    expect(sawZombieEjectedAtTop).toBe(true);
  });

  it('verifies all 5 live farm & redstone showcase blueprints produce real loot in chests', () => {
    const farmChecks: Array<{ file: string; ticks: number; expectedItem: string; minCount: number }> = [
      {
        file: 'public/samples/iron-golem-farm.mcbuild.json',
        ticks: 650,
        expectedItem: 'minecraft:iron_ingot',
        minCount: 3,
      },
      {
        file: 'public/samples/rail-mob-pickup-grinder.mcbuild.json',
        ticks: 550,
        expectedItem: 'minecraft:rotten_flesh',
        minCount: 1,
      },
      {
        file: 'public/samples/auto-wool-and-piston-farm.mcbuild.json',
        ticks: 450,
        expectedItem: 'wool',
        minCount: 4,
      },
      {
        file: 'public/samples/auto-storage-sorter-8slice.mcbuild.json',
        ticks: 450,
        expectedItem: 'minecraft:iron_ingot',
        minCount: 4,
      },
      {
        file: 'public/samples/observer-sugarcane-farm.mcbuild.json',
        ticks: 450,
        expectedItem: 'minecraft:sugar_cane',
        minCount: 4,
      },
    ];

    for (const check of farmChecks) {
      const raw = JSON.parse(readFileSync(resolve(process.cwd(), check.file), 'utf8'));
      const { sim } = compileAndSim(raw, 133742);
      sim.stepTicks(check.ticks);
      const stats = sim.getStats();
      const matchingCount = stats.collectedLoot
        .filter((l) => l.item.includes(check.expectedItem))
        .reduce((sum, l) => sum + l.count, 0);
      expect(matchingCount, `${check.file} collected ${JSON.stringify(stats.collectedLoot)}`).toBeGreaterThanOrEqual(
        check.minCount
      );
    }
  });
});
