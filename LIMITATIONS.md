# Limitations

These limits apply to the claims in [CLAIMS.md](./CLAIMS.md). They follow the 2026-11-26 statement
audit
([audit log](https://github.com/0thernes/0thernes-research-archive/blob/main/docs/reviews/2026-11-26-statement-audit.md)).

## A-Life source-review catalog

- The catalog in [docs/alife/](./docs/alife/README.md) is a single-rater literature review. There is
  no inter-rater check and no controlled cross-system benchmark.
- Full-paper replication, runtime validation of each external system and an independent scoring
  study were not performed. The PDF's validation section is a proposed program, not a record of
  experiments that were run.
- The CQM profile in the catalog is the repository's self-description. It is not an external
  certification.
- Provenance: the PDF was added to the repository on 21 October 2026, after release `v0.23.0`. It is
  not present at tag `v0.14.3`, so any listing that dates it to that release is wrong.
- The PDF was prepared with AI assistance, and its document metadata does not name the author (see
  [ERRATA.md](./ERRATA.md)).

## Simulation and indicators

- The in-repo Lean 4.35.0 formalization (`lean/`, 11 discrete invariant theorems `C1`–`C11` plus
  non-vacuity witness `nonvac_all_cqm_hypotheses`) proves only abstract algebraic, catalytic,
  stencil, parallel-partition, and conservation properties. It does **not** verify Three.js/WebGL
  rendering, JavaScript JIT / IEEE-754 floating-point rounding, Zig WASM code generation, C++20
  binaries, or end-to-end simulation dynamics; those rely on software tests, differential checks,
  seeded reproducibility checks, and documentation receipts.
- Consciousness, sentience and Butlin-style indicators are computational proxies. They are not
  evidence of experience, and the hard problem is not addressed.
- "Digital biologics", "NHSI", "Archons" and similar names label software modules and design themes.
  They do not describe living organisms or super-intelligent systems.
- Quantum components are classical simulations. Simulated CHSH values near `2√2` show that the model
  conforms to its equations; they are not a physical Bell experiment.

## Documentation

- Many documents under `docs/` use a mythopoetic register. Where such text conflicts with this file
  or with [CLAIMS.md](./CLAIMS.md), these two files take precedence.
- Frozen artifacts (such as `docs/alife/cqm-alife-audit.pdf`) retain their original embedded metadata;
  known metadata errata and resolved source-tree corrections are tracked in [ERRATA.md](./ERRATA.md).
