import { useCallback, useEffect, useRef, useState } from 'react';
import type { BuildStats, LintIssue, ResolvedZone, Vec3, VoxelVolume } from '../core/types.ts';
import type { BlockRegistry } from '../core/registry/block-registry.ts';
import { parseBuildBlueprint, type BuildBlueprint } from '../core/schema.ts';
import {
  compileBlueprint,
  compileBlueprintWithAreasAsync,
  type CompiledBuild,
} from '../core/compiler/compile.ts';
import { parseAssemblyBlueprint } from '../core/assembly/assembly-schema.ts';
import { compileAssemblyAsync, type CompiledAssembly } from '../core/assembly/assembly-compiler.ts';
import { lintPhysics } from '../core/linter/physics-linter.ts';
import { lintRedstone } from '../core/linter/redstone-linter.ts';
import { lintSpatialIssues } from '../core/linter/spatial-linter.ts';
import { importLitematic } from '../core/schematic/litematic.ts';
import { importSpongeSchem } from '../core/schematic/sponge-schem.ts';
import { importVanillaStructure } from '../core/schematic/vanilla-nbt.ts';
import type { VoxelGrid } from '../core/voxel-grid.ts';
import {
  loadDeepslateResources,
  type DeepslateResourcesBundle,
} from './renderer/mcmeta-loader.ts';
import type {
  CameraMode,
  CameraPreset,
  RaycastHit,
  ViewportController,
} from './renderer/viewport-controller.ts';
import {
  SHADER_PRESET_ORDER,
  loadSavedShaderSettings,
  saveShaderSettings,
  type ShaderSettings,
} from './renderer/shader-presets.ts';
import { ViewportCanvas } from './components/ViewportCanvas.tsx';
import {
  SHOWCASE_SAMPLES,
  UploadAndGalleryBar,
  type ShowcaseOption,
} from './components/UploadAndGalleryBar.tsx';
import { LayerAndPassControls } from './components/LayerAndPassControls.tsx';
import { InspectorTabs } from './components/InspectorTabs.tsx';
import { ExportModal } from './components/ExportModal.tsx';

const FALLBACK_STARTER_JSON = JSON.stringify(
  {
    version: '1.0',
    meta: {
      name: 'Starter Watchtower Shrine',
      author: 'MCBuild Architect',
      description: 'Fallback blueprint while showcase loads',
      style: 'medieval',
      mode: 'aesthetic',
      size: [11, 14, 11],
      front: 'south',
      mcDataVersion: 4189,
    },
    palettes: {
      $stone: [
        { block: 'stone_bricks', weight: 60 },
        { block: 'mossy_stone_bricks', weight: 25 },
        { block: 'cracked_stone_bricks', weight: 15 },
      ],
    },
    passes: [
      {
        id: '1_structure',
        description: 'Stone base and roof',
        ops: [
          { op: 'box', from: [1, 0, 1], to: [9, 1, 9], block: '$stone' },
          { op: 'box', from: [2, 2, 2], to: [8, 6, 8], block: 'oak_planks', mode: 'walls' },
          { op: 'box', from: [2, 2, 2], to: [8, 6, 8], block: 'stripped_spruce_log', mode: 'frame' },
          {
            op: 'gable_roof',
            from: [2, 7, 2],
            to: [8, 7, 8],
            ridgeAxis: 'z',
            overhang: 1,
            stairsBlock: 'spruce_stairs',
            slabBlock: 'spruce_slab',
            gableWallBlock: 'oak_planks',
          },
          { op: 'door', pos: [5, 2, 8], block: 'spruce_door', facing: 'south' },
          { op: 'set', pos: [4, 4, 9], block: 'lantern[hanging=true]' },
          { op: 'set', pos: [6, 4, 9], block: 'lantern[hanging=true]' },
        ],
      },
    ],
  },
  null,
  2
);

function runLinters(
  grid: VoxelGrid,
  reg: BlockRegistry,
  blueprint?: BuildBlueprint,
  zones?: Record<string, ResolvedZone>
): LintIssue[] {
  return [
    ...lintPhysics(grid, reg),
    ...lintRedstone(grid, reg),
    ...lintSpatialIssues(grid, reg, blueprint, zones),
  ];
}

interface EmbeddedOfflineBuild {
  filename: string;
  kind: 'json' | 'assembly' | 'litematic' | 'schem' | 'nbt';
  content: string;
  linkedFiles?: Record<string, unknown>;
}

function decodeBase64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function cleanUploadedJsonText(raw: string): string {
  const trimmed = raw.replace(/^\uFEFF/, '').trim();
  const fullFence = /^```(?:json)?\s*\r?\n([\s\S]*?)\r?\n```\s*$/i.exec(trimmed);
  if (fullFence) return fullFence[1].trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
    const innerFence = /```(?:json)?\s*\r?\n([\s\S]*?)\r?\n```/i.exec(trimmed);
    if (innerFence) return innerFence[1].trim();
  }
  return trimmed;
}

export function App() {
  const [bundle, setBundle] = useState<DeepslateResourcesBundle | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedSampleId, setSelectedSampleId] = useState<string>(SHOWCASE_SAMPLES[0].id);
  const [jsonSource, setJsonSource] = useState<string>('');
  const [compileError, setCompileError] = useState<string | null>(null);

  const [compiled, setCompiled] = useState<CompiledBuild | null>(null);
  const [compiledAssembly, setCompiledAssembly] = useState<CompiledAssembly | null>(null);
  const [activeWingId, setActiveWingId] = useState<string | null>(null);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [importedGrid, setImportedGrid] = useState<{
    grid: VoxelGrid;
    name: string;
    author: string;
    description: string;
    stats: BuildStats;
    issues: LintIssue[];
  } | null>(null);

  const [activePassIndex, setActivePassIndex] = useState<number>(-1);
  const [yRange, setYRange] = useState<[number, number]>([0, 32]);
  const [singleLayerMode, setSingleLayerMode] = useState(false);

  const [cameraMode, setCameraMode] = useState<CameraMode>('orbit');
  const [showGrid, setShowGrid] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const viewportHostRef = useRef<HTMLDivElement | null>(null);
  const [shaderSettings, setShaderSettings] = useState<ShaderSettings>(() =>
    loadSavedShaderSettings()
  );
  const [liveStatus, setLiveStatus] = useState<'off' | 'connected' | 'reloading'>('off');

  const updateShaderSettings = useCallback((next: ShaderSettings) => {
    setShaderSettings(next);
    saveShaderSettings(next);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const host = viewportHostRef.current;
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (host && document.fullscreenElement !== host) {
          const p = host.requestFullscreen?.();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch {
        // Zen fullscreen layout stays active even if native Fullscreen API is blocked
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement) {
          const p = document.exitFullscreen?.();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch {
        // Ignore
      }
    }
  }, [isFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'KeyL' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setShaderSettings((prev) => {
          const idx = SHADER_PRESET_ORDER.indexOf(prev.preset);
          const nextPreset = SHADER_PRESET_ORDER[(idx + 1) % SHADER_PRESET_ORDER.length];
          const next = { ...prev, preset: nextPreset };
          saveShaderSettings(next);
          return next;
        });
      } else if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleFullscreen]);
  const [presetRequest, setPresetRequest] = useState<{
    preset: CameraPreset;
    seq: number;
  } | null>(null);
  const [buildSeq, setBuildSeq] = useState(0);

  const [hoveredHit, setHoveredHit] = useState<RaycastHit | null>(null);
  const [selectedHit, setSelectedHit] = useState<RaycastHit | null>(null);
  const [highlightPos, setHighlightPos] = useState<Vec3 | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [draggingFile, setDraggingFile] = useState(false);
  const [ctrl, setCtrl] = useState<ViewportController | null>(null);
  const [focusEditorSeq, setFocusEditorSeq] = useState(0);

  const activeGrid: VoxelVolume | null =
    compiledAssembly?.world ??
    importedGrid?.grid ??
    (compiled
      ? activePassIndex >= 0 && activePassIndex < compiled.passSnapshots.length
        ? compiled.passSnapshots[activePassIndex].grid
        : compiled.grid
      : null);

  const activeMeta = compiledAssembly
    ? compiledAssembly.assembly.meta
    : importedGrid
      ? {
          name: importedGrid.name,
          author: importedGrid.author,
          description: importedGrid.description,
        }
      : compiled
        ? compiled.blueprint.meta
        : { name: 'Loading...', author: 'MCBuild Architect', description: '' };

  const activeStats: BuildStats | null = compiledAssembly
    ? {
        size: compiledAssembly.stats.size,
        volume: compiledAssembly.stats.volume,
        nonAirBlocks: compiledAssembly.stats.nonAirBlocks,
        uniqueStates: compiledAssembly.stats.uniqueStates,
        tileEntitiesCount: compiledAssembly.stats.tileEntitiesCount,
        errorCount: compiledAssembly.stats.errorCount,
        warningCount: compiledAssembly.stats.warningCount,
        materials: compiledAssembly.stats.materials,
      }
    : importedGrid?.stats ?? compiled?.stats ?? null;
  const activeIssues = compiledAssembly?.issues ?? importedGrid?.issues ?? compiled?.issues ?? [];

  const selectedWingPlacement =
    compiledAssembly && activeWingId
      ? compiledAssembly.placements.find((p) => p.id === activeWingId) ?? null
      : null;

  const handleToggleCameraMode = useCallback(
    (mode: CameraMode) => {
      setCameraMode(mode);
      if (ctrl) {
        ctrl.setCameraMode(mode);
        if (mode === 'walk' || mode === 'fly') {
          ctrl.requestPointerLock();
        } else {
          ctrl.exitPointerLock();
        }
      }
    },
    [ctrl]
  );

  const handleCaptureScreenshot = useCallback(() => {
    if (!ctrl) return;
    const dataUrl = ctrl.captureScreenshotPng();
    const safeName =
      (activeMeta.name || 'mcbuild')
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'mcbuild';
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${safeName}_${shaderSettings.preset}.png`;
    a.click();
  }, [ctrl, activeMeta.name, shaderSettings.preset]);

  const roomZonesList = compiled
    ? Object.values(compiled.zones).filter(
        (z) => z.kind === 'room' || z.kind === 'hallway' || z.kind === 'stairwell' || z.kind === 'exterior'
      )
    : [];
  const selectedRoomZone =
    compiled && activeRoomId ? compiled.zones[activeRoomId] ?? null : null;

  const compileAssemblyJsonText = useCallback(
    async (
      text: string,
      resBundle: DeepslateResourcesBundle | null = bundle,
      preserveCamera = false,
      linkedFilesOverride?: Record<string, unknown>
    ) => {
      if (!resBundle) return;
      try {
        const parsedRaw = JSON.parse(text);
        const assembly = parseAssemblyBlueprint(parsedRaw);
        const res = await compileAssemblyAsync(assembly, resBundle.registry, async (relPath) => {
          if (linkedFilesOverride && relPath in linkedFilesOverride) {
            return linkedFilesOverride[relPath];
          }
          const modResp = await fetch(
            `/__mcbuild_assembly_module?path=${encodeURIComponent(relPath)}`,
            { cache: 'no-store' }
          );
          if (!modResp.ok) {
            throw new Error(`Failed to fetch assembly module "${relPath}" (HTTP ${modResp.status})`);
          }
          return modResp.json();
        });
        const maxGridY = Math.max(0, res.world.size[1] - 1);
        setImportedGrid(null);
        setCompiled(null);
        setActiveRoomId(null);
        setCompiledAssembly(res);
        setCompileError(null);
        if (!preserveCamera) {
          setActiveWingId(null);
          setActivePassIndex(-1);
          setSingleLayerMode(false);
          setYRange([0, maxGridY]);
          setHighlightPos(null);
          setSelectedHit(null);
          setBuildSeq((s) => s + 1);
        } else {
          setYRange(([lo, hi]) => [Math.min(lo, maxGridY), Math.min(hi, maxGridY)]);
        }
      } catch (err) {
        setCompileError(err instanceof Error ? err.message : String(err));
        setFocusEditorSeq((s) => s + 1);
      }
    },
    [bundle]
  );

  const applyCompiledBuild = useCallback(
    (res: CompiledBuild, preserveCamera = false) => {
      const maxGridY = Math.max(0, res.grid.size[1] - 1);
      setImportedGrid(null);
      setCompiledAssembly(null);
      setActiveWingId(null);
      setCompiled(res);
      setCompileError(null);
      if (!preserveCamera) {
        setActiveRoomId(null);
        setActivePassIndex(-1);
        setSingleLayerMode(false);
        setYRange([0, maxGridY]);
        setHighlightPos(null);
        setSelectedHit(null);
        setBuildSeq((s) => s + 1);
      } else {
        setYRange(([lo, hi]) => [Math.min(lo, maxGridY), Math.min(hi, maxGridY)]);
      }
    },
    []
  );

  const compileJsonText = useCallback(
    (
      text: string,
      resBundle: DeepslateResourcesBundle | null = bundle,
      preserveCamera = false,
      linkedFilesOverride?: Record<string, unknown>
    ) => {
      if (!resBundle) {
        setCompileError('Still loading Minecraft 1.21.4 block assets — please try again in a moment.');
        setFocusEditorSeq((s) => s + 1);
        return;
      }
      try {
        const cleanedText = cleanUploadedJsonText(text);
        const parsedRaw = JSON.parse(cleanedText);
        if (parsedRaw && typeof parsedRaw === 'object' && 'modules' in parsedRaw && 'placements' in parsedRaw) {
          void compileAssemblyJsonText(cleanedText, resBundle, preserveCamera, linkedFilesOverride);
          return;
        }
        const bp = parseBuildBlueprint(parsedRaw);
        if (bp.areaFiles && Object.keys(bp.areaFiles).length > 0) {
          void compileBlueprintWithAreasAsync(
            bp,
            resBundle.registry,
            async (relPath) => {
              if (linkedFilesOverride && relPath in linkedFilesOverride) {
                return linkedFilesOverride[relPath];
              }
              const areaResp = await fetch(
                `/__mcbuild_area_file?path=${encodeURIComponent(relPath)}`,
                { cache: 'no-store' }
              );
              if (!areaResp.ok) {
                throw new Error(`Failed to fetch area file "${relPath}" (HTTP ${areaResp.status})`);
              }
              return areaResp.json();
            },
            runLinters
          )
            .then((res) => applyCompiledBuild(res, preserveCamera))
            .catch((err) => {
              setCompileError(err instanceof Error ? err.message : String(err));
              setFocusEditorSeq((s) => s + 1);
            });
          return;
        }
        const res = compileBlueprint(bp, resBundle.registry, runLinters);
        applyCompiledBuild(res, preserveCamera);
      } catch (err) {
        setCompileError(err instanceof Error ? err.message : String(err));
        setFocusEditorSeq((s) => s + 1);
      }
    },
    [applyCompiledBuild, bundle, compileAssemblyJsonText]
  );

  const loadSample = useCallback(
    async (sample: ShowcaseOption, resBundle: DeepslateResourcesBundle) => {
      setSelectedSampleId(sample.id);
      try {
        const resp = await fetch(sample.url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const text = await resp.text();
        setJsonSource(text);
        compileJsonText(text, resBundle);
      } catch {
        setJsonSource(FALLBACK_STARTER_JSON);
        compileJsonText(FALLBACK_STARTER_JSON, resBundle);
      }
    },
    [compileJsonText]
  );

  const loadBinarySchematicBuffer = useCallback(
    (
      buf: Uint8Array,
      filename: string,
      kind: 'litematic' | 'schem' | 'nbt',
      resBundle: DeepslateResourcesBundle,
      preserveCamera = false
    ) => {
      let imported: {
        grid: VoxelGrid;
        meta: { name: string; author: string; description: string };
      };
      if (kind === 'litematic') {
        imported = importLitematic(buf, resBundle.registry);
      } else if (kind === 'schem') {
        imported = importSpongeSchem(buf, resBundle.registry);
      } else {
        imported = importVanillaStructure(buf, resBundle.registry);
      }

      const issues = runLinters(imported.grid, resBundle.registry);
      const materials = imported.grid.computeBillOfMaterials();
      const maxGridY = Math.max(0, imported.grid.size[1] - 1);
      const stats: BuildStats = {
        size: [...imported.grid.size],
        volume: imported.grid.volume,
        nonAirBlocks: imported.grid.countNonAir(),
        uniqueStates: imported.grid.palette.length,
        tileEntitiesCount: imported.grid.tileEntities.size,
        errorCount: issues.filter((i) => i.severity === 'error').length,
        warningCount: issues.filter((i) => i.severity === 'warning').length,
        materials,
      };
      setCompiled(null);
      setCompiledAssembly(null);
      setActiveWingId(null);
      setCompileError(null);
      setSelectedSampleId('custom');
      setImportedGrid({
        grid: imported.grid,
        name: imported.meta.name || filename,
        author: imported.meta.author || 'Imported',
        description: imported.meta.description || `Imported from ${filename}`,
        stats,
        issues,
      });
      if (!preserveCamera) {
        setSingleLayerMode(false);
        setYRange([0, maxGridY]);
        setBuildSeq((s) => s + 1);
      } else {
        setYRange(([lo, hi]) => [Math.min(lo, maxGridY), Math.min(hi, maxGridY)]);
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    let eventSource: EventSource | null = null;
    loadDeepslateResources()
      .then(async (resBundle) => {
        if (cancelled) return;
        setBundle(resBundle);

        let loadedAutoload = false;
        const embedded = (
          window as unknown as { __MCBUILD_EMBEDDED_BUILD__?: EmbeddedOfflineBuild | null }
        ).__MCBUILD_EMBEDDED_BUILD__;
        if (embedded && !cancelled) {
          setSelectedSampleId('custom');
          if (embedded.kind === 'assembly') {
            setJsonSource(embedded.content);
            await compileAssemblyJsonText(embedded.content, resBundle, false, embedded.linkedFiles);
          } else if (embedded.kind === 'json') {
            setJsonSource(embedded.content);
            compileJsonText(embedded.content, resBundle, false, embedded.linkedFiles);
          } else {
            const buf = decodeBase64ToBytes(embedded.content);
            loadBinarySchematicBuffer(buf, embedded.filename, embedded.kind, resBundle);
          }
          loadedAutoload = true;
        }

        let autoloadMeta: {
          hasFile: boolean;
          filename: string | null;
          kind: 'json' | 'assembly' | 'litematic' | 'schem' | 'nbt' | null;
        } | null = null;
        if (!loadedAutoload) {
          try {
            const metaResp = await fetch('/__mcbuild_autoload_meta', { cache: 'no-store' });
            if (metaResp.ok) {
              const meta = (await metaResp.json()) as {
                hasFile: boolean;
                filename: string | null;
                kind: 'json' | 'assembly' | 'litematic' | 'schem' | 'nbt' | null;
              };
              autoloadMeta = meta;
              if (meta.hasFile && meta.filename && meta.kind) {
                const fileResp = await fetch('/__mcbuild_autoload_file', { cache: 'no-store' });
                if (fileResp.ok && !cancelled) {
                  if (meta.kind === 'assembly') {
                    const text = await fileResp.text();
                    setSelectedSampleId('custom');
                    setJsonSource(text);
                    await compileAssemblyJsonText(text, resBundle);
                  } else if (meta.kind === 'json') {
                    const text = await fileResp.text();
                    setSelectedSampleId('custom');
                    setJsonSource(text);
                    compileJsonText(text, resBundle);
                  } else {
                    const buf = new Uint8Array(await fileResp.arrayBuffer());
                    loadBinarySchematicBuffer(buf, meta.filename, meta.kind, resBundle);
                  }
                  loadedAutoload = true;
                }
              }
            }
          } catch {
            // Standard static hosting without CLI autoload server
          }
        }

        if (loadedAutoload && autoloadMeta?.filename && autoloadMeta?.kind && typeof EventSource !== 'undefined') {
          const kind = autoloadMeta.kind;
          const filename = autoloadMeta.filename;
          const es = new EventSource('/__mcbuild_events');
          eventSource = es;
          setLiveStatus('connected');
          es.addEventListener('open', () => {
            if (!cancelled) setLiveStatus('connected');
          });
          es.addEventListener('error', () => {
            if (!cancelled) setLiveStatus('off');
          });
          es.addEventListener('reload', async () => {
            if (cancelled) return;
            setLiveStatus('reloading');
            try {
              const fileResp = await fetch('/__mcbuild_autoload_file', { cache: 'no-store' });
              if (!fileResp.ok || cancelled) return;
              if (kind === 'assembly') {
                const text = await fileResp.text();
                setJsonSource(text);
                await compileAssemblyJsonText(text, resBundle, true);
              } else if (kind === 'json') {
                const text = await fileResp.text();
                setJsonSource(text);
                await compileJsonText(text, resBundle, true);
              } else {
                const buf = new Uint8Array(await fileResp.arrayBuffer());
                loadBinarySchematicBuffer(buf, filename, kind, resBundle, true);
              }
            } finally {
              if (!cancelled) setLiveStatus('connected');
            }
          });
        }

        if (!cancelled && !loadedAutoload) {
          loadSample(SHOWCASE_SAMPLES[0], resBundle);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
      eventSource?.close();
    };
  }, []);

  const handleUploadFile = async (file: File) => {
    if (!bundle) {
      setCompileError('Still loading Minecraft 1.21.4 block assets — please try uploading again in a moment.');
      setFocusEditorSeq((s) => s + 1);
      return;
    }
    const lower = file.name.toLowerCase();
    try {
      if (lower.endsWith('.json') || lower.endsWith('.txt')) {
        const cleaned = cleanUploadedJsonText(await file.text());
        setSelectedSampleId('custom');
        setJsonSource(cleaned);
        compileJsonText(cleaned, bundle);
        return;
      }

      const buf = new Uint8Array(await file.arrayBuffer());
      const kind = lower.endsWith('.litematic')
        ? 'litematic'
        : lower.endsWith('.schem')
          ? 'schem'
          : lower.endsWith('.nbt')
            ? 'nbt'
            : null;
      if (!kind) {
        throw new Error(`Unsupported file extension: ${file.name}`);
      }
      loadBinarySchematicBuffer(buf, file.name, kind, bundle);
    } catch (err) {
      setCompileError(err instanceof Error ? err.message : String(err));
      setFocusEditorSeq((s) => s + 1);
    }
  };

  if (loadError) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950 p-6 text-center">
        <div className="max-w-md rounded-xl border border-red-500/40 bg-slate-900 p-6">
          <h1 className="text-base font-bold text-red-400">Failed to Load Vanilla Minecraft Assets</h1>
          <p className="mt-2 text-xs text-slate-300">{loadError}</p>
          <p className="mt-3 text-xs text-slate-400">
            Run <code className="text-emerald-300">npm run fetch-assets</code> and restart Vite.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex h-screen w-screen flex-col overflow-hidden bg-slate-950 text-slate-100"
      onDragOver={(e) => {
        e.preventDefault();
        setDraggingFile(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setDraggingFile(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDraggingFile(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleUploadFile(file);
      }}
    >
      {!isFullscreen && (
        <UploadAndGalleryBar
          buildName={activeMeta.name}
          selectedSampleId={selectedSampleId}
          onSelectSample={(sample) => bundle && loadSample(sample, bundle)}
          onUploadFile={handleUploadFile}
          cameraMode={cameraMode}
          onToggleCameraMode={handleToggleCameraMode}
          showGrid={showGrid}
          onToggleGrid={() => setShowGrid((g) => !g)}
          shaderSettings={shaderSettings}
          onChangeShaderSettings={updateShaderSettings}
          onCaptureScreenshot={handleCaptureScreenshot}
          engineLabel={ctrl?.engineLabel}
          onSnapPreset={(preset) => setPresetRequest((prev) => ({ preset, seq: (prev?.seq ?? 0) + 1 }))}
          onOpenExport={() => setExportOpen(true)}
          hasGrid={Boolean(activeGrid)}
          liveStatus={liveStatus}
        />
      )}

      {compileError && (
        <div
          role="alert"
          className="flex shrink-0 items-start justify-between gap-3 border-b border-red-500/40 bg-red-950/85 px-4 py-2.5 text-xs text-red-100"
        >
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-red-300">Failed to load / compile blueprint</div>
            <pre className="mt-1 max-h-24 overflow-y-auto whitespace-pre-wrap font-mono text-[11px] text-red-200/95">
              {compileError}
            </pre>
          </div>
          <div className="flex shrink-0 items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setFocusEditorSeq((s) => s + 1)}
              className="rounded border border-red-400/50 bg-red-900/60 px-2.5 py-1 text-[11px] font-medium text-red-100 hover:bg-red-800/80"
            >
              Open Blueprint Tab
            </button>
            <button
              type="button"
              onClick={() => setCompileError(null)}
              className="rounded border border-slate-700 bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="relative flex flex-1 flex-col lg:flex-row min-h-0">
        <div
          ref={viewportHostRef}
          className="relative flex-1 min-h-[280px] lg:min-h-0 bg-[#0e141f]"
        >
          {!bundle && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/90 text-xs text-slate-300">
              Loading Minecraft 1.21.4 block models &amp; texture atlas...
            </div>
          )}

          <ViewportCanvas
            resources={bundle?.resources ?? null}
            grid={activeGrid}
            yRange={yRange}
            visibleBox={selectedWingPlacement ? { from: selectedWingPlacement.from, to: selectedWingPlacement.to } : null}
            showGrid={showGrid}
            shaderSettings={shaderSettings}
            cameraMode={cameraMode}
            isFullscreen={isFullscreen}
            onToggleFullscreen={toggleFullscreen}
            onToggleCameraMode={handleToggleCameraMode}
            onChangeShaderSettings={updateShaderSettings}
            onCaptureScreenshot={handleCaptureScreenshot}
            highlightPos={highlightPos}
            hoveredHit={hoveredHit}
            selectedHit={selectedHit}
            onHover={setHoveredHit}
            onSelect={(hit) => {
              setSelectedHit(hit);
              setHighlightPos(hit ? hit.pos : null);
            }}
            onControllerReady={setCtrl}
            presetRequest={presetRequest}
            buildSeq={buildSeq}
          />

          {!isFullscreen && compiledAssembly && (
            <div className="absolute top-12 left-3 z-20 flex max-w-[75%] flex-wrap items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-1.5 text-[11px] backdrop-blur-md">
              <span className="font-semibold text-emerald-300">
                Wings ({compiledAssembly.placements.length}):
              </span>
              <button
                type="button"
                onClick={() => {
                  setActiveWingId(null);
                  ctrl?.snapCamera('iso');
                }}
                className={`rounded px-2 py-0.5 font-medium transition ${
                  activeWingId === null
                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                All Site
              </button>
              {compiledAssembly.placements.slice(0, 12).map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    setActiveWingId(pl.id);
                    ctrl?.focusBox(pl.from, pl.to, cameraMode === 'walk');
                  }}
                  className={`rounded px-2 py-0.5 font-mono transition ${
                    activeWingId === pl.id
                      ? 'bg-sky-500/25 text-sky-200 border border-sky-500/40'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                  title={`${pl.module} (${pl.size.join('x')})`}
                >
                  {pl.id}
                </button>
              ))}
              {selectedWingPlacement && (
                <button
                  type="button"
                  onClick={() => {
                    setCameraMode('walk');
                    ctrl?.focusBox(selectedWingPlacement.from, selectedWingPlacement.to, true);
                    ctrl?.requestPointerLock();
                  }}
                  className="ml-1 rounded bg-emerald-500 px-2 py-0.5 font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  Walk Here
                </button>
              )}
            </div>
          )}

          {!isFullscreen && !compiledAssembly && compiled && roomZonesList.length > 0 && (
            <div className="absolute top-12 left-3 z-20 flex max-w-[75%] flex-wrap items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 py-1.5 text-[11px] backdrop-blur-md">
              <span className="font-semibold text-sky-300">
                Rooms ({roomZonesList.length}):
              </span>
              <button
                type="button"
                onClick={() => {
                  setActiveRoomId(null);
                  setSingleLayerMode(false);
                  setYRange([0, Math.max(0, compiled.grid.size[1] - 1)]);
                  ctrl?.snapCamera('iso');
                }}
                className={`rounded px-2 py-0.5 font-medium transition ${
                  activeRoomId === null
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-500/40'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                All Build
              </button>
              {roomZonesList.slice(0, 12).map((zn) => (
                <button
                  key={zn.name}
                  type="button"
                  onClick={() => {
                    setActiveRoomId(zn.name);
                    const fy = zn.floorY ?? zn.from[1];
                    setSingleLayerMode(false);
                    setYRange([
                      Math.max(0, fy - 1),
                      Math.min(compiled.grid.size[1] - 1, zn.to[1]),
                    ]);
                    ctrl?.focusBox(zn.from, zn.to, false);
                  }}
                  className={`rounded px-2 py-0.5 font-mono transition ${
                    activeRoomId === zn.name
                      ? 'bg-sky-500/25 text-sky-200 border border-sky-500/40'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                  title={`${zn.kind} (Y=${zn.floorY ?? zn.from[1]}..${zn.to[1]})`}
                >
                  {zn.name}
                </button>
              ))}
              {selectedRoomZone && (
                <button
                  type="button"
                  onClick={() => {
                    setCameraMode('walk');
                    setSingleLayerMode(false);
                    setYRange([0, Math.max(0, compiled.grid.size[1] - 1)]);
                    ctrl?.focusBox(selectedRoomZone.from, selectedRoomZone.to, true);
                    ctrl?.requestPointerLock();
                  }}
                  className="ml-1 rounded bg-emerald-500 px-2 py-0.5 font-semibold text-slate-950 hover:bg-emerald-400"
                >
                  Walk Inside
                </button>
              )}
            </div>
          )}

          {!isFullscreen && activeGrid && (
            <LayerAndPassControls
              maxGridY={Math.max(0, activeGrid.size[1] - 1)}
              yRange={yRange}
              singleLayerMode={singleLayerMode}
              onChangeYRange={setYRange}
              onToggleSingleLayer={setSingleLayerMode}
              passes={compiled?.passSnapshots ?? []}
              activePassIndex={activePassIndex}
              onSelectPass={setActivePassIndex}
            />
          )}
        </div>

        {!isFullscreen && (
          <InspectorTabs
            buildName={activeMeta.name}
            buildDescription={activeMeta.description}
            stats={activeStats}
            issues={activeIssues}
            jsonSource={jsonSource}
            compileError={compileError}
            focusEditorSeq={focusEditorSeq}
            onChangeJsonSource={setJsonSource}
            onRecompile={(override) => compileJsonText(override ?? jsonSource)}
            onFocusVoxel={(pos) => {
              if (activeGrid) {
                const maxY = activeGrid.size[1] - 1;
                if (pos[1] < yRange[0] || pos[1] > yRange[1]) {
                  setSingleLayerMode(false);
                  setYRange([0, maxY]);
                }
              }
              setHighlightPos(pos);
            }}
          />
        )}

        {draggingFile && (
          <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center border-4 border-dashed border-emerald-400 bg-slate-950/80 backdrop-blur-sm">
            <div className="rounded-xl bg-slate-900 px-6 py-4 text-center shadow-2xl border border-emerald-500/40">
              <div className="text-base font-bold text-emerald-300">Drop to Open in 3D Studio</div>
              <div className="mt-1 text-xs text-slate-400">
                Supports .mcbuild.json, .litematic, .schem, and .nbt
              </div>
            </div>
          </div>
        )}
      </main>

      <ExportModal
        key={`${activeMeta.name}-${exportOpen}`}
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        grid={activeGrid}
        assemblyData={
          compiledAssembly
            ? { world: compiledAssembly.world, placements: compiledAssembly.placements }
            : null
        }
        defaultName={activeMeta.name}
        defaultAuthor={activeMeta.author}
        defaultDescription={activeMeta.description}
      />
    </div>
  );
}
