# Runnable Examples

This directory documents runnable command-line and browser examples for **Cosmogonic Quantum Mechalogodrom (CQM)**. See [REPLICATION.md](../REPLICATION.md) for the full verification matrix.

## 1. Interactive 3D Dome & Laboratories (Local Dev Server)

```sh
bun install --frozen-lockfile
bun dev
```

- **Main 3D Dome (Wild Quantum-Chaos Mode):** `http://localhost:3000/`
- **Deterministic Seeded Replay (Seed 42, Laptop Tier):** `http://localhost:3000/?deterministic=1&seed=42&tier=laptop`
- **Live Architecture & Mermaid Diagrams:** `http://localhost:3000/docs`
- **Technical Specification:** `http://localhost:3000/spec`
- **Consciousness Indicator Proxy Lab:** `http://localhost:3000/lab/consciousness`
- **Sentience Indicator Proxy Lab:** `http://localhost:3000/lab/sentience`

## 2. Catalytic Computing & Zig 0.17.0 WebAssembly Kernels

Run the Catalytic Computing (`T1`–`T4`, `prog4_x5`..`prog9_x15`, `CatalyticXorArena`) and Zig 0.17.0 WebAssembly kernel verification suites directly:

```sh
zig test zig/src/root.zig
bun test tests/catalytic-register.test.ts tests/zig-bridge.test.ts
```

## 3. Micro-Benchmarks (`mitata`)

Measure hot-path throughput across PRNG, spatial hashing, sorting fields, quantum circuits, reaction-diffusion, and neural controllers:

```sh
bun run bench
```
