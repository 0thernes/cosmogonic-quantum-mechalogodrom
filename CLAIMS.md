# Claims

This file states what the Cosmogonic Quantum Mechalogodrom (CQM) repository claims, and on what
evidence. It follows the 2026-11-26 statement audit
([audit log](https://github.com/0thernes/0thernes-research-archive/blob/main/docs/reviews/2026-11-26-statement-audit.md)).
Limits are listed in [LIMITATIONS.md](./LIMITATIONS.md) and known errors in [ERRATA.md](./ERRATA.md).

Author and copyright holder: Alexander Stephen Donahue (GitHub: 0thernes), an independent
researcher. No company or other legal entity is involved.

## What the repository is

CQM is an experimental artificial-life simulation written in TypeScript for the Bun runtime, with a
native C++ engine and a Zig WebAssembly module. Runs are seeded and deterministic on the sealed
paths. It is software: its organisms, minds and quantum registers are simulated.

## Claim 1: A-Life source-review catalog

- **Artifact:** [docs/alife/cqm-alife-audit.pdf](./docs/alife/cqm-alife-audit.pdf), 40 pages,
  edition of 21 October 2026, SHA-256
  `4da32c265babd974cfd66972763feeec1d52e5273af23da750ebb9736bb5705d`. The same data is published as
  HTML, CSV and a workbook in [docs/alife/](./docs/alife/README.md).
- **Content:** a catalog of 150 external artificial-life systems, methods and tools. 132 entries
  have a primary-source review and 18 have a partial review. A separate profile describes CQM itself
  and cites repository file and line locations.
- **Kind of evidence:** a literature source review by a single rater. It is not a formal
  verification, not a runtime validation and not a controlled benchmark. The external systems were
  not run or replicated. The CQM profile is the repository's description of itself, not an external
  certification.

## Claim 2: tested software

- The CI workflow ([.github/workflows/ci.yml](./.github/workflows/ci.yml)) runs formatting, strict
  type checking, linting, the test suite with coverage, receipt and surface-consistency checks, a
  native build with reproduction tests, and a production build, on Ubuntu and Windows runners.
- At commit `b0dcf153` the CI run 42100232980 passed all seven jobs.
- The exact test count and coverage receipts are kept in `scripts/canonical-receipts.ts` and shown
  in the README badges.

## Claim 3: In-repo Lean 4.35.0 discrete invariant formalization (`lean/`)

- **Artifact:** [lean/Challenge.lean](./lean/Challenge.lean), [lean/Solution.lean](./lean/Solution.lean),
  [lean/VerifyAxioms.lean](./lean/VerifyAxioms.lean), [lean/Cqm/NonVacuity.lean](./lean/Cqm/NonVacuity.lean),
  [lean/formalization.yaml](./lean/formalization.yaml), and
  [lean/results/six_kernel_audit.txt](./lean/results/six_kernel_audit.txt).
- **Content:** Zero-Mathlib Lean `v4.35.0` formalization of 11 discrete algebraic, catalytic,
  numerical-stencil, ADR 0019 disjoint-partition, and ecology/clamp conservation invariants
  (`Cqm.Solution.c1_bitvec_xor_cancel` through `Cqm.Solution.c11_ecology_and_clamp_invariants`,
  bundled in `Cqm.Solution.prove_all_cqm_invariants`, plus the non-vacuity witness
  `Cqm.NonVacuity.nonvac_all_cqm_hypotheses`). Zero `sorry`, zero `admit`, zero custom axioms; every
  theorem depends strictly on a subset of `[propext, Classical.choice, Quot.sound]`.
- **Kind of evidence:** Machine-checked Lean 4 proofs independently audited across 5 distinct kernel
  implementations (6 completed local runs: `lean v4.35.0`, `leanchecker --fresh`,
  `leanchecker-paranoid`, `con-leche --verified`, `con-ron --verified`, and `nanoda_bin 0.4.19`).
  The full higher-order passive catalytic register theorems (`T1`–`T4`, `prog4_x5`..`prog9_x15`)
  remain in the companion repository
  [`0thernes/catalytic-register-frontiers`](https://github.com/0thernes/catalytic-register-frontiers)
  (Zenodo DOI `10.5281/zenodo.24517198`).

## What the repository does not claim

- **No formal verification of the runtime application, WebGL renderer, IEEE-754 floating-point execution, or full simulation dynamics.**
  The in-repo `lean/` formalization proves only the 11 discrete mathematical and structural
  invariants stated in `lean/Challenge.lean` (and the companion repository proves `T1`–`T4`).
  TypeScript orchestration, JavaScript JIT / IEEE-754 floating-point rounding, Zig WebAssembly
  codegen, C++20 binaries, and Three.js/WebGL rendering are verified by software tests, differential
  tests, and seeded determinism checks — not by a proof assistant.
- **No biological life, sentience, consciousness or super-intelligence.** "Digital biologics" is the
  name of a simulation module (`src/sim/digital-biologics.ts`). "NHSI" is a research-program name.
  The consciousness and sentience modules compute indicator proxies; meeting an indicator shows that
  a mechanism exists in code, not that any experience exists.
- **No physical quantum hardware.** Quantum registers, Bell tests and random-number generators are
  classical simulations or deterministic facades. They do not show physical-QPU behavior, hardware
  entropy or cryptographic security.
- **No first or best claim.** Historical comparison tables in the README and in `docs/reports/` are
  the author's own scoring and confer no ranking.

## What Would Prove Us Wrong (Falsification and Refutation Criteria)

Every technical and empirical claim in this repository is paired with an explicit executable falsifier or refutation criterion:

1. **Seeded Determinism Falsifier:** If two headless simulation runs initialized with the same seed (`?deterministic=1` / `wild = false`) diverge on any organism state, mind output, or social-field trajectory (`bun test tests/determinism.test.ts`), the determinism claim is falsified and refuted.
2. **Catalytic Restoration & Zig WASM Kernel Falsifier:** If any catalytic register program (`prog4_x5`..`prog9_x15`, `cqm_catalytic_pass3_shear`, `cqm_catalytic_prog5_x7_stream`, `cqm_catalytic_xor_arena_step`, `cqm_catalytic_xor_arena_fold`) fails to restore its borrowed dirty registers $(\tau_1, \tau_2, \tau_3)$ bit-for-bit after execution or diverges from the reference polynomial / frequency moment (`bun test tests/catalytic-register.test.ts`, `zig test zig/src/root.zig`), the zero-allocation catalytic restoration claim is disproved.
3. **Causal Organism Intelligence Falsifier:** If a preregistered causal ablation or seed-family replication ([docs/reports/ORGANISM-INTELLIGENCE-V4-RESULTS-2026-07-11.md](./docs/reports/ORGANISM-INTELLIGENCE-V4-RESULTS-2026-07-11.md), [docs/reports/PHASE-B-MECHANISM-DEVELOPMENT-V3-2026-07-11.md](./docs/reports/PHASE-B-MECHANISM-DEVELOPMENT-V3-2026-07-11.md)) fails to clear the frozen effect-size floor or sham-control separation, the corresponding capability hypothesis is refuted and retained as a negative result in the repository record under [ADR 0018](./docs/adr/0018-cqm-25-capability-law-2026-10-22.md).
4. **A-Life Source-Review Catalog Falsifier:** If any SHA-256 digest in `data/MANIFEST.sha256` or primary-source citation in `docs/alife/` fails verification against the frozen artifact (`4da32c265babd974cfd66972763feeec1d52e5273af23da750ebb9736bb5705d`), the catalog provenance claim for that entry is refuted.
5. **In-Repo Lean 4 Formalization Falsifier:** If `cd lean && lake build && lake env lean VerifyAxioms.lean` fails, introduces any `sorry`/`admit` or axiom outside `[propext, Classical.choice, Quot.sound]`, or fails independent replay in `leanchecker` / `con-leche` / `con-ron` / `nanoda_bin`, Claim 3 is refuted.
