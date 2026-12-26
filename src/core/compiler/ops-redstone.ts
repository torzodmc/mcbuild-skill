import type { z } from 'zod';
import type {
  ContainerOpSchema,
  HopperChainOpSchema,
  RailTrackOpSchema,
  RedstoneComponentOpSchema,
  ResolvedOp,
  SignOpSchema,
  WaterStreamOpSchema,
} from '../schema.ts';
import type { Dir6, HorizontalDir, TileEntityItem, Vec3, VoxelVolume } from '../types.ts';
import { dirOffset, oppositeDir } from '../registry/transform.ts';
import type { CompileContext } from './compile-context.ts';

type SignOp = ResolvedOp<z.infer<typeof SignOpSchema>>;
type ContainerOp = ResolvedOp<z.infer<typeof ContainerOpSchema>>;
type RedstoneComponentOp = ResolvedOp<z.infer<typeof RedstoneComponentOpSchema>>;
type RailTrackOp = ResolvedOp<z.infer<typeof RailTrackOpSchema>>;
type HopperChainOp = ResolvedOp<z.infer<typeof HopperChainOpSchema>>;
type WaterStreamOp = ResolvedOp<z.infer<typeof WaterStreamOpSchema>>;

export function canonicalBlockEntityId(blockName: string): string {
  const n = blockName.startsWith('minecraft:') ? blockName : `minecraft:${blockName}`;
  if (n.endsWith('_shulker_box') || n === 'minecraft:shulker_box') return 'minecraft:shulker_box';
  if (n === 'minecraft:spawner') return 'minecraft:mob_spawner';
  if (n.endsWith('_hanging_sign')) return 'minecraft:hanging_sign';
  if (n.endsWith('_sign')) return 'minecraft:sign';
  if (n.endsWith('_banner')) return 'minecraft:banner';
  if (n.endsWith('_bed')) return 'minecraft:bed';
  return n;
}

export function normalizeItemStacks(
  rawItems: Array<{ slot?: number; id: string; count: number; customName?: string }>,
  maxSlots = 54
): TileEntityItem[] {
  const used = new Set<number>();
  for (const it of rawItems) {
    if (it.slot !== undefined) used.add(it.slot);
  }
  let nextSlot = 0;
  const out: TileEntityItem[] = [];
  for (const it of rawItems) {
    let slot = it.slot;
    if (slot === undefined) {
      while (used.has(nextSlot) && nextSlot < maxSlots) nextSlot++;
      slot = Math.min(nextSlot, maxSlots - 1);
      used.add(slot);
      nextSlot++;
    }
    out.push({
      slot,
      id: it.id.startsWith('minecraft:') ? it.id : `minecraft:${it.id}`,
      count: it.count,
      ...(it.customName ? { customName: it.customName } : {}),
    });
  }
  return out;
}

function deltaToDir6(dx: number, dy: number, dz: number): Dir6 | null {
  if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) !== 1) return null;
  if (dx === 1) return 'east';
  if (dx === -1) return 'west';
  if (dy === 1) return 'up';
  if (dy === -1) return 'down';
  if (dz === 1) return 'south';
  if (dz === -1) return 'north';
  return null;
}

export function executeSignOp(
  grid: VoxelVolume,
  op: SignOp,
  ctx: CompileContext,
  seed: number
): void {
  const [x, y, z] = op.pos;
  const props: Record<string, string> = {};
  const locks: string[] = [];

  if (op.facing) {
    props.facing = op.facing;
    locks.push('facing');
  } else if (op.rotation !== undefined) {
    props.rotation = String(op.rotation);
    locks.push('rotation');
  }

  // Build string with bracket properties if facing/rotation specified so contextual wall_sign triggers
  const propStr = Object.entries(props)
    .map(([k, v]) => `${k}=${v}`)
    .join(',');
  const rawBlock = propStr ? `${op.block}[${propStr}]` : op.block;

  const placed = ctx.placeSpec(grid, x, y, z, rawBlock, seed, op.mask, undefined, locks, 'sign');
  if (placed) {
    const isHanging = op.block.includes('hanging_sign');
    grid.setTileEntity([x, y, z], {
      id: isHanging ? 'minecraft:hanging_sign' : 'minecraft:sign',
      signLines: [...op.lines, '', '', '', ''].slice(0, 4),
    });
  }
}

export function executeContainerOp(
  grid: VoxelVolume,
  op: ContainerOp,
  ctx: CompileContext,
  seed: number
): void {
  const [x, y, z] = op.pos;
  const overrideProps: Record<string, string> = {};
  const locks: string[] = [];
  if (op.facing) {
    overrideProps.facing = op.facing;
    locks.push('facing');
  }
  const placed = ctx.placeSpec(
    grid,
    x,
    y,
    z,
    op.block,
    seed,
    op.mask,
    overrideProps,
    locks,
    'container'
  );
  if (placed) {
    const placedState = grid.get(x, y, z);
    grid.setTileEntity([x, y, z], {
      id: canonicalBlockEntityId(placedState.name),
      items: normalizeItemStacks(op.items),
    });
  }
}

export function executeRedstoneComponentOp(
  grid: VoxelVolume,
  op: RedstoneComponentOp,
  ctx: CompileContext,
  seed: number
): void {
  const [x, y, z] = op.pos;

  switch (op.kind) {
    case 'repeater': {
      // Mojang DiodeBlock facing = INPUT side (opposite signalDir!)
      const sigDir: HorizontalDir = op.signalDir ?? 'north';
      const facing = oppositeDir(sigDir);
      ctx.placeSpec(
        grid,
        x,
        y,
        z,
        'minecraft:repeater',
        seed,
        op.mask,
        {
          facing,
          delay: String(op.delay ?? 1),
          locked: op.locked ? 'true' : 'false',
        },
        ['facing', 'delay', 'locked'],
        'redstone_component(repeater)'
      );
      break;
    }

    case 'comparator': {
      // Mojang DiodeBlock facing = INPUT side (readsFrom!)
      const facing: HorizontalDir =
        op.readsFrom ?? (op.signalDir ? oppositeDir(op.signalDir) : 'north');
      ctx.placeSpec(
        grid,
        x,
        y,
        z,
        'minecraft:comparator',
        seed,
        op.mask,
        {
          facing,
          mode: op.mode ?? 'compare',
        },
        ['facing', 'mode'],
        'redstone_component(comparator)'
      );
      break;
    }

    case 'observer': {
      const facing: Dir6 = op.watches ?? 'north';
      ctx.placeSpec(
        grid,
        x,
        y,
        z,
        'minecraft:observer',
        seed,
        op.mask,
        { facing },
        ['facing'],
        'redstone_component(observer)'
      );
      break;
    }

    case 'piston':
    case 'sticky_piston': {
      const facing: Dir6 = op.pushesTo ?? op.signalDir ?? 'north';
      ctx.placeSpec(
        grid,
        x,
        y,
        z,
        `minecraft:${op.kind}`,
        seed,
        op.mask,
        { facing },
        ['facing'],
        `redstone_component(${op.kind})`
      );
      break;
    }

    case 'dispenser':
    case 'dropper': {
      const facing: Dir6 = op.firesTo ?? op.pushesTo ?? op.signalDir ?? 'north';
      const placed = ctx.placeSpec(
        grid,
        x,
        y,
        z,
        `minecraft:${op.kind}`,
        seed,
        op.mask,
        { facing },
        ['facing'],
        `redstone_component(${op.kind})`
      );
      if (placed && op.items && op.items.length > 0) {
        grid.setTileEntity([x, y, z], {
          id: `minecraft:${op.kind}`,
          items: normalizeItemStacks(op.items, 9),
        });
      }
      break;
    }

    case 'hopper': {
      const facing = op.outputsTo ?? 'down';
      const placed = ctx.placeSpec(
        grid,
        x,
        y,
        z,
        'minecraft:hopper',
        seed,
        op.mask,
        { facing },
        ['facing'],
        'redstone_component(hopper)'
      );
      if (placed && op.items && op.items.length > 0) {
        grid.setTileEntity([x, y, z], {
          id: 'minecraft:hopper',
          items: normalizeItemStacks(op.items, 5),
        });
      }
      break;
    }

    case 'crafter': {
      const front: Dir6 = op.firesTo ?? op.pushesTo ?? 'north';
      const orientation =
        front === 'up' ? 'up_north' : front === 'down' ? 'down_north' : `${front}_up`;
      const placed = ctx.placeSpec(
        grid,
        x,
        y,
        z,
        'minecraft:crafter',
        seed,
        op.mask,
        { orientation },
        ['orientation'],
        'redstone_component(crafter)'
      );
      if (placed && ((op.items && op.items.length > 0) || (op.disabledSlots && op.disabledSlots.length > 0))) {
        grid.setTileEntity([x, y, z], {
          id: 'minecraft:crafter',
          items: op.items ? normalizeItemStacks(op.items, 9) : [],
          disabledSlots: op.disabledSlots ? [...op.disabledSlots] : undefined,
        });
      }
      break;
    }

    case 'copper_bulb': {
      const props: Record<string, string> = { lit: op.lit ? 'true' : 'false' };
      const locks = ['lit'];
      if (op.powered !== undefined) {
        props.powered = op.powered ? 'true' : 'false';
        locks.push('powered');
      }
      ctx.placeSpec(
        grid,
        x,
        y,
        z,
        'minecraft:copper_bulb',
        seed,
        op.mask,
        props,
        locks,
        'redstone_component(copper_bulb)'
      );
      break;
    }
  }
}

export function executeRailTrackOp(
  grid: VoxelVolume,
  op: RailTrackOp,
  ctx: CompileContext,
  seed: number
): void {
  const poweredSet = new Set(op.poweredIndices ?? []);
  const detectorSet = new Set(op.detectorIndices ?? []);
  const activatorSet = new Set(op.activatorIndices ?? []);

  for (let i = 0; i < op.path.length; i++) {
    const [rx, ry, rz] = op.path[i];
    if (op.supportBlock && ry > 0) {
      ctx.placeSpec(
        grid,
        rx,
        ry - 1,
        rz,
        op.supportBlock,
        seed + i,
        'only_air',
        undefined,
        undefined,
        'rail_track(support)'
      );
    }
    let railBlock = 'minecraft:rail';
    if (poweredSet.has(i)) railBlock = 'minecraft:powered_rail';
    else if (detectorSet.has(i)) railBlock = 'minecraft:detector_rail';
    else if (activatorSet.has(i)) railBlock = 'minecraft:activator_rail';

    // Leave `shape` unlocked so auto-state resolves ascending_*, straight, and curves!
    ctx.placeSpec(
      grid,
      rx,
      ry,
      rz,
      railBlock,
      seed + i,
      op.mask,
      undefined,
      undefined,
      'rail_track'
    );
  }
}

export function executeHopperChainOp(
  grid: VoxelVolume,
  op: HopperChainOp,
  ctx: CompileContext,
  seed: number
): void {
  for (let i = 0; i < op.path.length; i++) {
    const cur: Vec3 = op.path[i];
    const nextTarget: Vec3 = i < op.path.length - 1 ? op.path[i + 1] : op.into;
    const dx = nextTarget[0] - cur[0];
    const dy = nextTarget[1] - cur[1];
    const dz = nextTarget[2] - cur[2];
    const dir = deltaToDir6(dx, dy, dz);

    if (!dir || dir === 'up') {
      ctx.warnings.push({
        severity: 'error',
        code: 'INVALID_HOPPER_CHAIN',
        pos: cur,
        block: 'minecraft:hopper',
        message:
          dir === 'up'
            ? `Hopper at [${cur.join(', ')}] cannot push upward into [${nextTarget.join(', ')}].`
            : `Hopper at [${cur.join(', ')}] is not orthogonally adjacent to target [${nextTarget.join(', ')}].`,
        suggestion: 'Ensure consecutive hopper_chain coordinates differ by 1 step on X, Z, or -Y.',
      });
      continue;
    }

    ctx.placeSpec(
      grid,
      cur[0],
      cur[1],
      cur[2],
      'minecraft:hopper',
      seed,
      op.mask,
      { facing: dir },
      ['facing'],
      'hopper_chain'
    );
  }
}

export function executeWaterStreamOp(
  grid: VoxelVolume,
  op: WaterStreamOp,
  ctx: CompileContext,
  seed: number
): void {
  const [sx, sy, sz] = op.source;
  const [dx, , dz] = dirOffset(op.direction);
  const length = op.length ?? 8;

  for (let i = 0; i < length; i++) {
    const wx = sx + dx * i;
    const wz = sz + dz * i;
    if (op.channelBlock) {
      ctx.placeSpec(
        grid,
        wx,
        sy - 1,
        wz,
        op.channelBlock,
        seed,
        op.mask,
        undefined,
        undefined,
        'water_stream(channel)'
      );
    }
    ctx.placeSpec(
      grid,
      wx,
      sy,
      wz,
      'minecraft:water',
      seed,
      op.mask,
      { level: String(i) },
      ['level'],
      'water_stream'
    );
  }
}
