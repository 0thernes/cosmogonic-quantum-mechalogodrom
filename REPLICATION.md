# Replication Guide

This document provides step-by-step instructions to reproduce every build, test, verification gate, and empirical receipt in **Cosmogonic Quantum Mechalogodrom (CQM)** from a clean checkout. See [CLAIMS.md](./CLAIMS.md), [LIMITATIONS.md](./LIMITATIONS.md), and [ERRATA.md](./ERRATA.md) for the exact scope of all claims.

## 1. Environment & Toolchain

- **Runtime & Package Manager:** Bun `1.3.14` (`packageManager` in [package.json](./package.json))
- **TypeScript:** `7.0.2` strict mode ([tsconfig.json](./tsconfig.json))
- **WebAssembly Kernel Compiler:** Zig `0.17.0` (`wasm32-freestanding`, `-O ReleaseFast -fstrip`, `simd128` + `bulk_memory`, `67,623 B`, 26 exports)
- **Lean 4 Formal Verification (In-Repo Discrete Invariants):** Lean `v4.35.0` (zero Mathlib, zero external Lake dependencies, `lean/`)
- **Native Engine (Optional):** CMake `>= 3.20` + C++20 compiler ([native/CMakeLists.txt](./native/CMakeLists.txt))

## 2. One-Command Clean-Checkout Reproduction

```sh
bun install --frozen-lockfile
bun run check
```

`bun run check` executes the full verification pipeline in sequence:

1. `bun run format:check` — Prettier formatting check across the repository.
2. `bun run typecheck` — `tsc --noEmit` strict TypeScript verification.
3. `bun run lint` — `oxlint` static analysis across `src`, `server.ts`, `tests`, `bench`, and `scripts`.
4. `bun run verify:receipts` — Executes the full test suite (`bun test --coverage`) and verifies test-count and coverage floors against [scripts/canonical-receipts.ts](./scripts/canonical-receipts.ts).
5. `bun run sync:check` — Verifies that all version, test-count, and coverage surfaces match [package.json](./package.json) and [scripts/canonical-receipts.ts](./scripts/canonical-receipts.ts).
6. `bun run verify:facts` — Verifies cross-document numerical and structural facts ([scripts/verify-canonical-facts.ts](./scripts/verify-canonical-facts.ts)).
7. `bun run evidence:phase-b:mechanisms:check` — Verifies Phase-B mechanism evidence integrity.
8. `bun run filemap:check` — Verifies [docs/FILE-MAP.md](./docs/FILE-MAP.md) matches `src/`.
9. `bun run build` — Builds the production bundles into `dist/`.
10. `bun run generated:check` — Verifies all 26 generated data/chart artifacts are fresh and untruncated.

## 3. Claim-to-Command Verification Matrix

| Claim / Subsystem                                                                                        | Command                                                                                                                                                     | Expected Output / Verification Criterion                                                                          | Typical Runtime |
| -------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------- |
| **Zig 0.17.0 WASM Kernels (26 exports + 14 native tests)**                                               | `zig test zig/src/root.zig && bun test tests/zig-bridge.test.ts`                                                                                            | `All 14 tests passed` (Zig) and `0 fail` (Bun WASM bridge)                                                        | ~3 s            |
| **Lean 4.35.0 Discrete Invariants (`C1`–`C11` + Non-Vacuity)**                                           | `cd lean && lake build && lake env lean VerifyAxioms.lean`                                                                                                  | `Build completed successfully (13 jobs)` and axioms strictly in `[propext, Classical.choice, Quot.sound]`         | ~5 s            |
| **Catalytic Computing & Register Programs (`T1`–`T4`, `prog4_x5`..`prog9_x15`, `CatalyticXorArena`)**    | `bun test tests/catalytic-register.test.ts`                                                                                                                 | Exact $x^{2t-3} \bmod p$ output and bit-for-bit restoration of borrowed catalytic registers                       | ~1 s            |
| **Finite / `NaN` Numerical Boundary Safety**                                                             | `bun test tests/hardening-cycle1-boundaries.test.ts`                                                                                                        | Zero `NaN`/`Infinity` propagation across `scalar`, `SuperMind`, `GlyphBrain`, `MechalogodromBrain`, `SpatialHash` | ~1 s            |
| **Seeded Reproducible Determinism**                                                                      | `bun test tests/determinism.test.ts`                                                                                                                        | Identical state trajectories across repeated runs with identical seed                                             | ~2 s            |
| **CQM-25 Capability Law & Governance ([ADR 0018](./docs/adr/0018-cqm-25-capability-law-2026-10-22.md))** | `bun test tests/cqm-capability-law.test.ts tests/capability-authority.test.ts`                                                                              | All 25 axis schemas, evidence states, and null canonical score guards pass                                        | ~2 s            |
| **A-Life Source-Review Catalog Checksum ([CLAIMS.md](./CLAIMS.md) Claim 1)**                             | `sha256sum docs/alife/cqm-alife-audit.pdf`                                                                                                                  | SHA-256 `4da32c265babd974cfd66972763feeec1d52e5273af23da750ebb9736bb5705d`                                        | < 1 s           |
| **Native C++20 Apex Golden Oracle Reproduction**                                                         | `cmake -S native -B native/build -DCQM_WITH_JOLT=OFF -DBUILD_TESTING=ON && cmake --build native/build && ctest --test-dir native/build --output-on-failure` | `cqm_apex_golden` passes against TypeScript oracle vectors                                                        | ~20 s           |
| **Build Standard for LLMs v1.2.0 Audit**                                                                 | `pwsh -NoProfile -File scripts/Audit-Repo.ps1 -Path .`                                                                                                      | `0` failed checks across Structure, Completion, and Core items                                                    | ~3 s            |

## 4. Data & Artifact Taxonomy

- **Source / Raw Specifications:** [docs/alife/cqm-capability-profile.json](./docs/alife/cqm-capability-profile.json), [docs/alife/cqm-capability-estimates.json](./docs/alife/cqm-capability-estimates.json), [scripts/canonical-receipts.ts](./scripts/canonical-receipts.ts).
- **Generated Evidence & Charts (verified by `bun run generated:check`):** `docs/reports/assets/*.json`, `docs/reports/assets/*.csv`, `docs/reports/assets/*.svg`, and [docs/FILE-MAP.md](./docs/FILE-MAP.md).
- **Historical & Negative Results (retained verbatim):** [docs/reports/ORGANISM-INTELLIGENCE-V4-RESULTS-2026-07-11.md](./docs/reports/ORGANISM-INTELLIGENCE-V4-RESULTS-2026-07-11.md) and [docs/reports/PHASE-B-MECHANISM-DEVELOPMENT-V3-2026-07-11.md](./docs/reports/PHASE-B-MECHANISM-DEVELOPMENT-V3-2026-07-11.md).

## 5. Dated Replication Log

| Date       | Environment                                                          | Command                                                                                                           | Outcome                                                                                                                            |
| ---------- | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| 2026-10-21 | Ubuntu 24.04 & Windows Server 2025 (GitHub Actions CI `42100232980`) | `bun install --frozen-lockfile && bun run check`                                                                  | All 7 CI jobs and 26 generated artifact checks passed                                                                              |
| 2026-11-27 | Windows 11 (`x86_64`, Bun `1.3.14`, Zig `0.17.0`, Lean `4.35.0`)     | `zig test zig/src/root.zig && cd lean && lake build && lake env lean VerifyAxioms.lean && cd .. && bun run check` | `14/14` Zig tests, `26` WASM exports (`67,623 B`), `13/13` Lean theorems (5 kernels / 6 runs), and full gate passed (`0` failures) |
