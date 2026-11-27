import type { z } from 'zod';
import type {
  ContainerOpSchema,
  HopperChainOpSchema,
  RedstoneComponentOpSchema,
  ResolvedOp,
  SignOpSchema,
  WaterStreamOpSchema,
} from '../schema.ts';
import type { Dir6, HorizontalDir, Vec3 } from '../types.ts';
import { dirOffset, oppositeDir } from '../registry/transform.ts';
import type { VoxelGrid } from '../voxel-grid.ts';
import type { CompileContext } from './compile-context.ts';

type SignOp = ResolvedOp<z.infer<typeof SignOpSchema>>;
type ContainerOp = ResolvedOp<z.infer<typeof ContainerOpSchema>>;
type RedstoneComponentOp = ResolvedOp<z.infer<typeof RedstoneComponentOpSchema>>;
type HopperChainOp = ResolvedOp<z.infer<typeof HopperChainOpSchema>>;
type WaterStreamOp = ResolvedOp<z.infer<typeof WaterStreamOpSchema>>;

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
  grid: VoxelGrid,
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
  grid: VoxelGrid,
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
      id: placedState.name,
      items: op.items.map((it) => ({ ...it })),
    });
  }
}

export function executeRedstoneComponentOp(
  grid: VoxelGrid,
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

    case 'hopper': {
      const facing = op.outputsTo ?? 'down';
      ctx.placeSpec(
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
      break;
    }

    case 'crafter': {
      const front: Dir6 = op.firesTo ?? op.pushesTo ?? 'north';
      const orientation =
        front === 'up' ? 'up_north' : front === 'down' ? 'down_north' : `${front}_up`;
      ctx.placeSpec(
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
      break;
    }

    case 'copper_bulb': {
      ctx.placeSpec(
        grid,
        x,
        y,
        z,
        'minecraft:copper_bulb',
        seed,
        op.mask,
        { lit: op.lit ? 'true' : 'false' },
        ['lit'],
        'redstone_component(copper_bulb)'
      );
      break;
    }
  }
}

export function executeHopperChainOp(
  grid: VoxelGrid,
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
  grid: VoxelGrid,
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
