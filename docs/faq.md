# Frequently Asked Questions (FAQ)

## 1. Does this repository claim artificial consciousness, sentience, or physical quantum computation?

**No.** As stated in [CLAIMS.md](../CLAIMS.md) and [LIMITATIONS.md](../LIMITATIONS.md), all organisms, neural controllers, consciousness indicators (such as the 14 Butlin-style computational proxies, GWT ignition proxy, and IIT $\Phi$ surrogate), and quantum statevector/Clifford registers are **classical software simulations**. Meeting a computational indicator demonstrates that a software mechanism is wired and tested in code, not that subjective experience or physical QPU execution exists.

## 2. Where do the Lean 4 formal proofs live, and what do they cover?

CQM includes an in-repo zero-Mathlib Lean `4.35.0` formalization ([lean/Challenge.lean](../lean/Challenge.lean), [lean/Solution.lean](../lean/Solution.lean), [lean/VerifyAxioms.lean](../lean/VerifyAxioms.lean)) that machine-checks 11 discrete invariants (`C1`–`C11`: XOR catalytic folding, modular shear, $\mathrm{GF}(2^8)$ Frobenius linearity and shear roundtrip, `prog5_x7` over $\mathbb{Z}$, $\mathbb{Z}[\zeta_8]$ ring/norm laws, Karl Sims 9-point Gray–Scott stencil, ADR 0019 worker-partition determinism, clamp/trade/lineage-DAG invariants) plus non-vacuity witnesses across 5 distinct Lean kernel implementations (`lean/results/six_kernel_audit.txt`). General catalytic register proofs for Theorems `T1`–`T4` and `prog4_x5`..`prog9_x15` additionally live in the companion repository [`0thernes/catalytic-register-frontiers`](https://github.com/0thernes/catalytic-register-frontiers) (Zenodo DOI `10.5281/zenodo.24517198`). As stated in [CLAIMS.md](../CLAIMS.md) and [LIMITATIONS.md](../LIMITATIONS.md), these proofs cover discrete mathematical models only—not WebGL rendering, JS JIT floating-point rounding, Zig LLVM codegen, or consciousness.

## 3. How do I run the simulation in 100% deterministic mode vs. multi-core Wild mode?

- **Headless tests & benchmarks:** Always run in Seeded Reproducible Mode (`wild = false`).
- **Browser (default):** Runs in Wild Quantum-Chaos & Multi-Threaded Mode (`crypto.getRandomValues` + timer jitter + Web Workers + adaptive 30–60 FPS cadence).
- **Browser (deterministic override):** Append `?deterministic=1` or `?seed=42` to the URL.

## 4. How do I verify every test, receipt, and generated artifact?

Run `bun run check` from the repository root (see [REPLICATION.md](../REPLICATION.md)).
