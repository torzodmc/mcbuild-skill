import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { MC_DATA_VERSIONS, type ResolvedPlacement, type SchematicMeta } from '../../core/types.ts';
import type { SparseChunkGrid } from '../../core/sparse-grid.ts';
import type { VoxelVolume } from '../../core/types.ts';
import { VoxelGrid } from '../../core/voxel-grid.ts';
import { exportLitematic, exportMultiRegionLitematic } from '../../core/schematic/litematic.ts';
import { exportSpongeSchem, exportSparseSpongeSchem } from '../../core/schematic/sponge-schem.ts';
import { exportVanillaStructure } from '../../core/schematic/vanilla-nbt.ts';

export type ExportFormat = 'litematic' | 'schem' | 'nbt';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  grid: VoxelVolume | null;
  assemblyData?: {
    world: SparseChunkGrid;
    placements: ResolvedPlacement[];
  } | null;
  defaultName: string;
  defaultAuthor: string;
  defaultDescription: string;
}

export function ExportModal({
  open,
  onClose,
  grid,
  assemblyData = null,
  defaultName,
  defaultAuthor,
  defaultDescription,
}: ExportModalProps) {
  const [format, setFormat] = useState<ExportFormat>('litematic');
  const [mcVersion, setMcVersion] = useState<string>('1.21.4');
  const [name, setName] = useState(defaultName);
  const [author, setAuthor] = useState(defaultAuthor);
  const [description, setDescription] = useState(defaultDescription);
  const [exportError, setExportError] = useState<string | null>(null);

  if (!open || !grid) return null;

  const isAssembly = Boolean(assemblyData);

  const handleDownload = () => {
    setExportError(null);
    const meta: SchematicMeta = {
      name: name.trim() || defaultName || 'mcbuild',
      author: author.trim() || 'MCBuild Architect',
      description: description.trim(),
      mcDataVersion: MC_DATA_VERSIONS[mcVersion] ?? 4189,
    };

    let bytes: Uint8Array;
    try {
      if (isAssembly && assemblyData) {
        if (format === 'litematic') {
          bytes = exportMultiRegionLitematic(assemblyData.world, assemblyData.placements, meta);
        } else if (format === 'schem') {
          bytes = exportSparseSpongeSchem(assemblyData.world, meta);
        } else {
          throw new Error('Vanilla .nbt Structure Blocks cap at 48x48x48. Use .litematic or .schem for large assemblies.');
        }
      } else {
        const denseGrid = grid instanceof VoxelGrid ? grid : null;
        if (!denseGrid) {
          throw new Error('Selected volume must be a single VoxelGrid or Mega Assembly.');
        }
        if (format === 'litematic') {
          bytes = exportLitematic(denseGrid, meta);
        } else if (format === 'schem') {
          bytes = exportSpongeSchem(denseGrid, meta);
        } else {
          bytes = exportVanillaStructure(denseGrid, meta);
        }
      }
    } catch (err) {
      setExportError(err instanceof Error ? err.message : String(err));
      return;
    }

    const safeSlug = meta.name
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'build';

    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeSlug}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-slate-100">Export Minecraft Schematic</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5 text-xs">
          <div>
            <label className="mb-1.5 block font-medium text-slate-300">Schematic Format</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'litematic' as const, title: '.litematic', sub: 'Litematica Mod' },
                { id: 'schem' as const, title: '.schem', sub: 'WorldEdit / Axiom' },
                { id: 'nbt' as const, title: '.nbt', sub: 'Vanilla Structure' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFormat(opt.id)}
                  className={`rounded-lg border p-2.5 text-left transition ${
                    format === opt.id
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-200'
                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="font-mono font-semibold">{opt.title}</div>
                  <div className="mt-0.5 text-[10px] text-slate-400">{opt.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-medium text-slate-300">Minecraft Version</label>
              <select
                value={mcVersion}
                onChange={(e) => setMcVersion(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100 outline-none focus:border-emerald-500"
              >
                {Object.entries(MC_DATA_VERSIONS).map(([ver, dv]) => (
                  <option key={ver} value={ver}>
                    Java {ver} (DV {dv})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-300">Author</label>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100 outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-medium text-slate-300">Schematic Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100 outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-slate-300">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-slate-700 bg-slate-950 px-2.5 py-2 text-slate-100 outline-none focus:border-emerald-500"
            />
          </div>

          <div className="rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-[11px] text-slate-400">
            {isAssembly && assemblyData && format === 'litematic' && (
              <div className="mb-1 text-emerald-300 font-medium">
                Multi-Region Litematica ({assemblyData.placements.length} named wing regions, zero empty courtyard bloat)
              </div>
            )}
            Drop downloaded <code className="text-emerald-300">.{format}</code> into{' '}
            <code className="text-slate-300">
              {format === 'litematic'
                ? '.minecraft/schematics/'
                : format === 'schem'
                  ? '.minecraft/config/worldedit/schematics/'
                  : 'saves/<world>/generated/minecraft/structures/'}
            </code>
          </div>
          {exportError && (
            <div className="rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-300">
              {exportError}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-800 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-1.5 rounded-md bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            <Download className="h-3.5 w-3.5" />
            Download .{format}
          </button>
        </div>
      </div>
    </div>
  );
}
