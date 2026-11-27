/**
 * STAGE 1+ — perf HUD (render / UI layer — NOT src/sim, NOT src/math).
 *
 * Always-on chip showing live FPS, frame timing, population, connectome density, worker pool
 * utilization, memory, and tier — plus one-tap tier switching (`?tier=` reload).
 *
 * DETERMINISM-SAFE: reads only render-layer + read-only sim telemetry; never mutates sim/RNG.
 * Headless-safe: with no DOM it returns a no-op updater.
 */
import { Level } from '../core/frame-governor';

// Six-rung population ladder. The active tier may change population scale, never visual fidelity.
const TIERS = ['phone', 'tablet', 'laptop', 'desktop', 'ultra', 'mega'] as const;

/** Governor level → short human label. Pure. Runtime monitor is locked full. */
export function qualityLabel(_level: Level): string {
  return 'full';
}

/** FPS → status bucket (drives the readout colour). Pure. */
export function fpsBucket(fps: number): 'good' | 'ok' | 'bad' {
  if (fps >= 50) return 'good';
  if (fps >= 25) return 'ok';
  return 'bad';
}

const BUCKET_COLOR: Record<'good' | 'ok' | 'bad', string> = {
  good: '#5fe39a',
  ok: '#ffce6b',
  bad: '#ff6b6b',
};

/** Read-only sim telemetry surfaced in the HUD (from World.getPerfSnapshot). */
export interface PerfHudWorldMetrics {
  entities: number;
  maxEntities: number;
  connectomeLinks: number;
  wildernessEntities: number;
  wildernessChunks: number;
  workerTotal: number;
  workerActive: number;
  workersReady: boolean;
  hardwareCores: number;
  simFrame: number;
  /** Accepted ambient numerical backend only; never describes the visible core organism brains. */
  ambientCompute?: string;
}

/** Read-only WebGL renderer telemetry (zero-overhead counters from renderer.info). */
export interface PerfHudGpuMetrics {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  programs: number;
  dpr: number;
}

/** Read-only runtime/compute architecture telemetry. */
export interface PerfHudRuntimeMetrics {
  wasmCompiler?: string;
  wasmKernels: number;
  wasmReady: boolean;
  sharedMemory: boolean;
  wildMode: boolean;
  heapLimitMb?: number;
  peakMs?: number;
}

/** Full HUD update payload — pure formatters consume this. */
interface PerfHudSnapshot {
  fps: number;
  level: Level;
  frameMs: number;
  p95Ms: number;
  heapMb: number;
  tier: string;
  world: PerfHudWorldMetrics;
  /** Social-field execution (ADR 0019), e.g. `3 cores · 96% off-thread`; omitted = not shown. */
  social?: string;
  gpu?: PerfHudGpuMetrics;
  runtime?: PerfHudRuntimeMetrics;
}

/** Format the timing row: `16 ms · p95 22 ms · 412 MB`. Pure. */
export function formatTimingLine(frameMs: number, p95Ms: number, heapMb: number): string {
  const ms = `${Math.round(frameMs)} ms`;
  const p95 = p95Ms > 0 ? ` · p95 ${Math.round(p95Ms)} ms` : '';
  const heap = heapMb > 0 ? ` · ${Math.round(heapMb)} MB` : '';
  return ms + p95 + heap;
}

/** Format WebGL GPU throughput & resource counts. Pure. */
export function formatGpuLine(gpu: PerfHudGpuMetrics): string {
  const tris =
    gpu.triangles >= 1_000_000
      ? `${(gpu.triangles / 1_000_000).toFixed(2)}M`
      : gpu.triangles >= 1_000
        ? `${Math.round(gpu.triangles / 1_000)}k`
        : `${Math.round(gpu.triangles)}`;
  return `gpu ${Math.round(gpu.drawCalls)} dc · ${tris} tris · ${gpu.geometries}g/${gpu.textures}t/${gpu.programs}p · dpr ${gpu.dpr.toFixed(2)}`;
}

/** Format Zig WASM, SharedArrayBuffer, entropy mode, and peak/heap telemetry. Pure. */
export function formatRuntimeLine(rt: PerfHudRuntimeMetrics, heapMb = 0): string {
  const wasm = rt.wasmReady ? `zig ${rt.wasmCompiler ?? '0.17'} (${rt.wasmKernels}k)` : 'wasm off';
  const sab = rt.sharedMemory ? 'sab' : 'copy';
  const mode = rt.wildMode ? 'wild' : 'seeded';
  const peak = rt.peakMs && rt.peakMs > 0 ? ` · max ${Math.round(rt.peakMs)} ms` : '';
  const pct =
    rt.heapLimitMb && rt.heapLimitMb > 0 && heapMb > 0
      ? ` · heap ${Math.min(100, Math.round((heapMb / rt.heapLimitMb) * 100))}%`
      : '';
  return `${wasm} · ${sab} · ${mode}${peak}${pct}`;
}

/** Format the population row: `n 10,000/50,000 · links 40,120 · wild 640`. Pure. */
export function formatPopulationLine(w: PerfHudWorldMetrics): string {
  const n = `${w.entities.toLocaleString()}/${w.maxEntities.toLocaleString()}`;
  const links = w.connectomeLinks.toLocaleString();
  const wild =
    w.wildernessEntities > 0
      ? ` · wild ${w.wildernessEntities.toLocaleString()} (${w.wildernessChunks} ch)`
      : '';
  return `n ${n} · links ${links}${wild}`;
}

/** Format worker/cpu row: `cpu 16c · workers 16 (2 act)`. Pure. */
export function formatWorkerLine(w: PerfHudWorldMetrics): string {
  const cores = `${w.hardwareCores}c`;
  if (!w.workersReady || w.workerTotal === 0) return `cpu ${cores} · workers off`;
  const act = w.workerActive > 0 ? ` (${w.workerActive} act)` : '';
  return `cpu ${cores} · workers ${w.workerTotal}${act}`;
}

/** Distinguish auxiliary compute from core cognition and graphics. */
export function formatComputeLine(w: PerfHudWorldMetrics, social?: string): string {
  const field = social === undefined ? '' : ` · social: ${social}`;
  return `ambient: ${w.ambientCompute ?? 'pending'}${field} · core brains: CPU`;
}

interface PerfHud {
  /** Update the readout. O(1) text writes only. */
  update(snapshot: PerfHudSnapshot): void;
  /** Unmount the perf chip from the DOM (HMR / teardown safe). */
  dispose(): void;
}

const NOOP: PerfHud = { update: () => undefined, dispose: () => undefined };

const EMPTY_WORLD: PerfHudWorldMetrics = {
  entities: 0,
  maxEntities: 0,
  connectomeLinks: 0,
  wildernessEntities: 0,
  wildernessChunks: 0,
  workerTotal: 0,
  workerActive: 0,
  workersReady: false,
  hardwareCores: 1,
  simFrame: 0,
};

/**
 * Mount the perf chip into the document and return an updater. Headless-safe: returns a no-op updater
 * when there is no DOM (e.g. under `bun test`), so importing/calling this never throws off-browser.
 */
export function mountPerfHud(currentTier: string): PerfHud {
  if (typeof document === 'undefined' || !document.body) return NOOP;

  const mountParent = document.getElementById('perf-slot') ?? document.body;
  if (document.getElementById('perf-hud')) return NOOP;

  const el = document.createElement('div');
  el.id = 'perf-hud';

  const fpsEl = document.createElement('span');
  const qEl = document.createElement('span');
  qEl.className = 'perf-hud-quality';
  const line1 = document.createElement('div');
  line1.appendChild(fpsEl);
  line1.appendChild(document.createTextNode(' · '));
  line1.appendChild(qEl);

  const timingEl = document.createElement('div');
  timingEl.className = 'perf-hud-metrics';
  const popEl = document.createElement('div');
  popEl.className = 'perf-hud-metrics';
  const workerEl = document.createElement('div');
  workerEl.className = 'perf-hud-metrics';
  const computeEl = document.createElement('div');
  computeEl.className = 'perf-hud-metrics';
  computeEl.title =
    'Ambient numerical population only. WebGL draws the world; NPU inference is not active.';
  const gpuEl = document.createElement('div');
  gpuEl.className = 'perf-hud-metrics';
  const runtimeEl = document.createElement('div');
  runtimeEl.className = 'perf-hud-metrics';

  const tierRow = document.createElement('div');
  tierRow.className = 'perf-hud-row';
  for (const t of TIERS) {
    const b = document.createElement('button');
    b.textContent = t === currentTier ? `[${t}]` : t;
    b.title = `Switch to the ${t} tier (reloads)`;
    b.className = 'perf-hud-tier' + (t === currentTier ? ' current' : '');
    b.addEventListener('click', () => {
      const u = new URL(window.location.href);
      u.searchParams.set('tier', t);
      window.location.href = u.toString();
    });
    tierRow.appendChild(b);
  }

  const hint = document.createElement('div');
  hint.className = 'perf-hud-hint';
  hint.textContent = 'fly: drag · scroll · WASD';

  el.appendChild(line1);
  // Keep execution provenance near the top of the chip, visible above the expanded toolbar.
  el.appendChild(computeEl);
  el.appendChild(timingEl);
  el.appendChild(gpuEl);
  el.appendChild(popEl);
  el.appendChild(workerEl);
  el.appendChild(runtimeEl);
  el.appendChild(tierRow);
  el.appendChild(hint);
  mountParent.appendChild(el);

  return {
    update(snapshot: PerfHudSnapshot): void {
      const bucket = fpsBucket(snapshot.fps);
      fpsEl.textContent = `${Math.round(snapshot.fps)} fps`;
      fpsEl.style.color = BUCKET_COLOR[bucket];
      qEl.textContent = `q: ${qualityLabel(snapshot.level)} · ${snapshot.tier}`;
      timingEl.textContent = formatTimingLine(snapshot.frameMs, snapshot.p95Ms, snapshot.heapMb);
      if (snapshot.gpu) {
        gpuEl.textContent = formatGpuLine(snapshot.gpu);
        gpuEl.style.display = '';
      } else {
        gpuEl.style.display = 'none';
      }
      popEl.textContent = formatPopulationLine(snapshot.world);
      workerEl.textContent = formatWorkerLine(snapshot.world);
      computeEl.textContent = formatComputeLine(snapshot.world, snapshot.social);
      if (snapshot.runtime) {
        runtimeEl.textContent = formatRuntimeLine(snapshot.runtime, snapshot.heapMb);
        runtimeEl.style.display = '';
      } else {
        runtimeEl.style.display = 'none';
      }
    },
    dispose(): void {
      el.remove();
    },
  };
}

/** Headless default for tests importing format helpers. */
export { EMPTY_WORLD };
