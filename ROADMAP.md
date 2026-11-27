# Roadmap

This document summarizes the active technical roadmap for **Cosmogonic Quantum Mechalogodrom (CQM)** and links to the detailed historical milestone ledger in [ROADMAP-2026-06-26.md](./ROADMAP-2026-06-26.md) and the CQM-25 capability framework in [docs/alife/cqm-capability-profile.md](./docs/alife/cqm-capability-profile.md).

## Completed Milestones (Through v0.23.0)

- **Deterministic Simulation & Multi-Scale Dome (`V1`–`V100`):** Seeded reproducible mode (`?deterministic=1` / `?seed=`) and Wild Quantum-Chaos multi-core mode across up to 50,000 simulated organisms, 60,000 flora instances, 20 Titans, 100 Shoggoths, 100 Puppeteers, 100 GlyphBrains, and 5 individuated Archon SuperMinds (+ 20 light-echoes).
- **CQM-25 Capability Law ([ADR 0018](./docs/adr/0018-cqm-25-capability-law-2026-10-22.md)):** 25-axis capability framework separating evidence states (`implemented`, `bounded-test`, `mixed`, `unassessed`) from uncalibrated canonical scores and retaining negative results ([V4 Organism Intelligence](./docs/reports/ORGANISM-INTELLIGENCE-V4-RESULTS-2026-07-11.md), [Phase-B Mechanism Development](./docs/reports/PHASE-B-MECHANISM-DEVELOPMENT-V3-2026-07-11.md)).
- **Zig 0.17.0 WebAssembly & Catalytic Computing Acceleration:** 24 compiled `wasm32-freestanding` (`simd128` + `bulk_memory`) kernels in [zig/src/root.zig](./zig/src/root.zig) and passive catalytic register programs in [src/math/catalytic-register.ts](./src/math/catalytic-register.ts).
- **2026-11-26 Statement Audit & Build Standard v1.2.0 Hardening:** Explicit [CLAIMS.md](./CLAIMS.md), [LIMITATIONS.md](./LIMITATIONS.md), [ERRATA.md](./ERRATA.md), and [REPLICATION.md](./REPLICATION.md).

## Active & Planned Milestones

1. **CQM-25 Empirical Calibration:** Execute pre-registered, blinded multi-seed calibration protocols across all 25 capability axes before populating any canonical `assessment.score` field in [docs/alife/cqm-capability-profile.json](./docs/alife/cqm-capability-profile.json).
2. **Closed-Loop Behavioral Separation:** Develop and test low-parameter organism controllers that separate statistically from uniform-random and ablated controls on held-out seed families.
3. **Extended WebAssembly & Native C++ Offload:** Expand zero-allocation SIMD128 and catalytic workspace borrowing across remaining high-entity-count subsystems.
