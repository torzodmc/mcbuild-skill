import type { CanonicalBlockState } from '../types.ts';
import type { CompiledBuild } from '../compiler/compile.ts';
import type { SpatialLintResult } from '../linter/spatial-linter.ts';
import { VoxelGrid, isAirName } from '../voxel-grid.ts';

function pickCategorySymbol(state: CanonicalBlockState, usedSymbols: Map<string, string>): string {
  const n = state.name.replace(/^minecraft:/, '');
  let preferred: string[];
  if (n.endsWith('_stairs')) preferred = ['^', 'v', '<', '>'];
  else if (n.endsWith('_slab')) preferred = ['_', '-', '~', '='];
  else if (n.includes('log') || n.includes('stem') || n.includes('pillar')) preferred = ['|', 'I', 'T', 'L'];
  else if (n.includes('planks')) preferred = ['=', 'w', 'W', 'm'];
  else if (n.includes('glass')) preferred = ['.', ':', ',', ';'];
  else if (n.endsWith('_door') || n.endsWith('_gate')) preferred = ['D', 'd', 'G'];
  else if (n === 'water' || n === 'bubble_column') preferred = ['~', 'u', 'U'];
  else if (n === 'lava') preferred = ['!', 'F', 'f'];
  else if (n.includes('torch') || n.includes('lantern') || n.includes('glow') || n.includes('lamp')) {
    preferred = ['*', '+', 'o'];
  } else if (n === 'chest' || n === 'trapped_chest' || n === 'barrel' || n === 'hopper') {
    preferred = ['C', 'B', 'H'];
  } else if (n.includes('redstone') || n === 'repeater' || n === 'comparator' || n === 'observer') {
    preferred = ['r', 'R', 'x', 'X'];
  } else if (n.includes('piston')) preferred = ['P', 'p'];
  else if (n.includes('stone') || n.includes('deepslate') || n.includes('brick')) {
    preferred = ['#', '%', '@', 'S', 's', '&'];
  } else if (n.includes('terracotta') || n.includes('concrete') || n.includes('wool')) {
    preferred = ['O', '0', 'Q', 'K', 'k'];
  } else {
    preferred = [];
  }

  const fallbackPool =
    'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*+=-^_~:;?!';
  for (const ch of preferred) {
    if (!usedSymbols.has(ch)) return ch;
  }
  for (const ch of fallbackPool) {
    if (!usedSymbols.has(ch)) return ch;
  }
  return '?';
}

/**
 * Builds a single deterministic global symbol table across the entire VoxelGrid
 * (ordered by descending block count so core structure always gets consistent glyphs).
 */
export function createGlobalSymbolMap(grid: VoxelGrid): Map<string, string> {
  const counts = new Map<string, { state: CanonicalBlockState; count: number }>();
  grid.forEachNonAir((_x, _y, _z, st) => {
    const key = st.name;
    const prev = counts.get(key);
    if (prev) prev.count++;
    else counts.set(key, { state: st, count: 1 });
  });

  const sorted = [...counts.entries()].sort((a, b) => b[1].count - a[1].count);
  const symbolToName = new Map<string, string>();
  const nameToSymbol = new Map<string, string>();

  for (const [name, entry] of sorted) {
    const sym = pickCategorySymbol(entry.state, symbolToName);
    symbolToName.set(sym, name);
    nameToSymbol.set(name, sym);
  }
  return nameToSymbol;
}

export function renderAsciiSlice(
  grid: VoxelGrid,
  options: { axis: 'y' | 'x' | 'z'; index: number; symbolMap?: Map<string, string> }
): string {
  const [sx, sy, sz] = grid.size;
  const globalMap = options.symbolMap ?? createGlobalSymbolMap(grid);
  const sliceLegend = new Map<string, string>();

  const getSym = (st: CanonicalBlockState): string => {
    if (isAirName(st.name)) return ' ';
    const sym = globalMap.get(st.name) ?? '?';
    if (!sliceLegend.has(sym)) {
      sliceLegend.set(sym, st.name.replace('minecraft:', ''));
    }
    return sym;
  };

  const lines: string[] = [];
  if (options.axis === 'y') {
    const y = Math.max(0, Math.min(sy - 1, options.index));
    lines.push(`=== Y-SLICE y=${y} (top-down: x=0..${sx - 1} right, z=0..${sz - 1} down) ===`);
    for (let z = 0; z < sz; z++) {
      let row = `${String(z).padStart(2, ' ')}|`;
      for (let x = 0; x < sx; x++) {
        row += getSym(grid.get(x, y, z));
      }
      row += '|';
      lines.push(row);
    }
  } else if (options.axis === 'z') {
    const z = Math.max(0, Math.min(sz - 1, options.index));
    lines.push(`=== Z-SLICE z=${z} (x=0..${sx - 1} right, y=${sy - 1}..0 down) ===`);
    for (let y = sy - 1; y >= 0; y--) {
      let row = `${String(y).padStart(2, ' ')}|`;
      for (let x = 0; x < sx; x++) {
        row += getSym(grid.get(x, y, z));
      }
      row += '|';
      lines.push(row);
    }
  } else {
    const x = Math.max(0, Math.min(sx - 1, options.index));
    lines.push(`=== X-SLICE x=${x} (z=0..${sz - 1} right, y=${sy - 1}..0 down) ===`);
    for (let y = sy - 1; y >= 0; y--) {
      let row = `${String(y).padStart(2, ' ')}|`;
      for (let z = 0; z < sz; z++) {
        row += getSym(grid.get(x, y, z));
      }
      row += '|';
      lines.push(row);
    }
  }

  lines.push('Legend:');
  for (const [sym, name] of sliceLegend) {
    lines.push(`  [${sym}] = ${name}`);
  }
  return lines.join('\n');
}

export function renderElevationSummary(grid: VoxelGrid): string {
  const [sx, sy, sz] = grid.size;
  const lines: string[] = [];
  lines.push(`=== SOUTH ELEVATION SILHOUETTE (X vs Y) ===`);
  for (let y = sy - 1; y >= 0; y--) {
    let row = `${String(y).padStart(2, ' ')}|`;
    let any = false;
    for (let x = 0; x < sx; x++) {
      let found = false;
      for (let z = 0; z < sz; z++) {
        if (!grid.isAir(x, y, z)) {
          found = true;
          break;
        }
      }
      if (found) any = true;
      row += found ? '#' : ' ';
    }
    row += '|';
    if (any || y === 0) lines.push(row);
  }

  lines.push(`=== EAST ELEVATION SILHOUETTE (Z vs Y) ===`);
  for (let y = sy - 1; y >= 0; y--) {
    let row = `${String(y).padStart(2, ' ')}|`;
    let any = false;
    for (let z = 0; z < sz; z++) {
      let found = false;
      for (let x = 0; x < sx; x++) {
        if (!grid.isAir(x, y, z)) {
          found = true;
          break;
        }
      }
      if (found) any = true;
      row += found ? '#' : ' ';
    }
    row += '|';
    if (any || y === 0) lines.push(row);
  }
  return lines.join('\n');
}

export function renderBuildSummary(
  compiled: CompiledBuild,
  spatial?: SpatialLintResult
): string {
  const lines: string[] = [];
  const { blueprint, stats, issues } = compiled;
  lines.push(`=== Build Summary: ${blueprint.meta.name} (${blueprint.meta.mode}) ===`);
  lines.push(
    `Size: ${stats.size.join('x')} | Non-air blocks: ${stats.nonAirBlocks} | Unique states: ${stats.uniqueStates} | TileEntities: ${stats.tileEntitiesCount}`
  );
  lines.push(`Diagnostics: ${stats.errorCount} error(s), ${stats.warningCount} warning(s)`);

  if (spatial) {
    const s = spatial.summary;
    lines.push(
      `Spatial QA: reachableTiles=${s.reachableTiles}, staircases=${s.staircasesChecked}, skyLeaks=${s.skyLeakCount}, blockedWindows=${s.blockedWindowCount}, darkClusters=${s.darkClustersCount}, unreachableRooms=${s.unreachableRooms}`
    );
    if (s.zones.length > 0) {
      lines.push('Zones:');
      for (const z of s.zones) {
        lines.push(
          `  - ${z.name} [${z.kind}] ${z.from.join(',')}..${z.to.join(',')}: reachableTiles=${z.reachableFloorTiles}, darkTiles=${z.darkSpawnTiles}`
        );
      }
    }
  }

  lines.push('Top Materials:');
  for (const m of stats.materials.slice(0, 12)) {
    lines.push(`  - ${m.block.replace(/^minecraft:/, '')}: ${m.count}`);
  }
  if (stats.materials.length > 12) {
    lines.push(`  ... +${stats.materials.length - 12} more material(s)`);
  }

  if (issues.length > 0) {
    lines.push('Issues:');
    for (const iss of issues.slice(0, 15)) {
      lines.push(`  [${iss.severity.toUpperCase()}] ${iss.code} @ [${iss.pos.join(',')}]: ${iss.message}`);
    }
    if (issues.length > 15) {
      lines.push(`  ... +${issues.length - 15} more issue(s)`);
    }
  }

  return lines.join('\n');
}
