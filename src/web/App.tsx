import { useCallback, useEffect, useRef, useState } from 'react';
import type { BuildStats, LintIssue, ResolvedZone, Vec3, VoxelVolume } from '../core/types.ts';
import type { BlockRegistry } from '../core/registry/block-registry.ts';
import { parseBuildBlueprint, type BuildBlueprint } from '../core/schema.ts';
import {
  compileBlueprintAsync,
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
import type { SimEntityType } from '../core/types.ts';
import { SimulationEngine, type SimBlockInspection, type SimEntityInspection, type SimStatsSnapshot } from '../core/sim/simulation-engine.ts';
import { ViewportCanvas } from './components/ViewportCanvas.tsx';
import { SimulationBar } from './components/SimulationBar.tsx';
import { LiveInspectorPopup } from './components/LiveInspectorPopup.tsx';
import { MobileControlsOverlay } from './components/MobileControlsOverlay.tsx';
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

const BROWSER_AUTO_LINT_VOLUME_LIMIT = 1_000_000;
const SIM_AUTO_VOLUME_LIMIT = 1_000_000;
const SIM_EXPLICIT_VOLUME_LIMIT = 2_500_000;

function yieldToPaintFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => setTimeout(resolve, 0));
    } else {
      setTimeout(resolve, 0);
    }
  });
}

function detectMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window.innerWidth || document.documentElement?.clientWidth || 0;
  const h = window.innerHeight || document.documentElement?.clientHeight || 0;
  const shortSide = Math.min(w, h);
  const coarse =
    typeof window.matchMedia === 'function' &&
    (window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(any-pointer: coarse)').matches);
  const hasTouch = (navigator.maxTouchPoints ?? 0) > 0 || 'ontouchstart' in window;
  const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(
    navigator.userAgent || ''
  );
  if (mobileUa && hasTouch) return true;
  if ((coarse || hasTouch) && shortSide > 0 && shortSide <= 600) return true;
  if (coarse && w > 0 && w <= 920) return true;
  return false;
}

export function App() {
  const [bundle, setBundle] = useState<DeepslateResourcesBundle | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [compileProgress, setCompileProgress] = useState<{
    percent: number;
    label: string;
  } | null>(null);
  const userOverrodeMobileRef = useRef(false);
  const [isMobileView, setIsMobileView] = useState<boolean>(() => detectMobileDevice());

  useEffect(() => {
    const syncMobile = () => {
      if (userOverrodeMobileRef.current) return;
      setIsMobileView(detectMobileDevice());
    };
    window.addEventListener('resize', syncMobile);
    window.addEventListener('orientationchange', syncMobile);
    return () => {
      window.removeEventListener('resize', syncMobile);
      window.removeEventListener('orientationchange', syncMobile);
    };
  }, []);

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
    const target = (isMobileView ? document.documentElement : viewportHostRef.current) as
      | (HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void })
      | null;
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const activeFsEl = doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;

    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (target && activeFsEl !== target) {
          const fn = target.requestFullscreen ?? target.webkitRequestFullscreen;
          const p = fn?.call(target);
          if (p && typeof (p as Promise<void>).catch === 'function') {
            (p as Promise<void>).catch(() => {});
          }
        }
      } catch {
        // Zen fullscreen layout stays active even if native Fullscreen API is blocked (e.g. iOS Safari)
      }
    } else {
      setIsFullscreen(false);
      try {
        if (activeFsEl) {
          const exitFn = doc.exitFullscreen ?? doc.webkitExitFullscreen;
          const p = exitFn?.call(doc);
          if (p && typeof (p as Promise<void>).catch === 'function') {
            (p as Promise<void>).catch(() => {});
          }
        }
      } catch {
        // Ignore
      }
    }
  }, [isFullscreen, isMobileView]);

  useEffect(() => {
    document.body.classList.toggle('mcbuild-fullscreen', isFullscreen);
    return () => {
      document.body.classList.remove('mcbuild-fullscreen');
    };
  }, [isFullscreen]);

  useEffect(() => {
    const onFsChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      if (!doc.fullscreenElement && !doc.webkitFullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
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
  const [focusVoxelRequest, setFocusVoxelRequest] = useState<{ pos: Vec3; seq: number } | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [draggingFile, setDraggingFile] = useState(false);
  const [ctrl, setCtrl] = useState<ViewportController | null>(null);
  const [focusEditorSeq, setFocusEditorSeq] = useState(0);

  // Live Minecraft 1.21.4 Redstone, Fluid, Hopper, Rail & Mob Simulation State
  const simEngineRef = useRef<SimulationEngine | null>(null);
  const [simPlaying, setSimPlaying] = useState(false);
  const [simSpeed, setSimSpeed] = useState(1);
  const [simResetSeq, setSimResetSeq] = useState(0);
  const [simStats, setSimStats] = useState<SimStatsSnapshot | null>(null);
  const [simGridRef, setSimGridRef] = useState<VoxelGrid | null>(null);
  const [inspectedBlock, setInspectedBlock] = useState<SimBlockInspection | null>(null);
  const [inspectedEntity, setInspectedEntity] = useState<SimEntityInspection | null>(null);
  const selectedInspectTargetRef = useRef<{ kind: 'block'; pos: Vec3 } | { kind: 'entity'; id: string } | null>(null);

  const baseGrid: VoxelVolume | null =
    compiledAssembly?.world ??
    importedGrid?.grid ??
    (compiled
      ? activePassIndex >= 0 && activePassIndex < compiled.passSnapshots.length
        ? compiled.passSnapshots[activePassIndex].grid
        : compiled.grid
      : null);

  const activeGrid: VoxelVolume | null = simGridRef ?? baseGrid;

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
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setCameraMode(mode);
      if (ctrl) {
        ctrl.releaseAllVirtualKeys();
        ctrl.setCameraMode(mode);
        if (!isMobileView && (mode === 'walk' || mode === 'fly')) {
          ctrl.requestPointerLock();
        } else {
          ctrl.exitPointerLock();
        }
      }
    },
    [ctrl, isMobileView]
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

  // Initialize / reset SimulationEngine whenever the loaded single-build VoxelGrid changes
  useEffect(() => {
    if (!bundle || compiledAssembly || !baseGrid || !('clone' in baseGrid)) {
      simEngineRef.current = null;
      setSimGridRef(null);
      setSimStats(null);
      setSimPlaying(false);
      setInspectedBlock(null);
      setInspectedEntity(null);
      selectedInspectTargetRef.current = null;
      ctrl?.setSimulationRenderState([], [], 1);
      return;
    }
    const simCfg = compiled?.simulation;
    const vol = (baseGrid as VoxelGrid).volume;
    const allowSim =
      vol <= SIM_AUTO_VOLUME_LIMIT ||
      (Boolean(simCfg?.enabled) && vol <= SIM_EXPLICIT_VOLUME_LIMIT);
    if (!allowSim) {
      simEngineRef.current = null;
      setSimGridRef(null);
      setSimStats(null);
      setSimPlaying(false);
      setInspectedBlock(null);
      setInspectedEntity(null);
      selectedInspectTargetRef.current = null;
      ctrl?.setSimulationRenderState([], [], 1);
      return;
    }
    const engine = new SimulationEngine(baseGrid as VoxelGrid, bundle.registry, {
      config: simCfg,
    });
    simEngineRef.current = engine;
    setSimGridRef(engine.grid);
    setSimStats(engine.getStats());
    setInspectedBlock(null);
    setInspectedEntity(null);
    selectedInspectTargetRef.current = null;
    setSimPlaying(Boolean(simCfg?.autoStart));
    ctrl?.setSimulationRenderState(engine.entities, engine.particles, 1);
  }, [bundle, compiled, compiledAssembly, importedGrid, activePassIndex, simResetSeq]);

  // Sync entity render state once ViewportController mounts
  useEffect(() => {
    const engine = simEngineRef.current;
    if (ctrl && engine) {
      ctrl.setSimulationRenderState(engine.entities, engine.particles, 1);
    }
  }, [ctrl, simGridRef]);

  const refreshLiveInspector = useCallback(() => {
    const engine = simEngineRef.current;
    const target = selectedInspectTargetRef.current;
    if (!engine || !target) return;
    if (target.kind === 'block') {
      setInspectedBlock(engine.inspectBlock(target.pos));
      setInspectedEntity(null);
    } else {
      const info = engine.inspectEntity(target.id);
      setInspectedEntity(info);
      setInspectedBlock(null);
      if (!info) {
        selectedInspectTargetRef.current = null;
        ctrl?.setSelectedEntityId(null);
      }
    }
  }, [ctrl]);

  const applySimDelta = useCallback(
    (delta: { dirtyVoxels: Vec3[]; geometryChanged: boolean; lightChanged: boolean }, alpha = 1) => {
      const engine = simEngineRef.current;
      if (!engine || !ctrl) return;
      if (delta.dirtyVoxels.length > 0) {
        ctrl.updateDirtyVoxels(delta.dirtyVoxels, {
          geometryChanged: delta.geometryChanged,
          lightChanged: delta.lightChanged,
        });
      }
      ctrl.setSimulationRenderState(engine.entities, engine.particles, alpha);
    },
    [ctrl]
  );

  // Smooth 60 FPS Simulation Loop (20 * simSpeed TPS with sub-tick interpolation!)
  useEffect(() => {
    if (!simPlaying) return;
    let rafId = 0;
    let lastMs = performance.now();
    let accumMs = 0;
    let lastUiSyncMs = 0;

    const frame = (now: number) => {
      const engine = simEngineRef.current;
      if (!engine) return;
      const dtMs = Math.min(120, now - lastMs);
      lastMs = now;
      const tickMs = 1000 / (20 * simSpeed);
      accumMs += dtMs;

      const maxSteps = Math.max(2, Math.ceil(simSpeed * 2));
      let steps = 0;
      const batchDirty: Vec3[] = [];
      let anyGeom = false;
      let anyLight = false;

      while (accumMs >= tickMs && steps < maxSteps) {
        const d = engine.stepTick();
        if (d.dirtyVoxels.length > 0) {
          for (let i = 0; i < d.dirtyVoxels.length; i++) batchDirty.push(d.dirtyVoxels[i]);
        }
        if (d.geometryChanged) anyGeom = true;
        if (d.lightChanged) anyLight = true;
        accumMs -= tickMs;
        steps++;
      }
      if (accumMs > tickMs * 2) accumMs = 0;

      const alpha = Math.max(0, Math.min(1, accumMs / tickMs));
      if (ctrl) {
        if (batchDirty.length > 0) {
          ctrl.updateDirtyVoxels(batchDirty, { geometryChanged: anyGeom, lightChanged: anyLight });
        }
        ctrl.setSimulationRenderState(engine.entities, engine.particles, alpha);
      }

      if (now - lastUiSyncMs >= 160) {
        lastUiSyncMs = now;
        setSimStats(engine.getStats());
        refreshLiveInspector();
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [simPlaying, simSpeed, ctrl, refreshLiveInspector]);

  const handleStepTick = useCallback(() => {
    const engine = simEngineRef.current;
    if (!engine) return;
    setSimPlaying(false);
    const d = engine.stepTick();
    applySimDelta(d, 1);
    setSimStats(engine.getStats());
    refreshLiveInspector();
  }, [applySimDelta, refreshLiveInspector]);

  const handleResetSim = useCallback(() => {
    setSimPlaying(false);
    setSimResetSeq((s) => s + 1);
  }, []);

  const handleQuickSpawn = useCallback(
    (type: SimEntityType) => {
      const engine = simEngineRef.current;
      if (!engine) return;
      const basePos: [number, number, number] = selectedHit
        ? [selectedHit.pos[0] + 0.5, selectedHit.pos[1] + 1.05, selectedHit.pos[2] + 0.5]
        : [
            Math.floor(engine.grid.size[0] * 0.5) + 0.5,
            Math.min(engine.grid.size[1] - 2, Math.max(2, Math.floor(engine.grid.size[1] * 0.6))),
            Math.floor(engine.grid.size[2] * 0.5) + 0.5,
          ];
      engine.spawnEntity({
        type,
        pos: basePos,
        item: type === 'item' ? 'minecraft:iron_ingot' : undefined,
        count: type === 'item' ? 8 : undefined,
      });
      ctrl?.setSimulationRenderState(engine.entities, engine.particles, 1);
      setSimStats(engine.getStats());
    },
    [ctrl, selectedHit]
  );

  const handleRunTrigger = useCallback(
    (triggerId: string) => {
      const engine = simEngineRef.current;
      if (!engine) return;
      const d = engine.runTrigger(triggerId);
      applySimDelta(d, 1);
      setSimStats(engine.getStats());
      refreshLiveInspector();
    },
    [applySimDelta, refreshLiveInspector]
  );

  const handleInteractBlock = useCallback(
    (pos: Vec3) => {
      const engine = simEngineRef.current;
      if (!engine) return;
      const d = engine.interactBlock(pos);
      applySimDelta(d, 1);
      setSimStats(engine.getStats());
      setInspectedBlock(engine.inspectBlock(pos));
    },
    [applySimDelta]
  );

  const handleViewportSelect = useCallback(
    (hit: RaycastHit | null) => {
      setSelectedHit(hit);
      if (!hit) {
        setHighlightPos(null);
        setInspectedBlock(null);
        setInspectedEntity(null);
        selectedInspectTargetRef.current = null;
        ctrl?.setSelectedEntityId(null);
        return;
      }

      const engine = simEngineRef.current;
      if (hit.entityId && engine) {
        setHighlightPos(null);
        ctrl?.setSelectedEntityId(hit.entityId);
        selectedInspectTargetRef.current = { kind: 'entity', id: hit.entityId };
        setInspectedBlock(null);
        setInspectedEntity(engine.inspectEntity(hit.entityId));
        return;
      }

      setHighlightPos(hit.pos);
      ctrl?.setSelectedEntityId(null);
      if (engine) {
        selectedInspectTargetRef.current = { kind: 'block', pos: hit.pos };
        setInspectedEntity(null);
        const info = engine.inspectBlock(hit.pos);
        // Directly flip levers / press buttons / open trapdoors & doors on click!
        if (info?.isInteractable) {
          const d = engine.interactBlock(hit.pos);
          applySimDelta(d, 1);
          setSimStats(engine.getStats());
          setInspectedBlock(engine.inspectBlock(hit.pos));
        } else {
          setInspectedBlock(info);
        }
      }
    },
    [ctrl, applySimDelta]
  );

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
    async (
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
      setCompileProgress({ percent: 8, label: 'Parsing blueprint JSON...' });
      await yieldToPaintFrame();
      try {
        const cleanedText = cleanUploadedJsonText(text);
        const parsedRaw = JSON.parse(cleanedText);
        if (parsedRaw && typeof parsedRaw === 'object' && 'modules' in parsedRaw && 'placements' in parsedRaw) {
          setCompileProgress({ percent: 25, label: 'Compiling multi-module assembly...' });
          await yieldToPaintFrame();
          await compileAssemblyJsonText(cleanedText, resBundle, preserveCamera, linkedFilesOverride);
          return;
        }
        const bp = parseBuildBlueprint(parsedRaw);
        const bpVolume = bp.meta.size[0] * bp.meta.size[1] * bp.meta.size[2];
        const linterFn = bpVolume <= BROWSER_AUTO_LINT_VOLUME_LIMIT ? runLinters : undefined;
        const onProgress = (info: { percent: number; label: string }) => {
          setCompileProgress({ percent: info.percent, label: info.label });
        };
        if (bp.areaFiles && Object.keys(bp.areaFiles).length > 0) {
          const res = await compileBlueprintWithAreasAsync(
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
            linterFn,
            { onProgress }
          );
          applyCompiledBuild(res, preserveCamera);
          return;
        }
        const res = await compileBlueprintAsync(bp, resBundle.registry, linterFn, { onProgress });
        applyCompiledBuild(res, preserveCamera);
      } catch (err) {
        setCompileError(err instanceof Error ? err.message : String(err));
        setFocusEditorSeq((s) => s + 1);
      } finally {
        setCompileProgress(null);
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

      const issues =
        imported.grid.volume <= BROWSER_AUTO_LINT_VOLUME_LIMIT
          ? runLinters(imported.grid, resBundle.registry)
          : [];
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
            setCompileProgress({ percent: 25, label: 'Compiling large assembly...' });
            await yieldToPaintFrame();
            setJsonSource(embedded.content);
            try {
              await compileAssemblyJsonText(embedded.content, resBundle, false, embedded.linkedFiles);
            } finally {
              setCompileProgress(null);
            }
          } else if (embedded.kind === 'json') {
            setJsonSource(embedded.content);
            await compileJsonText(embedded.content, resBundle, false, embedded.linkedFiles);
          } else {
            setCompileProgress({ percent: 35, label: 'Importing schematic...' });
            await yieldToPaintFrame();
            try {
              const buf = decodeBase64ToBytes(embedded.content);
              loadBinarySchematicBuffer(buf, embedded.filename, embedded.kind, resBundle);
            } finally {
              setCompileProgress(null);
            }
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
      className="flex h-[100dvh] w-screen flex-col overflow-hidden bg-slate-950 text-slate-100"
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
      {!isFullscreen && !isMobileView && (
        <UploadAndGalleryBar
          buildName={activeMeta.name}
          selectedSampleId={selectedSampleId}
          onSelectSample={(sample) => bundle && loadSample(sample, bundle)}
          onUploadFile={handleUploadFile}
          cameraMode={cameraMode}
          onToggleCameraMode={handleToggleCameraMode}
          showGrid={showGrid}
          onToggleGrid={() => setShowGrid((g) => !g)}
          isMobileView={isMobileView}
          onToggleMobileView={() => {
            userOverrodeMobileRef.current = true;
            ctrl?.exitPointerLock();
            ctrl?.releaseAllVirtualKeys();
            setIsMobileView((v) => !v);
          }}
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
          {(!bundle || compileProgress) && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/92 px-6 backdrop-blur-xs">
              <div className="w-full max-w-sm rounded-2xl border border-emerald-500/35 bg-slate-900/95 p-5 shadow-2xl">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-emerald-300">
                  <span className="truncate">
                    {!bundle
                      ? 'Loading Minecraft 1.21.4 textures & models...'
                      : compileProgress?.label}
                  </span>
                  <span className="shrink-0 font-mono text-emerald-200">
                    {!bundle ? '10%' : `${compileProgress?.percent ?? 50}%`}
                  </span>
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all duration-200"
                    style={{ width: `${!bundle ? 12 : Math.max(8, compileProgress?.percent ?? 50)}%` }}
                  />
                </div>
                <p className="mt-2.5 text-[11px] text-slate-400">
                  {!bundle
                    ? 'Unpacking block registry and texture atlas...'
                    : 'Building voxel geometry in non-blocking slices — please wait...'}
                </p>
              </div>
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
            isMobileView={isMobileView}
            onToggleFullscreen={toggleFullscreen}
            onToggleCameraMode={handleToggleCameraMode}
            onChangeShaderSettings={updateShaderSettings}
            onCaptureScreenshot={handleCaptureScreenshot}
            highlightPos={highlightPos}
            focusVoxelRequest={focusVoxelRequest}
            hoveredHit={hoveredHit}
            selectedHit={selectedHit}
            onHover={setHoveredHit}
            onSelect={handleViewportSelect}
            onControllerReady={setCtrl}
            presetRequest={presetRequest}
            buildSeq={buildSeq}
          />

          {simStats && !isMobileView && (
            <SimulationBar
              playing={simPlaying}
              speed={simSpeed}
              stats={simStats}
              triggers={compiled?.simulation?.triggers ?? []}
              hasRoomsBarAbove={!isFullscreen && !compiledAssembly && Boolean(compiled && roomZonesList.length > 0)}
              onTogglePlay={() => setSimPlaying((p) => !p)}
              onStepTick={handleStepTick}
              onChangeSpeed={setSimSpeed}
              onReset={handleResetSim}
              onQuickSpawn={handleQuickSpawn}
              onRunTrigger={handleRunTrigger}
            />
          )}

          {isMobileView && (
            <MobileControlsOverlay
              buildName={activeMeta.name}
              selectedSampleId={selectedSampleId}
              onSelectSample={(sample) => bundle && loadSample(sample, bundle)}
              onUploadFile={handleUploadFile}
              cameraMode={cameraMode}
              onToggleCameraMode={handleToggleCameraMode}
              onVirtualKey={(code, pressed) => ctrl?.setVirtualKey(code, pressed)}
              onZoomOrbit={(factor) => ctrl?.zoomOrbit(factor)}
              onSnapPreset={(preset) => setPresetRequest((prev) => ({ preset, seq: (prev?.seq ?? 0) + 1 }))}
              onRespawnWalk={() => ctrl?.respawnWalk()}
              onCycleFlySpeed={(mult) => ctrl?.setFlySpeedMultiplier(mult)}
              shaderSettings={shaderSettings}
              onChangeShaderSettings={updateShaderSettings}
              onCaptureScreenshot={handleCaptureScreenshot}
              onOpenExport={() => setExportOpen(true)}
              isFullscreen={isFullscreen}
              onToggleFullscreen={toggleFullscreen}
              onExitMobileView={() => {
                userOverrodeMobileRef.current = true;
                ctrl?.releaseAllVirtualKeys();
                setIsMobileView(false);
              }}
              stats={activeStats}
              maxGridY={activeGrid ? Math.max(0, activeGrid.size[1] - 1) : 32}
              yRange={yRange}
              onChangeYRange={setYRange}
              simStats={simStats}
              simPlaying={simPlaying}
              simSpeed={simSpeed}
              onToggleSimPlay={() => setSimPlaying((p) => !p)}
              onStepSimTick={handleStepTick}
              onChangeSimSpeed={setSimSpeed}
              onResetSim={handleResetSim}
              rooms={roomZonesList}
              activeRoomId={activeRoomId}
              onSelectRoom={(zn) => {
                if (!zn || !compiled) {
                  setActiveRoomId(null);
                  setSingleLayerMode(false);
                  if (compiled) setYRange([0, Math.max(0, compiled.grid.size[1] - 1)]);
                  ctrl?.snapCamera('iso');
                  return;
                }
                setActiveRoomId(zn.name);
                const fy = zn.floorY ?? zn.from[1];
                setSingleLayerMode(false);
                setYRange([
                  Math.max(0, fy - 1),
                  Math.min(compiled.grid.size[1] - 1, zn.to[1]),
                ]);
                ctrl?.focusBox(zn.from, zn.to, false);
              }}
            />
          )}

          <LiveInspectorPopup
            blockInfo={inspectedBlock}
            entityInfo={inspectedEntity}
            onInteractBlock={handleInteractBlock}
            onClose={() => {
              setInspectedBlock(null);
              setInspectedEntity(null);
              selectedInspectTargetRef.current = null;
              ctrl?.setSelectedEntityId(null);
            }}
          />

          {!isFullscreen && !isMobileView && compiledAssembly && (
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

          {!isFullscreen && !isMobileView && !compiledAssembly && compiled && roomZonesList.length > 0 && (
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

          {!isFullscreen && !isMobileView && activeGrid && (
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

        {!isFullscreen && !isMobileView && (
          <InspectorTabs
            buildName={activeMeta.name}
            buildDescription={activeMeta.description}
            stats={activeStats}
            issues={activeIssues}
            jsonSource={jsonSource}
            compileError={compileError}
            focusEditorSeq={focusEditorSeq}
            simStats={simStats}
            simPlaying={simPlaying}
            onToggleSpawner={(id, en) => {
              simEngineRef.current?.toggleSpawner(id, en);
              if (simEngineRef.current) setSimStats(simEngineRef.current.getStats());
            }}
            onTriggerSpawnerNow={(id) => {
              const engine = simEngineRef.current;
              if (!engine) return;
              const d = engine.triggerSpawnerNow(id);
              applySimDelta(d, 1);
              setSimStats(engine.getStats());
            }}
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
              setFocusVoxelRequest((prev) => ({ pos, seq: (prev?.seq ?? 0) + 1 }));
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
