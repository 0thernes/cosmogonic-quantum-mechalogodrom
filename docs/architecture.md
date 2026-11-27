# Architecture Overview

This document provides the canonical entry-point overview of the **Cosmogonic Quantum Mechalogodrom (CQM)** architecture and links to the comprehensive technical specification in [docs/ARCHITECTURE-2026-06-26.md](./ARCHITECTURE-2026-06-26.md), the binding module contracts in [docs/MODULE-CONTRACTS-2026-06-26.md](./MODULE-CONTRACTS-2026-06-26.md), and the entity-relationship schema in [docs/ENTITY-SCHEMA-AND-MAPPINGS-2026-06-26.md](./ENTITY-SCHEMA-AND-MAPPINGS-2026-06-26.md).

## High-Level Module Graph

```mermaid
flowchart TD
  Main["src/main.ts (Browser Entry)"] --> World["src/world.ts (Composition Root)"]
  Server["server.ts (Bun HTTP + COOP/COEP + Read-Only Copilot)"] -.-> World
  World --> Core["src/core/ (Quality Ladder, Three.js Engine, Cadence, WorkerPool)"]
  World --> Sim["src/sim/ (Organisms, Titans, Shoggoths, Flora, SuperMind, GlyphBrain, Petri/Soup)"]
  World --> UI["src/ui/ (HUD, Panels, Observatory, Input, Corpus Inspector)"]
  World --> Audio["src/audio/ (Procedural Web Audio Synthesizer & Spectral Tap)"]
  World --> Memory["src/memory/ (Versioned Preferences & Sparse Food Checkpoint)"]
  World --> Logging["src/logging/ (Ring Buffer & Audit Trail)"]
  Sim --> Math["src/math/ (RNG, Scalar, SpatialHash, Catalytic Register, Quantum Geometry, Zig Bridge)"]
  Math --> ZigWasm["zig/src/root.zig -> cqm_kernels.wasm (24 SIMD128 + Bulk-Memory WASM Kernels)"]
  Native["native/ (C++20 / OpenGL SDF Raymarcher + Apex Golden Oracle)"] -.-> Sim
```

## Subsystem Boundaries & Invariants

1. **Composition Root ([src/world.ts](../src/world.ts)):** Owns the frame pipeline, deterministic tick ordering, and inter-system read/write couplings.
2. **Pure Mathematical & Catalytic Leaf Layer (`src/math/**` & [zig/src/root.zig](../zig/src/root.zig)):** Pure, unit-tested mathematical primitives with zero DOM or Three.js dependencies, including:
   - Seeded deterministic PRNG (`mulberry32`, `SplitMix64`, `xoshiro128**`) and optional browser-only Wild Quantum-Chaos hardware jitter ([src/math/rng.ts](../src/math/rng.ts), [src/math/wild-entropy.ts](../src/math/wild-entropy.ts)).
   - Catalytic Computing passive register programs (`T1`–`T4`, `prog4_x5`..`prog9_x15`) and reversible in-place XOR workspace borrowing ([src/math/catalytic-register.ts](../src/math/catalytic-register.ts)).
   - 24 Zig 0.17.0 WebAssembly kernels ([src/math/zig-bridge.ts](../src/math/zig-bridge.ts)) compiled to `zig/zig-out/cqm_kernels.wasm`.
3. **Simulation Substrates (`src/sim/**`):** All entities, ecological resources, neural controllers (`EntityBrainField`, `GlyphBrainBatch`, `MechalogodromBrain`, `SuperMind`), and Tsotchke mathematical ports.
4. **Fenced Server & Optional Read-Only Copilot ([server.ts](../server.ts), `src/server/**`):** Serves static and dev routes with strict security headers and isolates the optional read-only Copilot chat behind [src/server/ai-sandbox.ts](../src/server/ai-sandbox.ts) so it can never mutate simulation state or repository files.
