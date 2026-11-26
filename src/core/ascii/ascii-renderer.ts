import type { CanonicalBlockState } from '../types.ts';
import { VoxelGrid, isAirName } from '../voxel-grid.ts';

function pickCategorySymbol(state: CanonicalBlockState, usedSymbols: Map<string, string>): string {
  const n = state.name;
  if (isAirName(n)) return ' ';

  const existing = usedSymbols.get(n);
  if (existing) return existing;

  let preferred = '?';
  if (n.includes('water')) preferred = '~';
  else if (n.includes('lava')) preferred = '!';
  else if (n.includes('stairs')) preferred = '^';
  else if (n.includes('slab')) preferred = '_';
  else if (n.includes('glass') || n.includes('iron_bars')) preferred = '.';
  else if (n.includes('log') || n.includes('wood') || n.includes('pillar')) preferred = '|';
  else if (n.includes('planks')) preferred = '=';
  else if (n.includes('door') || n.includes('gate') || n.includes('trapdoor')) preferred = '+';
  else if (n.includes('torch') || n.includes('lantern') || n.includes('glowstone') || n.includes('sea_lantern')) preferred = '*';
  else if (n.includes('redstone') || n === 'minecraft:repeater' || n === 'minecraft:comparator') preferred = 'R';
  else if (n === 'minecraft:hopper') preferred = 'H';
  else if (n === 'minecraft:observer' || n.includes('piston') || n === 'minecraft:dispenser' || n === 'minecraft:dropper') preferred = 'O';
  else if (n.includes('chest') || n === 'minecraft:barrel') preferred = 'C';
  else if (n.includes('leaves') || n.includes('grass') || n.includes('sugar_cane') || n.includes('flower') || n.includes('crop') || n === 'minecraft:wheat') preferred = ',';
  else if (n.includes('fence') || n.includes('wall')) preferred = ':';
  else if (n.includes('stone') || n.includes('deepslate') || n.includes('brick') || n.includes('cobble') || n.includes('terracotta') || n.includes('concrete') || n.includes('mud')) preferred = '#';

  const fallbackPool = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@$%&';
  const assignedValues = new Set(usedSymbols.values());

  let chosen = preferred;
  if (assignedValues.has(chosen)) {
    // Allow sharing punctuation symbols only within identical base categories? Better: pick unique char from pool so legend is 100% unambiguous!
    chosen = '';
    for (const ch of fallbackPool) {
      if (!assignedValues.has(ch)) {
        chosen = ch;
        break;
      }
    }
    if (!chosen) chosen = preferred;
  }

  usedSymbols.set(n, chosen);
  return chosen;
}

export function renderAsciiSlice(
  grid: VoxelGrid,
  options: { axis: 'y' | 'x' | 'z'; index: number }
): string {
  const [sx, sy, sz] = grid.size;
  const used = new Map<string, string>();
  const lines: string[] = [];

  if (options.axis === 'y') {
    const y = Math.max(0, Math.min(sy - 1, options.index));
    lines.push(`=== Y-SLICE y=${y} (X: 0..${sx - 1} East ->, Z: 0..${sz - 1} South v) ===`);
    let header = '    ';
    for (let x = 0; x < sx; x++) header += x % 10;
    lines.push(header);

    for (let z = 0; z < sz; z++) {
      let row = `${String(z).padStart(2, ' ')} |`;
      for (let x = 0; x < sx; x++) {
        row += pickCategorySymbol(grid.get(x, y, z), used);
      }
      row += '|';
      lines.push(row);
    }
  } else if (options.axis === 'z') {
    const z = Math.max(0, Math.min(sz - 1, options.index));
    lines.push(`=== Z-SLICE z=${z} (X: 0..${sx - 1} East ->, Y: ${sy - 1}..0 Top->Bottom) ===`);
    let header = '    ';
    for (let x = 0; x < sx; x++) header += x % 10;
    lines.push(header);

    for (let y = sy - 1; y >= 0; y--) {
      let row = `${String(y).padStart(2, ' ')} |`;
      for (let x = 0; x < sx; x++) {
        row += pickCategorySymbol(grid.get(x, y, z), used);
      }
      row += '|';
      lines.push(row);
    }
  } else {
    const x = Math.max(0, Math.min(sx - 1, options.index));
    lines.push(`=== X-SLICE x=${x} (Z: 0..${sz - 1} South ->, Y: ${sy - 1}..0 Top->Bottom) ===`);
    let header = '    ';
    for (let z = 0; z < sz; z++) header += z % 10;
    lines.push(header);

    for (let y = sy - 1; y >= 0; y--) {
      let row = `${String(y).padStart(2, ' ')} |`;
      for (let z = 0; z < sz; z++) {
        row += pickCategorySymbol(grid.get(x, y, z), used);
      }
      row += '|';
      lines.push(row);
    }
  }

  if (used.size > 0) {
    const legend = Array.from(used.entries())
      .map(([name, sym]) => `${sym}=${name.replace('minecraft:', '')}`)
      .join('  ');
    lines.push(`Legend: ${legend}`);
  } else {
    lines.push('Legend: (empty slice)');
  }

  return lines.join('\n');
}

export function renderElevationSummary(grid: VoxelGrid): string {
  const [sx, sy, sz] = grid.size;
  const used = new Map<string, string>();
  const lines: string[] = [];

  lines.push(`=== SOUTH ELEVATION (Looking North: X=0..${sx - 1}, Y=${sy - 1}..0) ===`);
  for (let y = sy - 1; y >= 0; y--) {
    let row = `${String(y).padStart(2, ' ')} |`;
    for (let x = 0; x < sx; x++) {
      let ch = ' ';
      for (let z = sz - 1; z >= 0; z--) {
        if (!grid.isAir(x, y, z)) {
          ch = pickCategorySymbol(grid.get(x, y, z), used);
          break;
        }
      }
      row += ch;
    }
    row += '|';
    lines.push(row);
  }

  lines.push(`=== EAST ELEVATION (Looking West: Z=0..${sz - 1}, Y=${sy - 1}..0) ===`);
  for (let y = sy - 1; y >= 0; y--) {
    let row = `${String(y).padStart(2, ' ')} |`;
    for (let z = 0; z < sz; z++) {
      let ch = ' ';
      for (let x = sx - 1; x >= 0; x--) {
        if (!grid.isAir(x, y, z)) {
          ch = pickCategorySymbol(grid.get(x, y, z), used);
          break;
        }
      }
      row += ch;
    }
    row += '|';
    lines.push(row);
  }

  if (used.size > 0) {
    const legend = Array.from(used.entries())
      .map(([name, sym]) => `${sym}=${name.replace('minecraft:', '')}`)
      .join('  ');
    lines.push(`Legend: ${legend}`);
  }

  return lines.join('\n');
}
