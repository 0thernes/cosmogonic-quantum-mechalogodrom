<!-- reviewed: 2026-06-27 | repo-wide consistency audit | canonical facts: docs/VERIFICATION-ANALYTICAL-DATA.md -->

# Benchmarks

Measured results for the hot-path primitives. Reproduce with `bun run bench`
(or any single suite, e.g. `bun bench/spatial-hash.bench.ts`).

## Environment

|         |                                                               |
| ------- | ------------------------------------------------------------- |
| Date    | 2026-06-09                                                    |
| CPU     | Intel Core Ultra 9 275HX (~3.46 GHz observed)                 |
| Runtime | Bun 1.3.x (x64-win32), mitata 1.0.34                          |
| Inputs  | Deterministic via `mulberry32(42)` — identical data every run |

## Results

### Flat SpatialHash + 26-Kernel Zig 0.17.0 WebAssembly Acceleration + Zero-Alloc Hot Loops (2026-11-26 / 2026-11-27)

Measured 2026-11-26 / 2026-11-27 on Windows 11 x64, Intel Core Ultra 9 275HX (24 logical processors), Bun 1.3.14, Zig 0.17.0 (`wasm32-freestanding`, `-fstrip -O ReleaseFast -mcpu=mvp+simd128+bulk_memory+nontrapping_fptoint+sign_ext`, `67,623 B`, 26 exported kernels, `14/14` Zig tests), comparing baseline commit `a1c3886c` against the hardened build with 0-ULP bit-identical deterministic trajectories (`wild = false`):

#### Paired Core-Loop Profile (seed `1337`, 15 steady-state frames, 1 core)

| Subsystem / Kernel                             |            Baseline (`a1c3886c`) |                   Hardened (Now) | Measured Ratio & Notes                                                                |
| :--------------------------------------------- | -------------------------------: | -------------------------------: | :------------------------------------------------------------------------------------ |
| `SpatialHash` rebuild (`5,000` entities)       |                        `1.99 ms` |                        `0.47 ms` | **4.23x faster** (flat `128x128` direct table + overflow `Map`)                       |
| `EntityBrain.thinkAll` (`5,000` entities)      |                        `3.18 ms` |                        `1.49 ms` | **2.13x faster** (unrolled `forwardFp32`)                                             |
| `EntityManager.update` (`5,000`, 1 core)       |                       `66.27 ms` |                       `22.02 ms` | **3.01x faster** (flat hash + `decideFactionInto` + single `rotation.set`)            |
| `Connectome.update` (`5,000`, `20,677` links)  |                       `32.40 ms` |                        `3.96 ms` | **8.18x faster** (`cqm_connectome_step` Zig WASM SoA + sparse CSR)                    |
| `InstancedEntityRenderer.sync` (`5,000`)       |                        `3.75 ms` |                        `1.98 ms` | **1.89x faster** (flat `geoIdTable` + cached `Pool` typed arrays)                     |
| **Sum of 5 core loops (`5,000` entities)**     |                  **`107.60 ms`** |                   **`29.92 ms`** | **3.60x faster** (1 core, before multi-core social offload)                           |
| `SpatialHash` rebuild (`10,000` entities)      |                        `2.91 ms` |                        `0.99 ms` | **2.94x faster**                                                                      |
| `EntityBrain.thinkAll` (`10,000` entities)     |                        `5.63 ms` |                        `2.92 ms` | **1.93x faster**                                                                      |
| `EntityManager.update` (`10,000`, 1 core)      |                      `103.70 ms` |                       `31.93 ms` | **3.25x faster** (`applyBehavior`: `50.96 -> 7.21 ms` [**7.07x**])                    |
| `scanSocialRange` solo (`10,000`, 1 core)      |                       `24.49 ms` |                        `9.81 ms` | **2.50x faster** (`cqm_social_scan_range` Zig WASM)                                   |
| `Connectome.update` (`10,000`, `81,188` links) |                      `170.16 ms` |                        `9.48 ms` | **17.95x faster** (0-ULP bit-identical links, `actDelta`, & 11-float instances)       |
| `InstancedEntityRenderer.sync` (`10,000`)      |                        `6.86 ms` |                        `2.66 ms` | **2.58x faster**                                                                      |
| **Sum of 5 core loops (`10,000` entities)**    |                  **`289.26 ms`** |                   **`47.98 ms`** | **6.03x faster** (1 core, before multi-core social offload)                           |
| `ReactionDiffusionSystem` (`256x256`, 1 step)  | `0.55 ms` (JS) / `1.10 ms` (Zig) | `0.40 ms` (JS) / `0.47 ms` (Zig) | Honest negative finding: single-step JS beats Zig WASM due to `768 KiB` boundary copy |

#### Paired Multi-Core `bench:social-field` Medians (`POPS=5000,10000 FRAMES=30`, 8 worker cores, 12 ms sleep gap, seed `0xb0d6e7`)

| Organisms | Route                                  | Baseline (`a1c3886c`) |        Hardened (Now) |   Speedup |
| --------: | :------------------------------------- | --------------------: | --------------------: | --------: |
|   `5,000` | 1 core                                 |             `57.8 ms` |             `13.4 ms` | **4.31x** |
|   `5,000` | 8 cores, copied (phase 1)              |     `58.8 ms` (26/30) |     `11.1 ms` (28/30) | **5.30x** |
|   `5,000` | 8 cores, `SharedArrayBuffer` (phase 2) |     `33.7 ms` (28/30) |  **`7.8 ms`** (28/30) | **4.32x** |
|  `10,000` | 1 core                                 |            `104.5 ms` |             `30.0 ms` | **3.48x** |
|  `10,000` | 8 cores, copied (phase 1)              |     `76.5 ms` (26/30) |     `25.9 ms` (28/30) | **2.95x** |
|  `10,000` | 8 cores, `SharedArrayBuffer` (phase 2) |     `61.3 ms` (28/30) | **`14.6 ms`** (28/30) | **4.20x** |

### Organism social field across CPU cores (ADR 0019)

Measured 2026-10-23 in a 4-vCPU Linux container with Bun 1.4.2, using 3 social worker cores
(`min(8, cores − 1)`). Reproduce with `bun run bench:social-field`, which takes the environment
variables `GAP`, `POPS` and `FRAMES`. The script drives the real `SocialScanPool` and worker script
under Bun, sleeping a 12 ms gap between updates in place of render time.

Each figure is the median main-thread `EntityManager.update` time over 60 steady-state frames, from
seed `0xb0d6e7`. CPU only; GPU draw cost is excluded. Ranges span repeated runs on this container.
The base column was measured at `e590f8c4` with the earlier probe, which also included
`InstancedEntityRenderer.sync` (≈ 1–11 ms).

| Organisms | Base, 1 core, unbounded | Bounded field, 1 core | Bounded field + 3 worker cores |
| --------: | ----------------------: | --------------------: | -----------------------------: |
|     5,000 |                 ≈ 30 ms |              25–27 ms |                       11–13 ms |
|    10,000 |                ≈ 133 ms |              47–55 ms |                       22–26 ms |
|    25,000 |                ≈ 865 ms |            128–150 ms |                       73–88 ms |

- **Worker coverage:** workers answered 84–88 of 90 frames. The first two updates always scan on
  the main thread by construction.
- **Kernel alone:** about 20 ms per 10,000 organisms on one core, branch-bound. Cell-order
  traversal and hoisting gave no gain.
- **Below the threshold:** at 2,000 organisms or fewer the field is never built, and timings and
  trajectories are those of the exact legacy scan.

### Organism social field in shared memory (ADR 0019 phase 2)

Measured 2026-10-23 in the same 4-vCPU Linux container with 3 social worker cores, on the repo's
pinned Bun 1.3.14 (`bun run` resolves `node_modules/.bin/bun`). `bun run bench:social-field` now runs
every population three ways: on one core, with the copy pool (phase 1, any page), and with the
shared-memory pool (phase 2, cross-origin isolated pages). Bun always has `SharedArrayBuffer`.
"Before" figures come from the unmodified script at `bb3fd3e9`, on the same runtime and machine. Each
figure is the median main-thread `EntityManager.update` time over 60 steady-state frames, from seed
`0xb0d6e7`.

**Default gap (12 ms sleep, which yields like a browser frame).** Ranges span three after-change
runs. In parentheses: frames the cores answered, out of 90.

| Organisms |         1 core | 3 cores, copied (phase 1) | 3 cores, shared (phase 2) |
| --------: | -------------: | ------------------------: | ------------------------: |
|     5,000 |   30.0–32.5 ms |      13.3–16.2 ms (84–88) |      14.4–16.7 ms (83–84) |
|    10,000 |   53.9–64.4 ms |      29.5–36.6 ms (81–84) |      26.8–34.6 ms (84–85) |
|    25,000 | 146.0–172.1 ms |         86.1–95.7 ms (88) |        83.8–109.8 ms (88) |

Before the change (`bb3fd3e9`, three clean runs on Bun 1.3.14): 1 core 31.5–32.4 / 53.1–71.6 /
141.3–157.7 ms, and 3 worker cores 12.2–14.0 / 25.4–33.3 / 80.0–104.5 ms at 5k / 10k / 25k,
answering 83–88 of 90 frames.

**Never-yielding gap (`GAP_MODE=busy`, 12 ms spin).** One run.

| Organisms |   1 core | 3 cores, copied (phase 1) | 3 cores, shared (phase 2) |
| --------: | -------: | ------------------------: | ------------------------: |
|     5,000 |  28.3 ms |               22.7 ms (0) |              12.7 ms (80) |
|    10,000 |  53.7 ms |               50.0 ms (0) |              25.9 ms (84) |
|    25,000 | 141.5 ms |              151.8 ms (0) |              81.2 ms (88) |

- **What phase 2 buys.** With the default gap the two pools are within run-to-run noise on this
  container. The copy is small next to the rest of the update: one snapshot slice costs 0.36–0.72 ms
  at 10k–25k (synthetic dense field). When the main thread never yields,
  copy-pool replies never arrive. Every frame then falls back to the main thread, and at 25k the
  update is slower than one core. Shared cores still answer 80–88 of 90 frames.
- **No shared-memory access penalty.** On the same synthetic field, `scanSocialRange` took 61.5 ms
  on `SharedArrayBuffer` versus 61.3 ms on `ArrayBuffer` at 25k, and 25.8 versus 24.8 ms at 10k
  (interleaved runs; Bun 1.4.2 gave the same picture).
- **Noise.** One-core 25k medians ranged 141–172 ms across these runs. Treat differences under about
  15% between pools in the default mode as noise.

### Browser ambient hybrid compute

Measured 2026-10-23 UTC on Windows, Intel Core Ultra 9 275HX (24 logical processors),
NVIDIA RTX 5070 Ti Laptop GPU and integrated Intel graphics. Installed Chrome 155 selected
NVIDIA/Blackwell; installed Edge 157 selected Intel/Xe-LPG. No experimental browser flags,
cross-origin-isolation headers or system settings were changed. Both lacked `navigator.ml`.
The bundled Chromium probe instead used software WebGL and found no WebGPU adapter; it is not
the source of the hardware results below.

| Browser / adapter | Entities | Main CPU median (ms) | 4 workers median (ms) | GPU round trip median (ms) |
| ----------------- | -------: | -------------------: | --------------------: | -------------------------: |
| Chrome / NVIDIA   |      128 |                 0.10 |                  0.40 |                       4.90 |
| Chrome / NVIDIA   |    1,024 |                 0.30 |                  0.70 |                       4.20 |
| Chrome / NVIDIA   |    8,192 |                 0.80 |                  2.00 |                       5.30 |
| Edge / Intel      |      128 |                 0.10 |                  0.50 |                       4.00 |
| Edge / Intel      |    1,024 |                 0.20 |                  0.90 |                       4.90 |
| Edge / Intel      |    8,192 |                 1.00 |                  3.10 |                       5.90 |

Four warmups and 16 rotated measured trials per route/size, using identical seeded fixtures.
CPU and worker routes include input copies; GPU includes validation, packing, upload, dispatch,
readback and output copies. These are completion latencies, not main-thread blocking durations.
Fine CPU timings are quantized by browser timers. **This small O(n) kernel lost on the GPU.**
At 8,192 entities the NVIDIA round trip alone consumes about 32% of a 16.67 ms frame interval;
asynchronous overlap does not make that a CPU-frame share or a delivered-FPS measurement.

The kernel source SHA-256 for these runs is
`aa56e67e2577eebd0b93a969a2c02ad974f5b188a2bcd68e780a4ee032292874`.
Raw [NVIDIA](../bench/browser-hybrid/receipts/kernel-nvidia-chrome.json) and
[Intel](../bench/browser-hybrid/receipts/kernel-intel-edge.json) receipts preserve the timings,
checks and source hashes. Their original run names are `kernel-chrome-2026-10-23T08-00-57-508Z.json`
and `kernel-edge-2026-10-23T08-01-00-342Z.json`. Reproduce using
`bun bench/browser-hybrid/run.ts chrome kernel` or replace `chrome` with `edge`;
`integration` exercises production calibration, frame acceptance, pause/resume and CPU fallbacks.
The runner writes source hashes, checks and raw samples under `output/hybrid-browser/`.
Install the selected ordinary browser first; no optional GPU flags are added by the runner.

Each adapter passed 75 kernel checks, including sizes 1/127/128/129/1,024/8,192, exact identity
preservation, zero delta, input ownership, repeated steps and CPU-worker parity. The lifecycle
fixture passed 13 checks per adapter. Calibration uses 49 chunks / 6,272 entities, two warmups
and five measured rounds. Both automatic routes retained CPU workers; forced WebGPU still
requires numerical parity and explicitly does not promise a speed improvement.

Negative evidence is retained: an initial reserved-word WGSL compilation failure, and a 50-unit
boundary discrepancy caused by FP32 division rounding before `floor`. The latter was repaired
with a chunk-relative boundary decision, without weakening the fixture or tolerance. This is
bounded FP32 agreement, not universal bit identity or long-run equivalence. The current kernel
does not accelerate visible organisms, Archons, connectome propagation or rendering. GPU-resident
state and larger compatible batches remain a measured migration requirement; the existing
wilderness renderer is deliberately empty.

The preserved [failed compilation](../bench/browser-hybrid/receipts/negative-wgsl-compilation.json)
and [failed boundary calibration](../bench/browser-hybrid/receipts/negative-boundary-calibration.json)
remain distinct from the final passing
[NVIDIA lifecycle](../bench/browser-hybrid/receipts/integration-nvidia-chrome.json) and
[Intel lifecycle](../bench/browser-hybrid/receipts/integration-intel-edge.json) receipts.

After integrating upstream `7ae20238`, the portable runner repeated all 176 assertions against the
merged source: [Chrome kernel](../bench/browser-hybrid/receipts/postmerge-kernel-chrome.json),
[Edge kernel](../bench/browser-hybrid/receipts/postmerge-kernel-msedge.json),
[Chrome lifecycle](../bench/browser-hybrid/receipts/postmerge-integration-chrome.json) and
[Edge lifecycle](../bench/browser-hybrid/receipts/postmerge-integration-msedge.json). These receipts
include source/bundle manifests and retain every timing sample. Automatic selection again retained
CPU workers; the full visible simulation is outside these tests.

#### Biology pool cost after lifecycle and entropy repairs

A separate bounded Bun 1.3.14 CPU-only experiment uses reusable arrays, mixed habitat/stage inputs,
actual dt=0.2, four warmups and twelve samples. Seed preparation is included; World packing,
telemetry summarization, rendering and neural controllers are excluded. Run
`bun bench/biome-state.bench.ts`; it writes raw samples/hashes under `output/biome-state/`.

| Population | Mode                | Initial median / sample p95 (ms) | Portable repeat median / sample p95 (ms) |
| ---------: | ------------------- | -------------------------------: | ---------------------------------------: |
|     10,000 | Seeded              |                    0.696 / 3.084 |                            2.643 / 3.263 |
|     10,000 | One-salt wild batch |                    1.131 / 5.576 |                            0.762 / 2.069 |
|     50,000 | Seeded              |                   4.037 / 14.087 |                            3.723 / 4.070 |
|     50,000 | One-salt wild batch |                    3.700 / 4.163 |                          10.203 / 16.412 |

The [initial receipt](../bench/biome-receipts/initial.json) and
[portable repeat](../bench/biome-receipts/postmerge.json) retain substantial run-to-run variation.
These short samples are not stabilized throughput estimates, browser FPS, or a before/after speedup.
No explanation of the outliers is established. Both runs also compare 336 developmental profiles
exactly against pinned upstream `7ae20238`, plus every state/output lane for a 128-organism kernel at
its original 16ms step (maximum absolute error zero). That allocation-refactor control deliberately
uses the legacy slot counter IDs; it does not claim full trajectory equivalence after lifecycle,
stable-identity and elapsed-time corrections.

#### Production rendering remains a separate bottleneck

A bounded actual-World check under the GitHub Pages project path, installed Chrome/NVIDIA,
phone tier and unchanged visual effects timed out after three frames. The
[failed run](../bench/browser-hybrid/receipts/negative-world-startup.json) and
[CPU profile summary](../bench/browser-hybrid/receipts/world-startup-profile-summary.json)
attribute 35,620 of 38,814 samples (91.77%) to Three.js first-use shader link/info checks.
Blocked main-thread message handling also triggered worker capacity timeouts. This identifies a
cold-start bottleneck; it does not measure steady-state frame rate or refute worker kernel speed.

A [harness-only preparation experiment](../bench/browser-hybrid/receipts/exploratory-scene-preparation.json)
compiled 67 programs asynchronously in 20.64 seconds with 1,559 timer callbacks, preserving the
actual scene, compositor render target and visual settings. The first subsequent rendered World
step still took 21.75 seconds; the following eleven took 114–223 ms under the diagnostic harness.
No engine warmup change is shipped from this partial result. Post-processing/shadow/newly selected
variants and uploads need separate profiling, and the remaining first-use stall is unresolved.

The separate [World functional check](../bench/browser-hybrid/receipts/world-functional-render-bypassed.json)
passed 27 assertions for actual mode selection, accepted backend, HUD text, pause/freeze/resume and
CPU override, **with `engine.render` bypassed explicitly**. It establishes coordinator behavior,
not 3D rendering or production performance. A nine-check harness-only warmup run did render the
actual scene without GL errors, with the residual stalls above retained. Neither result licenses
a claim that the entire app became fast, that 50,000 core organisms are accelerated, or that a
smooth high-quality frame rate is established.

### PRIME observatory data builders (I–IV)

Measured 2026-10-22 (America/Los_Angeles) on Intel Core Ultra 9 275HX, 24 logical processors,
Windows 10.0.26300, Bun 1.3.14. Reproduce with `bun bench/neural-observatory.bench.ts`;
`--output-dir <directory>` also writes the raw timings, runtime context and source hashes.
Separate seeded full/echo snapshots follow 96 completed beats, each with 96 observed history
samples. Construction and snapshot acquisition are excluded. Each condition uses 48 warmups and
200 timed samples in rotated order with a monotonic clock. Source hashes and snapshot/history/output
digests remained unchanged during the measurement.

| Mode | Operation                                               | Mean (ms) | P95 (ms) |
| ---- | ------------------------------------------------------- | --------: | -------: |
| Full | 27 cards, including pairwise quantum mutual information |    0.1461 |   0.1717 |
| Full | Partial Brain graph                                     |    0.0320 |   0.0385 |
| Full | Both builders                                           |    0.1775 |   0.2218 |
| Echo | 27 cards                                                |    0.1351 |   0.1729 |
| Echo | Partial Brain graph                                     |    0.0226 |   0.0393 |
| Echo | Both builders                                           |    0.1742 |   0.2056 |

The full-mode combined mean is approximately 1.07% of a 16.67 ms CPU frame budget per
observation, before snapshot acquisition, DOM, drawing or the rest of World. Builders run on accepted
snapshot delivery, not every repaint. These current-only native Bun timings do not establish a
before/after speedup, browser render cost, GPU cost or production FPS.

### Xylos autonomous manifold

Measured 2026-09-28 on Intel Core Ultra 9 275HX (~3.38 GHz), Windows x64,
Bun 1.3.14, mitata 1.0.34. Reproduce: `bun bench/xylos.bench.ts`.
Seed `0x78796c6f`, fixed numeric percept, warmed brain, advancing visual clock;
construction is excluded. The full suite also registers through `bun run bench`.

| Operation                                         | Mean     | p99       | Cadence      |
| ------------------------------------------------- | -------- | --------- | ------------ |
| Sparse neural update, 48 foci / 192 plastic edges | 5.63 µs  | 6.48 µs   | Fixed 20 Hz  |
| Procedural membrane, foci and neural edge buffers | 99.86 µs | 644.40 µs | Render frame |

Combined mean CPU cost on a cognition frame is approximately 0.105 ms, or 0.63%
of a 16.67 ms frame. Four capped catch-up ticks plus the mean body update are
approximately 0.122 ms. These are CPU measurements, not GPU timings or an FPS
guarantee for the full world. The fixed body submits four draws and 3,072 membrane
triangles; all neuron/edge and body arrays are preallocated. Recording is separately
capped at 192 KiB of numeric inputs. One-cell-radius chemical writes run at most
twice per simulation second.

### RNG (`src/math/rng.ts`)

| Benchmark                                        | avg/iter | Notes                             |
| ------------------------------------------------ | -------- | --------------------------------- |
| `Math.random()` (baseline — banned in sim logic) | 737 ps   | engine intrinsic                  |
| `mulberry32(42)()`                               | 1.03 ns  | +0.3 ns buys full reproducibility |
| `hashSeed('cosmogonic-quantum-mechalogodrom')`   | 35.2 ns  | one-shot, boot only               |

Determinism costs ~40% over the native RNG in relative terms but is sub-nanosecond
in absolute terms — invisible against any frame budget.

### Scalar math (`src/math/scalar.ts`)

| Benchmark                       | avg/iter |
| ------------------------------- | -------- |
| `lerp(a, b, t)`                 | 0.97 ns  |
| `clamp(v, -10, 10)`             | 1.78 ns  |
| `dist2(ax, ay, az, bx, by, bz)` | 4.06 ns  |
| `dist2XZ(ax, az, bx, bz)`       | 2.15 ns  |

### Spatial hash (`src/math/spatial-hash.ts`, 1000 items, cell size 8)

| Benchmark                                    | avg/iter | Per-frame budget share\*     |
| -------------------------------------------- | -------- | ---------------------------- |
| `clear()` + `insert()` ×1000 (rebuild cycle) | 16.7 µs  | 0.10% (runs every 2nd frame) |
| `query(0, 0, 8)` (shared-buffer lookup)      | 347 ns   | ~0.4% at 200 queries/frame   |

\* of a 16.67 ms frame at 60 fps, at the desktop entity cap (1000).

The rebuild is O(n); queries are O(cells + k). The shared result buffer keeps
steady-state queries allocation-free (legacy allocated a fresh array per call —
hundreds per frame).

### Sorting-field algorithms (`src/sim/algorithms.ts`, one `step` over `Float32Array(650)`)

| Algorithm       | avg/iter |     | Algorithm      | avg/iter |
| --------------- | -------- | --- | -------------- | -------- |
| BUBBLE FIELD    | 4.4 ns   |     | BITONIC MESH   | 5.7 ns   |
| SELECTION SWEEP | 251 ns   |     | STOOGE DRIFT   | 5.7 ns   |
| INSERTION PUSH  | 5.9 ns   |     | ODD-EVEN PULSE | 9.0 ns   |
| MERGE IMPULSE   | 6.6 ns   |     | COUNT PHASE    | 8.6 ns   |
| PIVOT FIELD     | 5.3 ns   |     | RADIX PHASE    | 15.8 ns  |
| HEAP SIFT       | 7.8 ns   |     | RUN MERGE      | 11.2 ns  |
| SHELL GAP       | 7.1 ns   |     | HOLE SCATTER   | 9.6 ns   |
| COCKTAIL WAVE   | 8.3 ns   |     | STRAND PULL    | 10.7 ns  |
| COMB SWEEP      | 16.0 ns  |     | CYCLE PHASE    | 282 ns   |
| GNOME CRAWL     | 7.2 ns   |     | PANCAKE FLIP   | 214 ns   |

Three algorithms (SELECTION SWEEP, CYCLE PHASE, PANCAKE FLIP) scan O(n) per
step by construction; the rest are O(1)–O(small constant). Exactly one `step`
runs per frame, so even the slowest costs <0.002% of the frame budget. See
[COMPLEXITY-2026-06-26.md](./COMPLEXITY-2026-06-26.md) for the formal table.

### Wildbeyond V2 hot paths (added 2026-06-10, Bun 1.3.11 x64-win32, same CPU)

| Benchmark                               | avg/iter | Frame-budget share at cadence                   |
| --------------------------------------- | -------- | ----------------------------------------------- |
| `QuantumRegister.apply('h')` (n=5)      | 31.4 ns  | negligible (event-driven)                       |
| `QuantumRegister.apply('cx')` (n=5)     | 18.7 ns  | negligible (per sort swap)                      |
| `QuantumRegister.probabilities()` (n=5) | 12.9 ns  | negligible (every 6th frame)                    |
| `QuantumRegister.entropy()` (n=5)       | 138 ns   | negligible (every 30th frame)                   |
| `ReactionDiffusionSystem.step()` (128²) | 76.2 µs  | 0.46%/call → ~0.23% amortized (every 2nd frame) |

The RD kernel's first naive stencil measured 601 µs; a sliding 3×3 window
rewrite (3 loads per species per cell, bit-identical results) brought it to
76 µs — recorded per the calibration-archive rite. Reproduce:
`bun bench/quantum.bench.ts` · `bun bench/reaction-diffusion.bench.ts`.
Note: two Bun installs exist on PATH (bare `bun` = 1.3.11, `bun run` = 1.3.14);
receipts above cite the version that executed them.

### Quantized entity-brain storage (added 2026-07-05, Bun 1.3.14 x64-win32, same CPU)

`EntityBrainField` now supports real packed genome storage. A 50,000-entity field
contains `50,000 × 80 = 4,000,000` genes:

| Storage mode | Backing array  | Direct genome bytes | Construction avg/iter | Forward-pass note                                      |
| ------------ | -------------- | ------------------: | --------------------: | ------------------------------------------------------ |
| FP32         | `Float32Array` |          16,000,000 |               9.51 ms | 100 `think()` calls: 228.96 ms                         |
| FP16         | `Uint16Array`  |           8,000,000 |              36.25 ms | 100 `think()` calls: 377.91 ms due JS half decode cost |
| INT8         | `Uint8Array`   |           4,000,000 |              67.96 ms | reserved for low tiers; decode cost must stay measured |

Conversion benches over the same 4,000,000-gene fixture:

| Benchmark                         | avg/iter |
| --------------------------------- | -------: |
| FP32 → packed FP16                | 23.82 ms |
| packed FP16 → FP32 scratch decode |  6.11 ms |
| FP32 → INT8                       | 33.58 ms |
| INT8 → FP32 allocation decode     |  9.24 ms |
| INT8 → FP32 scratch decode        | 34.47 ms |

Interpretation: quantization is now **storage-real** and byte-measurable, but CPU
decode is not free in JavaScript. Keep it tier-gated and benchmarked; do not claim
an unconditional frame-time win from packed storage alone. Reproduce with
`bun bench/quantization.bench.ts`.

### Perceptual priority cascade (added 2026-07-05, Bun 1.3.14 x64-win32, same CPU)

The cascade now carries original entity indices through the distance sort instead
of recovering them with post-sort `indexOf`, and `world.ts` feeds those indices to
`EntityBrainField.thinkIndices` so prioritized evaluation keeps each entity paired
with its own genome slot.

Focused benchmark, with seeded fixtures and forced resort work each iteration:

| Benchmark                              |     avg/iter |
| -------------------------------------- | -----------: |
| update priorities, 1,000 entities      |   116-117 µs |
| update priorities, 5,000 entities      |   731-791 µs |
| update priorities, 10,000 entities     | 1.67-1.78 ms |
| get entities to evaluate, frame 0      |     65.56 µs |
| get entities to evaluate, frame 5      |     33.86 µs |
| get entities to evaluate, frame 30     |     58.06 µs |
| apply hive mind, 10,000-entity fixture |    542.16 µs |

Interpretation: the priority cascade is now **slot-correct** and measured under a
real resort workload. These are CPU receipts only; browser visual smoke is still
required before raising/lowering tier capacities or claiming perceptual equivalence.
Reproduce with `bun bench/perceptual-priority.bench.ts`.

## Ultra-tier 10k optimization (added 2026-06-10, Bun 1.3.11 x64-win32, same CPU)

The 10× scale-up to the ultra tier (10,000-entity cap, CONTRACTS V3.1) exposed a
per-frame **simulation** cost wall the 1,000-entity legacy never hit: at 10k the app
ran ≈ 22 fps in-browser against the V3.6/V4.5 ≥ 55 fps desktop acceptance gate.

### Forensic method (Master File III)

A throwaway headless harness (`scripts/perf-probe.ts`, deleted after measuring)
constructed the SIM-ONLY systems DOM-free at 10k entities, drove the exact `world.ts`
`step()` ordering + cadences, and timed each stage with `performance.now()` averaged over
400 frames. GPU render is **excluded** — `engine.render()` is a no-op stub — so these
numbers isolate the CPU/sim portion (= `world.step` minus `engine.render`). Reproduce the
method with the regression guard `tests/perf-budget.test.ts`.

### Per-stage breakdown at the 10,000-entity ceiling (ms/frame, sim-CPU only)

| Stage             | Baseline  | Optimized | Note                                       |
| ----------------- | --------- | --------- | ------------------------------------------ |
| `entities.update` | 15.65     | 11.63     | O(n·k) behavior loop — the dominant cost   |
| `instanced.sync`  | 4.64      | 4.67      | 10k matrices/frame (left as-is, see below) |
| `connectome`      | 1.98      | 0.60      | cadence /3 → /6 at 10k                     |
| grid rebuild      | 0.43      | 0.56      | cell 16 → 10 (more cells, fewer per cell)  |
| everything else   | ~1.0      | ~1.0      | sort/quantum/rd/qc/titans/graphMind/·      |
| **TOTAL sim-CPU** | **23.67** | **18.46** | **42 → 54 fps render-free**                |

At the **adaptive 6,500 steady-state target** (the ultra default an idle world settles at)
the same harness measures **9.52 ms/frame → 105 fps render-free** (`entities.update` 5.23,
`instanced.sync` 2.72). Pass the count to the harness to reproduce either regime.

### Root cause (measured, not assumed)

`entities.update` issued **1,368 grid queries/frame visiting ≈ 292,000 neighbors** (≈ 213 per
query — the 3×3 cell block is a coarse superset of the interaction disk). Attributed by query
radius: **flock (r=8) 87.6k**, **nash+typemorph (r=10) 87.7k**, **setunion (r=15) 80.0k**,
**graphseek (r=16) 37.4k**. The five theory behaviors were already staggered every 2nd frame;
`flock` ran **every** frame unthrottled.

### Tuned constants + rejected values (calibration archive)

All four levers are gated to apply **only above 5,000 entities** (ultra) so the phone/laptop/
desktop tiers stay byte-identical — `nash`/`market` draw rng conditional on neighbor payoffs,
so the spatial-hash cell size and behavior cadence are part of the seeded stream at ≤ 5,000.

| Lever                          | Chosen   | Rejected (and why)                                                                                                                                                                                                |
| ------------------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Theory-behavior stride (ultra) | **3**    | 2 = baseline (no gain); 4+ thins the social behaviors visibly without a proportional win past 3                                                                                                                   |
| Flock cadence (ultra)          | **1/2**  | every-frame = baseline; flock draws no rng so the stagger is stream-neutral                                                                                                                                       |
| `ULTRA_GRID_CELL`              | **10**   | 16 = 13.5→ no (214 nb/q); 8 = 15.8 ms, 6 = 16.3, 4 = 16.0 — all WORSE: shrinking the cell multiplies the (2·⌈r/cs⌉+1)² visited cells faster than it thins each cell. 10 = measured minimum at 13.5 ms (136 nb/q). |
| Connectome cadence (>5k)       | **/6**   | extends the legacy 1/2/3 ladder; +/4 rung added at >2k. Connectome draws no rng → cadence is determinism-neutral.                                                                                                 |
| Adaptive ultra target          | **6500** | 10000 settles ≈ 18.5 ms (54 fps render-free, no GPU headroom); 7000 ≈ 11.3 ms; 6500 ≈ 9.5 ms leaves clear room toward 55 fps WITH render. 10000 stays the reachable ceiling via bursts.                           |

`instanced.sync` (≈ 4.7 ms, two O(n) passes writing 10k matrices) was profiled and left
intact: `setMatrixAt`/`setColorAt`/Map lookups are each < 0.5 ms across 10k — the cost is
irreducible per-entity matrix composition + megamorphic property access over 10k entities, and
a single-pass refactor would risk the pool-sizing invariant for ≈ 1 ms. The adaptive 6,500
target cuts it to 2.7 ms for the idle world instead.

### GPU caveat (what the harness cannot measure)

The harness measures **sim-CPU only**; it excludes WebGL draw cost (instanced pool draws, fog,
shadows, RD texture upload, quantum points). The in-browser 22 fps baseline (≈ 45 ms total)
against the 23.67 ms sim-CPU baseline implies GPU render adds ≈ 21 ms at 10k — already above the
18 ms a 55 fps total frame allows. **55 fps at a true, idle-settled 10k is therefore not
reachable on CPU optimization alone on this class of machine**, which is exactly why the ultra
tier's idle target is the adaptive 6,500 (sim-CPU 9.5 ms + a proportionally smaller GPU draw),
with 10,000 left as the hard ceiling reachable on demand via bursts/apocalypse.

## Population scale to 50,000 (V38)

> **Current-state correction (2026-07-10):** the √N arena expansion described in the historical V38
> receipts below was removed by V123 to enforce the owner-critical hard ±540 platform boundary.
> Consequently the old –density-flat— explanation and 25k/50k scaled rows are not current runtime
> claims. Fresh component medians at 50k measured entity update+grid 39.93 ms, visible connectome
> 76.32 ms, entity-brain 14.04 ms, instanced CPU sync 12.50 ms, and PageRank 34.62 ms before most world,
> DOM, render, or GPU work. `resolveTier` now auto-stops at desktop (10k); `?tier=ultra` and
> `?tier=mega` preserve the 25k/50k stress capabilities explicitly. The 2026-07-10 hardening pass also
> changed mega Connectome startup from an eager ~182 MiB ceiling allocation to geometric live-size
> capacity (8,192 link slots + 2,048 ID slots, under 3 MiB at the 500-entity boot population), removed
> 16 bytes/entity/frame of ineffective instanced-motion uploads, and made hazard mass-death removal
> stable O(n+d) with amortized O(1) respawn drains.

The directive asks for **up to 50,000 entities**. Profiled with `bun bench/scale.ts` — a headless
harness (the determinism-test fixture) that drives the real `world.ts` per-frame entity pipeline
(`entities.update` + the spatial-hash rebuild) at a ladder of sizes and times ms/frame. Seed
`0xc0541c`, 120 measured frames after a 40-frame warm-up.

**Finding (the density trap):** at a FIXED arena the cost is super-linear — neighbours-per-query
`k ∝ density ∝ N`, so the `O(n·k)` loop is effectively `O(n²)`. Raw: 10k = 6.0 ms, 25k = 36 ms, 50k =
**167 ms** (6 fps).

**Historical V38 fix (no longer present):** the spawn radius + containment radius scaled by **√(maxEntities / 10000)**.
The arena is a wide thin DISK, so areal density `∝ N / radius²`; scaling the radius by √N holds density
(and thus `k`, and the query cost) roughly constant. Clamped to ≥ 1, so it is **exactly 1.0 at ≤ 10k** —
every existing tier and the determinism golden stay byte-identical; only the opt-in `mega` tier spreads.

| N (entities) | ms/frame raw | ms/frame √N-scaled | budget                       |
| ------------ | ------------ | ------------------ | ---------------------------- |
| 2,000        | 0.9          | 1.0                | ✅ 60 fps                    |
| 5,000        | 2.2          | 2.1                | ✅ 60 fps                    |
| 10,000       | 6.0          | 6.7                | ✅ 60 fps (ceiling)          |
| 25,000       | 36.2         | **25.0**           | 🟨 30 fps                    |
| 50,000       | 167.5        | **60.1**           | 🟥 sim ~16 fps (2.8× faster) |

The residual super-linearity past 25k is the flock/swarm behaviours actively **re-concentrating**
entities the spawn spread out — a deeper neighbour-list LOD is the next lever. The opt-in `mega` tier
(`?tier=mega`, `core/quality.ts`) raises the ceiling to 50,000, boots at 90% of it, and was verified
live: **44,977 entities instantiated, rendered, and stepped with zero console errors** (the throttled
preview tab's full-frame cost is render-bound; a discrete GPU absorbs the 50k instanced draw).

### Regression guards added 2026-06-15 (Bun 1.3.11 x64-win32, same CPU)

Two more sim stages now carry dedicated median-of-many-frames guards alongside the
`entities.update` budget, closing the "unmeasured" findings for each:

- **`instanced.sync`** — `tests/perf-budget.test.ts` now drives the real
  `InstancedEntityRenderer.sync(entities.list, ·)` at 8,000 entities (≈ 3.8 ms here, consistent
  with the 4.7 ms/10k per-stage breakdown above) under a generous 80 ms ceiling. The headless CPU
  guard cannot see GPU upload size, but it catches the structural regressions that matter
  CPU-side — pool-rebuild thrash (recreating InstancedMeshes every frame) or an O(n²) census.
- **`ChaosField.update` (engaged) at the mega tier** — the Lorenz storm couples to every organism
  each frame; over 50,000 entities it measures **≈ 0.25 ms/frame median** (max 0.50), i.e.
  **negligible** beside the ≈ 60 ms entity pipeline that dominates the mega tier. Guarded in
  `tests/chaos-field.test.ts` under a 15 ms ceiling (~60× slack). Engaging chaos mode at mega scale
  is effectively free relative to the population loop.

### Singularity force pass — O(k) reach query (V7.5, added 2026-06-27, Bun 1.3.x, same CPU)

A summoned singularity (`src/sim/singularities.ts`) applies an r⁻² gravity + horizon consume/eject +
time-dilation/redshift field to the population. The original pass swept the **whole** `entities.list`
every frame (`O(n)`), and above 5,000 entities fell back to a half-rate stride + 2× accel — a physics
**approximation** that degraded the r⁻² + dilation accuracy and still collapsed the frame as `n` grew
(holes visibly "died" ≈ 25k). **Fix:** the force passes now query the shared per-frame spatial hash at
`REACH` (black/grey/white holes) / `CONV_R` (strange star) — the grid cells overlapping the reach
square are a superset of the 3D sphere, filtered exactly — so they touch only the `k` bodies in range.
Because the V38 areal-density scaling holds density constant, **`k` saturates** as `n` climbs: the
cost is decoupled from the population and the EXACT, un-strided physics runs at every tier (the
half-rate stride is **gone**). The passes draw no rng, so the seeded stream is byte-identical.

Profiled with `bun bench/scale.ts` (seed `0x5106e7`, white hole — non-consuming so `n` is held — 120
measured frames after a 40-frame warm-up; median ms/frame for `singularities.update`):

| N (entities) | k (within REACH) | sing ms/frame | note                                   |
| ------------ | ---------------- | ------------- | -------------------------------------- |
| 2,000        | 2,000            | 0.119         | small arena (density=1) ⇒ all in reach |
| 5,000        | 5,000            | 0.239         | "                                      |
| 10,000       | 10,000           | 0.731         | "                                      |
| 25,000       | 19,996           | 5.98          | arena spreads (√N) ⇒ `k` decouples     |
| 50,000       | 20,008           | **6.03**      | **N doubles, k + cost FLAT ⇒ O(k)**    |

The receipt: from 25k→50k the population **doubles** while `k` (and the singularity cost) stays flat
at ≈ 6 ms — the hole's marginal cost no longer scales with `n`, where the old `O(n)` sweep would have
≈ doubled. Below 10k the small fixed arena puts every body in reach (`k=n`) so the cost tracks `n`, but
those tiers are sub-millisecond and never the bottleneck. Correctness is guarded by
`tests/singularities.test.ts` "O(k) reach query visits EVERY in-REACH entity exactly once …": at
N=25k it asserts the query buffer has no duplicates, every in-REACH body is covered, only in-REACH
bodies are forced, and two clean probes receive the exact `|Δv| = G·dt/r²` (a double-visit would
double it). `k` is conservative here — the bench's legacy square spawn is denser at the core than the
live phylum-disk spread, which puts a smaller fraction inside REACH.

**Historical scope of the flatness (not current after V123):** `k` was held population-flat only **above the 10k
knee**, where `EntityManager.densityScale = √(maxEntities/10000) > 1` spreads the arena to pin areal
density. Below 10k `densityScale` clamps to 1, so the fixed arena's density (and `k`) rise with `n` —
which is why the 2k–10k rows above show `k = n`. That regime is sub-millisecond and never the
bottleneck, and the O(k) query is still a strict net win there (`k ≤ n`, always ≤ the removed O(n)
sweep). The exact, un-strided physics runs at **every** tier.

**Consuming-hole worst case (V7.5):** a black/grey hole's per-frame disposal is bounded by
**MAX_CONSUME = 25**, not `n`. The deferred consume originally did a per-victim `list.indexOf`
(`O(n·consumeCap)` — up to ~1.25M ops/frame at 50k _while actively eating_); it is now a **single
reverse `list` scan** with a `Set` membership test (`O(n)` once + the `disposeAt` left-shifts that were
always there), which also serves as the stale-grid / same-frame-cross-system liveness guard. This is a
transient spike on the consuming path only — the force pass itself is `O(k)` every frame.

**Entropy stays global by design (V7.5):** `applyEntropy` is **deliberately NOT** converted to the
O(k) reach query (≈ 5 ms/frame at 50k, a global strided `i += 2` pass). Two reasons, confirmed by an
adversarial audit: (1) heat death is a global thermodynamic end-state, not a finite-speed front — the
expanding shell is a stylized rig, and the genuinely global reach of the effect is the world-heat
coupling (`s.chaos`); (2) the stride + per-visit `rng()` draws are part of the seeded stream, so
bounding the thermalization spatially would perturb determinism for every entropy-active replay.
Global+strided is the determinism-preserving correct state; the ~5 ms is a bounded, transient-effect
tradeoff, not a scaling defect.

## Apex mind (Super Creature) — per-beat cognitive budget (measured 2026-07-02)

Bun 1.3.x x64-win32, Intel Core Ultra 9 275HX. The apex mind is a 20-plus-faculty stack (the SC 1.1
cognition layer + the Eshkol/Moonlab/QGTL quantum substrate). It is the largest single per-frame CPU cost
and it is **millisecond-scale** — the old "≈ 298 µs / ~1.8% of a frame / effectively free" figures were
FALSE and are retired; do not repeat them. `bench/super-mind.bench.ts` measures two cadences:

- **`SuperMind.think()` — one full cognitive beat, PER SIMULATION FRAME: ≈ 1.99 ms/iter** (median 2.07 ms;
  1.41 ms · 5.62 ms range). That single call runs the entire 5-stage / 5-depth / 25-variant Tree of
  Thought, the 30 organ-nets, the 6-qubit `evolve()` + per-beat quantum-natural-gradient + Grover, the
  live 16-qubit Clifford reflex, spin-glass settle, active inference, theory-of-mind, neuromodulation,
  successor-representation look-ahead, empowerment, and holographic recall — for the LONE apex. At ≈ 2 ms
  it is **~12% of a 60 fps (16.67 ms) frame**: real, non-trivial, and the reason the world runs one primary
  apex per frame plus staggered echoes rather than all 5 minds every frame.
- **`SuperMind.snapshot()` — UI-cadence telemetry: ≈ 1.35 ms/iter** (0.95 ms · 4.02 ms). The heavy readouts
  — the full Quantum Geometric Tensor (re-applies the circuit ~5×), the quantum "magic" (4⁶ = 4096 Pauli
  expectations), integrated information + coherence — run ONLY when the BRAIN observatory is open, NEVER per
  simulation beat, so the ~1.35 ms is paid at the observatory cadence (a few times a second), not at 60 fps.

**Finding:** the per-beat apex cost is real (~12% of a frame for the lone apex), the expensive quantum
geometry/magic is correctly gated to UI cadence, and the GOAL5 5-mind budget below is why the pantheon
runs on a staggered cadence. `think()` improved from ~3.34 ms (2026-06-26) to ~1.99 ms after the
memory-orchestra / QRC-readout / curvature-QNG wiring passes.

## GOAL5: 5 Super Minds (Archons / Godforms) frame budget (Dr Manhattan measurement)

Intel Core Ultra 9 275HX. The GOAL5 contract targets combined new per-frame work for 5 minds at `<2%` of a
60 fps frame; determinism (distinct child seeds `master ^ (i * 0x9e3779b1)`, like `world.ts`) produces
identical minds; provenance via Eshkol/Moonlab/QGT ports measured for fidelity.

Current measured `bun run bench` (2026-07-02, Bun 1.3.x) — the older sub-millisecond figures are
superseded:

- Single `SuperMind.think()`: **~1.99 ms** (full bench suite).
- `SuperMind.snapshot()` (UI cadence): **~1.35 ms** — gated, not per-sim-frame.
- `5× think()` batch (all-full, historical): **~9.77 ms**.
- **Frame-budget status (2026-07-08 GOAL5 cut):** world `driveSuper` now runs **1 full + 4 echo** minds
  per frame via `apexThinkMode` (`src/sim/apex-cadence.ts`). Echo mode keeps the same pipeline with
  **1×1 Tree-of-Thought** (vs 5×5) and **1 predictor step** — same determinism contract, far less
  imagination cost. Amortized full thinks = 1/frame (~1.99 ms ≈ 12% of 16.67 ms) instead of 5/frame
  (~58%). The strict GOAL5 `<2%` target is **still not met**, but the multi-apex tax is cut by design
  rather than left as five full minds. Re-bench after further cuts before claiming `<2%`.

Bodies: per-frame O(1) updates (prebuilt geo, uniform drives) add negligible (<0.1% measured indirect).

**Determinism receipt:** same master seed -> bit-identical outputs for corresponding minds (verified via
super-mind, Eshkol, QRNG, and Clifford same-seed tests). Frame provenance remains seeded: every mind draws
from its own child stream; no shared random source.

**Reproduce:** `bun run bench` for the full suite and `bun bench/super-mind.bench.ts` for the focused
SuperMind/GOAL5 run.

## Eshkol AD (Wengert tape) — automatic differentiation (2026-06-20)

Bun 1.3.11 x64-win32, Intel Core Ultra 9 275HX (~3.45 GHz). Port of tsotchke/Eshkol `lib/backend/vm_autodiff.c` — reverse-mode automatic differentiation with nested gradients.

| Benchmark                                     | avg/iter | Notes                               |
| --------------------------------------------- | -------- | ----------------------------------- |
| `adTapeNew(100)`                              | 1.79 µs  | tape allocation (100-node capacity) |
| `adConst + adVar creation`                    | 220 ns   | two node pushes                     |
| `adAdd` (tape node creation)                  | 254 ns   | binary addition node                |
| `adMul` (tape node creation)                  | 235 ns   | binary multiplication node          |
| `adSin` (tape node creation)                  | 227 ns   | unary sine node                     |
| `adBackward` (gradient propagation, 10 nodes) | 308 ns   | reverse-mode gradient accumulation  |
| Complex expression `sin(x*y) + x` (gradient)  | 604 ns   | 5-node tape + backward pass         |

**Finding:** Eshkol AD operations are sub-microsecond per node; even complex expressions with gradient backpropagation stay under 1 µs. The Wengert tape is allocation-friendly (pre-allocated node pool) and deterministic — no stochastic elements. At the GOAL5 cadence (5 minds every 4 frames), the per-mind AD cost is negligible against the measured `5× think()` batch (~9.77 ms); the retired `<2% / 1.875%` frame-budget shorthand does not apply to AD alone.

Reproduce: `bun bench/eshkol-ad.bench.ts`.

## Crystal/Big Tree ecosystem (2026-07-14)

Bun 1.3.14 x64-win32, Intel Core Ultra 9 275HX (~3.45 GHz). One full production-census
`CrystalEcosystem.update()`: ~30k instanced canopy sync, the 20k-item edible-resource clock,
250 neural residents (6-6-4 TinyMLP inference + state machines + food transactions), 99 ambient
fauna, and resident social pairing with peer teaching.

| Benchmark                                             | median  | Notes                           |
| ----------------------------------------------------- | ------- | ------------------------------- |
| `CrystalEcosystem.update` (full census, steady state) | 0.77 ms | p90 1.29 ms over 60 warm frames |

**Finding:** the complete Big Tree ecology costs under 5% of a 16.67 ms frame at the production
census, dominated by the instanced canopy sync rather than the neural or food logic. The matching
regression guard (`tests/crystal-ecosystem-perf.test.ts`) holds a generous 20 ms median ceiling
(~26x slack) so a structural regression fails loudly without CI flake.

Reproduce: `bun bench/crystal-ecosystem.bench.ts`.

## Big Tree ecology fixed budgets (measured 2026-07-14)

`bench/big-tree-ecology.bench.ts` isolates the bounded food, visit, persistence, and fauna-social
paths introduced by the Dome ecology implementation. The fixture uses the production 20,000-slot
fruit/leaf pool, 72 simultaneous reservation renewals, 72 active visits, and 59 unmatched fauna
social candidates. This run used Bun 1.3.14 x64-win32 on the Intel Core Ultra 9 275HX while mitata
reported an approximately 2.29 GHz clock:

| Benchmark                                   |  avg/iter |       p75 |       p99 |
| ------------------------------------------- | --------: | --------: | --------: |
| 20,000 resources, no respawn deadline due   |  41.95 ns |  100.0 ns |  100.0 ns |
| renew 72 live food reservations             |   2.19 µs |   2.30 µs |   5.50 µs |
| snapshot a clean 20,000-slot food pool      |  54.97 µs |  53.30 µs | 148.70 µs |
| stringify the 43-byte clean sparse snapshot |  86.78 ns |  86.52 ns | 165.65 ns |
| step 72 active visit records                | 288.48 ns | 289.14 ns | 648.93 ns |
| match 59 unmatched fauna social candidates  |  50.10 µs |  50.10 µs | 105.10 µs |

The final integrated-tree repeat at mitata's approximately 3.53 GHz observation measured the same
bounded fixture as follows (the difference between runs is why these remain machine/load-sensitive
receipts rather than universal budgets):

| Benchmark                                   |  avg/iter |       p75 |       p99 |
| ------------------------------------------- | --------: | --------: | --------: |
| 20,000 resources, no respawn deadline due   |   1.87 ns |   1.88 ns |   6.20 ns |
| renew 72 live food reservations             |   1.54 µs |   1.69 µs |   1.80 µs |
| snapshot a clean 20,000-slot food pool      |  64.14 µs |  67.90 µs | 190.80 µs |
| stringify the 43-byte clean sparse snapshot |  81.49 ns |  86.99 ns | 140.48 ns |
| step 72 active visit records                | 230.30 ns | 240.45 ns | 282.03 ns |
| match 59 unmatched fauna social candidates  |  43.95 µs |  45.60 µs |  86.10 µs |

The no-deadline food update is an O(1) deadline-heap early exit; it does not scan all 20,000
resources. A clean persistence checkpoint deliberately performs one O(capacity) pass to prove that
no transient slot state needs recording, then emits `{version, capacity, entries: []}` (43 bytes).
Fauna polling reads each active adapter record once (O(A)); deterministic nearest-partner matching
then performs bounded O(A²) numeric distance comparisons with the authored active cap `A <= 72`.
None of these CPU microbenchmarks includes WebGL, navigation rendering, or GPU work, and the values
are machine/load sensitive. Reproduce the exact fixture with
`bun bench/big-tree-ecology.bench.ts`.

## Interpretation

The entire deterministic core (grid rebuild + a frame's worth of neighbor
queries + one sort step) sums to roughly 0.1 ms per frame at the desktop
entity cap — under 1% of the 60 fps budget. Frame cost is dominated by the
WebGL draw and three.js scene graph, not by the simulation logic measured here.
At the ultra tier the simulation cost becomes material (≈ 9.5 ms/frame at the
6,500 steady-state target, ≈ 18.5 ms at the 10k ceiling) — see the
"Ultra-tier 10k optimization" section above for the per-stage forensics.
