# Benchmarks

This file is the Build Standard v1.2.0 entry point (`B26`) for performance benchmarks in
**Cosmogonic Quantum Mechalogodrom (CQM)**. The full historical and current benchmark ledger lives
in [docs/BENCHMARKS-2026-06-26.md](./BENCHMARKS-2026-06-26.md).

## Reproduction Commands

```bash
# Run the full micro-benchmark suite (mitata)
bun run bench

# Run a single suite (example: flat SpatialHash)
bun bench/spatial-hash.bench.ts

# Run the ADR 0019 multi-core social-field benchmark (1 core vs copied pool vs SharedArrayBuffer pool)
bun run bench:social-field

# Enforce regression performance budgets (report-only CI + local verification)
bun test tests/perf-budget.test.ts
```

## Summary of 2026-11-26 Zero-Degradation Acceleration Receipts

Measured on Windows x64, Intel Core Ultra 9 275HX, Bun `1.3.14`, Zig `0.17.0`
(`wasm32-freestanding`, `-fstrip -O ReleaseFast -mcpu=mvp+simd128+bulk_memory+nontrapping_fptoint+sign_ext`,
`67,623 B`, 26 exported kernels, SHA-256 `42dcaa17799325217036b629692a51a09cf1827e9270c52e29fa0a0c1c37725c`),
deterministic seed `1337`, with **0-ULP bit-identical** seeded trajectories and zero visual,
topological, or neural model degradation:

| Subsystem / Workload                                    | Before (mean / p50 / p95)                              | After (mean / p50 / p95)                             | Measured Impact                           |
| :------------------------------------------------------ | :----------------------------------------------------- | :--------------------------------------------------- | :---------------------------------------- |
| `SpatialHash` rebuild (`2,000` entities)                | `1.840 / 1.710 / 3.920 ms`                             | `0.322 / 0.283 / 0.685 ms` (`0.00 MB` heap)          | **5.71x mean · 6.04x p50**                |
| `SpatialHash` rebuild (`10,000` entities)               | `8.906 / 8.412 / 26.486 ms` (`+16.77 MB` heap / 30f)   | `2.370 / 2.403 / 3.592 ms` (`0.00 MB` heap)          | **3.76x mean · 7.37x p95 · 0 B alloc**    |
| `Connectome.update` (`2,000` entities, `3,154` links)   | `10.333 / 9.880 / 20.982 ms`                           | `1.726 / 1.603 / 2.627 ms`                           | **5.99x mean · 7.99x p95** (Zig WASM SoA) |
| `Connectome.update` (`10,000` entities, `54,655` links) | `52.622 / 51.140 / 95.097 ms`                          | `13.018 / 12.770 / 17.229 ms`                        | **4.04x mean · 5.52x p95** (Zig WASM SoA) |
| `InstancedEntityRenderer.sync` (`10,000` entities)      | `11.001 / 10.890 / 13.264 ms`                          | `4.943 / 4.703 / 6.239 ms`                           | **2.23x mean · 2.32x p50**                |
| `scanSocialRange` (`10,000` entities, 1 core)           | `14.930 / 14.780 / 17.210 ms`                          | `8.708 / 8.556 / 11.880 ms`                          | **1.71x per worker/main core** (Zig WASM) |
| `EntityManager.update` (`10,000` entities, 1 core)      | `99.094 / 88.817 / 141.518 ms` (`+52.0 MB` heap / 15f) | `61.138 / 59.673 / 74.876 ms` (`0.00 MB` heap / 25f) | **1.62x mean · 1.89x p95 · 0.00 MB heap** |

## Scope & Honest Boundaries

- **CPU-only headless vs. browser rendering:** The table above measures CPU simulation and buffer
  synchronization time without WebGL/WebGPU fragment shading or display compositing. Browser hybrid
  render receipts live in `bench/browser-hybrid/receipts/` and
  [docs/BENCHMARKS-2026-06-26.md](./BENCHMARKS-2026-06-26.md).
- **Machine-local receipts:** Wall-clock latencies are host-specific measurements, not universal
  hardware guarantees across CPUs or browsers.
- **Catalytic workspace vs. wall-clock FPS:** Catalytic register routines in
  [src/math/catalytic-register.ts](../src/math/catalytic-register.ts) conserve _clean scratch
  workspace_ via reversible dirty-register shears; wall-clock speedups come from zero-allocation
  SoA layouts, the flat `128x128` `SpatialHash`, multi-core ADR 0019 `SharedArrayBuffer` workers,
  and Zig 0.17.0 WebAssembly SIMD128 kernels.
- **Classical simulation scope:** Quantum-inspired kernels execute classically on CPU/WASM and do
  not establish physical-QPU performance, hardware entropy, or cryptographic security (see
  [CLAIMS.md](../CLAIMS.md) and [LIMITATIONS.md](../LIMITATIONS.md)).
