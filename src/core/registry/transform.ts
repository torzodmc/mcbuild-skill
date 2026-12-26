import type {
  CanonicalBlockState,
  HorizontalDir,
  MirrorAxis,
  Rotation,
  Vec3,
} from '../types.ts';
import { sortProperties } from './block-registry.ts';

const CW_HORIZONTAL: Record<HorizontalDir, HorizontalDir> = {
  north: 'east',
  east: 'south',
  south: 'west',
  west: 'north',
};

export function rotateHorizontalDir(dir: HorizontalDir, stepsCW: number): HorizontalDir {
  const normalized = ((stepsCW % 4) + 4) % 4;
  let cur: HorizontalDir = dir;
  for (let i = 0; i < normalized; i++) {
    cur = CW_HORIZONTAL[cur];
  }
  return cur;
}

export function oppositeDir(dir: HorizontalDir): HorizontalDir {
  switch (dir) {
    case 'north':
      return 'south';
    case 'south':
      return 'north';
    case 'east':
      return 'west';
    case 'west':
      return 'east';
  }
}

export function dirOffset(dir: HorizontalDir | 'up' | 'down'): Vec3 {
  switch (dir) {
    case 'north':
      return [0, 0, -1];
    case 'south':
      return [0, 0, 1];
    case 'east':
      return [1, 0, 0];
    case 'west':
      return [-1, 0, 0];
    case 'up':
      return [0, 1, 0];
    case 'down':
      return [0, -1, 0];
  }
}

export function transformSize(localSize: Vec3, rotate: Rotation): Vec3 {
  if (rotate === 90 || rotate === 270) {
    return [localSize[2], localSize[1], localSize[0]];
  }
  return [localSize[0], localSize[1], localSize[2]];
}

/**
 * Transforms a local integer coordinate inside a bounding box [0..sx-1, 0..sy-1, 0..sz-1]:
 * applies mirror first, then clockwise Y-rotation (looking from +Y down onto X-Z).
 */
export function transformCoord(
  localPos: Vec3,
  localSize: Vec3,
  rotate: Rotation,
  mirror: MirrorAxis
): Vec3 {
  let [x, y, z] = localPos;
  const [sx, , sz] = localSize;

  if (mirror === 'x') {
    x = sx - 1 - x;
  } else if (mirror === 'z') {
    z = sz - 1 - z;
  }

  switch (rotate) {
    case 0:
      return [x, y, z];
    case 90:
      return [sz - 1 - z, y, x];
    case 180:
      return [sx - 1 - x, y, sz - 1 - z];
    case 270:
      return [z, y, sx - 1 - x];
  }
}

function flipLeftRightWord(val: string): string {
  if (val === 'left') return 'right';
  if (val === 'right') return 'left';
  if (val === 'inner_left') return 'inner_right';
  if (val === 'inner_right') return 'inner_left';
  if (val === 'outer_left') return 'outer_right';
  if (val === 'outer_right') return 'outer_left';
  return val;
}

function mirrorHorizontalProperty(val: string, mirror: MirrorAxis): string {
  if (mirror === 'x') {
    if (val === 'east') return 'west';
    if (val === 'west') return 'east';
  } else if (mirror === 'z') {
    if (val === 'north') return 'south';
    if (val === 'south') return 'north';
  }
  return val;
}

export function transformHorizontalDir(
  dir: HorizontalDir,
  rotate: Rotation,
  mirror: MirrorAxis
): HorizontalDir {
  const mirrored = mirrorHorizontalProperty(dir, mirror) as HorizontalDir;
  const stepsCW = (rotate / 90) % 4;
  return rotateHorizontalDir(mirrored, stepsCW);
}

function rotateRailShape(shape: string, stepsCW: number): string {
  let cur = shape;
  const rot1 = (s: string): string => {
    switch (s) {
      case 'north_south':
        return 'east_west';
      case 'east_west':
        return 'north_south';
      case 'ascending_north':
        return 'ascending_east';
      case 'ascending_east':
        return 'ascending_south';
      case 'ascending_south':
        return 'ascending_west';
      case 'ascending_west':
        return 'ascending_north';
      case 'north_east':
        return 'south_east';
      case 'south_east':
        return 'south_west';
      case 'south_west':
        return 'north_west';
      case 'north_west':
        return 'north_east';
      default:
        return s;
    }
  };
  for (let i = 0; i < ((stepsCW % 4) + 4) % 4; i++) {
    cur = rot1(cur);
  }
  return cur;
}

function mirrorRailShape(shape: string, mirror: MirrorAxis): string {
  if (mirror === 'x') {
    switch (shape) {
      case 'ascending_east':
        return 'ascending_west';
      case 'ascending_west':
        return 'ascending_east';
      case 'north_east':
        return 'north_west';
      case 'north_west':
        return 'north_east';
      case 'south_east':
        return 'south_west';
      case 'south_west':
        return 'south_east';
    }
  } else if (mirror === 'z') {
    switch (shape) {
      case 'ascending_north':
        return 'ascending_south';
      case 'ascending_south':
        return 'ascending_north';
      case 'north_east':
        return 'south_east';
      case 'south_east':
        return 'north_east';
      case 'north_west':
        return 'south_west';
      case 'south_west':
        return 'north_west';
    }
  }
  return shape;
}

const HORIZONTAL_SET = new Set<string>(['north', 'south', 'east', 'west']);

/**
 * Mirrors and clockwise-rotates every directional/asymmetric Minecraft blockstate property
 * (facing, axis, 4-way connections, stair shape, door hinge, chest type, rail shape, rotation).
 */
export function transformBlockState(
  state: CanonicalBlockState,
  rotate: Rotation,
  mirror: MirrorAxis
): CanonicalBlockState {
  if (rotate === 0 && mirror === 'none') {
    return { name: state.name, properties: { ...state.properties } };
  }

  let props: Record<string, string> = { ...state.properties };
  const isStairs = state.name.endsWith('_stairs');
  const isRail = state.name.endsWith('rail');
  const isChest = state.name === 'minecraft:chest' || state.name === 'minecraft:trapped_chest';
  const isDoor = state.name.endsWith('_door');

  // 1. Apply Mirror
  if (mirror !== 'none') {
    if ('facing' in props && HORIZONTAL_SET.has(props.facing)) {
      props.facing = mirrorHorizontalProperty(props.facing, mirror);
    }

    // Swap north<->south or east<->west directional connection flags (fences, walls, redstone_wire, panes, vines)
    if (mirror === 'x' && ('east' in props || 'west' in props)) {
      const e = props.east;
      const w = props.west;
      if (e !== undefined && w !== undefined) {
        props.east = w;
        props.west = e;
      }
    }
    if (mirror === 'z' && ('north' in props || 'south' in props)) {
      const n = props.north;
      const s = props.south;
      if (n !== undefined && s !== undefined) {
        props.north = s;
        props.south = n;
      }
    }

    if (isStairs && 'shape' in props) {
      props.shape = flipLeftRightWord(props.shape);
    }
    if (isDoor && 'hinge' in props) {
      props.hinge = flipLeftRightWord(props.hinge);
    }
    if (isChest && 'type' in props && (props.type === 'left' || props.type === 'right')) {
      props.type = flipLeftRightWord(props.type);
    }
    if (isRail && 'shape' in props) {
      props.shape = mirrorRailShape(props.shape, mirror);
    }
    if ('orientation' in props) {
      const parts = props.orientation.split('_');
      if (parts.length === 2) {
        const newFront = HORIZONTAL_SET.has(parts[0])
          ? mirrorHorizontalProperty(parts[0], mirror)
          : parts[0];
        const newTop = HORIZONTAL_SET.has(parts[1])
          ? mirrorHorizontalProperty(parts[1], mirror)
          : parts[1];
        props.orientation = `${newFront}_${newTop}`;
      }
    }
    if ('rotation' in props) {
      const rot = parseInt(props.rotation, 10);
      if (!Number.isNaN(rot)) {
        props.rotation = String((mirror === 'x' ? 16 - rot : 8 - rot + 16) % 16);
      }
    }
  }

  // 2. Apply Clockwise Y-Rotation
  const stepsCW = (rotate / 90) % 4;
  if (stepsCW !== 0) {
    if ('facing' in props && HORIZONTAL_SET.has(props.facing)) {
      props.facing = rotateHorizontalDir(props.facing as HorizontalDir, stepsCW);
    }

    if ('axis' in props && (stepsCW === 1 || stepsCW === 3)) {
      if (props.axis === 'x') props.axis = 'z';
      else if (props.axis === 'z') props.axis = 'x';
    }

    // Rotate 4-way edge connection flags (fences, panes, iron_bars, walls, redstone_wire, vines)
    if ('north' in props && 'east' in props && 'south' in props && 'west' in props) {
      const dirs: HorizontalDir[] = ['north', 'east', 'south', 'west'];
      const orig = {
        north: props.north,
        east: props.east,
        south: props.south,
        west: props.west,
      };
      for (const d of dirs) {
        const target = rotateHorizontalDir(d, stepsCW);
        props[target] = orig[d];
      }
    }

    if (isRail && 'shape' in props) {
      props.shape = rotateRailShape(props.shape, stepsCW);
    }

    if ('orientation' in props) {
      // Jigsaw / Crafter orientation "<front>_<top>"
      const parts = props.orientation.split('_');
      if (parts.length === 2) {
        const newFront = HORIZONTAL_SET.has(parts[0])
          ? rotateHorizontalDir(parts[0] as HorizontalDir, stepsCW)
          : parts[0];
        const newTop = HORIZONTAL_SET.has(parts[1])
          ? rotateHorizontalDir(parts[1] as HorizontalDir, stepsCW)
          : parts[1];
        props.orientation = `${newFront}_${newTop}`;
      }
    }

    if ('rotation' in props) {
      const rot = parseInt(props.rotation, 10);
      if (!Number.isNaN(rot)) {
        props.rotation = String((rot + stepsCW * 4) % 16);
      }
    }
  }

  return {
    name: state.name,
    properties: sortProperties(props),
  };
}
