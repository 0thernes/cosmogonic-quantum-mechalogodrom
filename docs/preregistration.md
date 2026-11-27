# Preregistration & Experimental Protocols

This file is the Build Standard v1.2.0 entry point (`B28`–`B32`) for repository-preregistered
experimental protocols, controls, statistical corrections, and retained negative results in
**Cosmogonic Quantum Mechalogodrom (CQM)**.

> **Epistemic Boundary:** All protocols below are **repository-preregistered** (frozen in Git with
> SHA-256 content hashes before evaluation execution). They are **not** externally preregistered
> (e.g., OSF/AsPredicted) and have **not** been independently replicated by a third party
> (`externallyPreregistered: false`, `independentlyReplicated: false`).

## 1. Organism Intelligence V4 — Phase-A Repository Preregistration

- **Frozen preregistration manifest:**
  [organism-intelligence-v4-phase-a-preregistration.json](./reports/assets/organism-intelligence-v4-phase-a-preregistration.json)
- **Executable frozen protocol:**
  [scripts/organism-intelligence-v4-protocol.ts](../scripts/organism-intelligence-v4-protocol.ts)
- **Published results & retained failures:**
  [ORGANISM-INTELLIGENCE-V4-RESULTS-2026-07-11.md](./reports/ORGANISM-INTELLIGENCE-V4-RESULTS-2026-07-11.md)
- **Post-write integrity verification:**
  `bun test tests/organism-intelligence-v4-preregistration.test.ts tests/organism-intelligence-v4-artifact-integrity.test.ts`

### Design Controls & Statistical Plan

- **Sample size & seed separation:** 64 held-out evaluation seeds per family across 4 families
  (`1,152` raw rows in
  [cross-being-neural-causality-v1.csv](./reports/assets/cross-being-neural-causality-v1.csv)),
  disjoint from calibration and historical development seeds.
- **Controls:** Matched initial-state, percept, task-schedule, and RNG identities across full vs.
  disabled-recurrence, cyclic-semantics, disabled-shared-field, shuffled-label, and action-matched
  surrogate arms.
- **Multiple-comparison correction & effect sizes:** Within-family Holm-Bonferroni adjusted
  one-sided sign-flip permutation p-values paired with unadjusted paired-bootstrap 95% confidence
  intervals and pre-specified minimum magnitude floors.
- **Honest verdict (1 pass, 3 failures retained):** Only the non-neural Titan game-policy family
  passed both inference and magnitude gates; ordinary organisms, the ecology predictor, and Petri
  biologics failed preregistered magnitude or inference floors and their claims remain withheld.

## 2. Phase-B Mechanism Development V3 — Temporal & NHI Falsification

- **Published falsification report:**
  [PHASE-B-MECHANISM-DEVELOPMENT-V3-2026-07-11.md](./reports/PHASE-B-MECHANISM-DEVELOPMENT-V3-2026-07-11.md)
- **Raw artifacts:**
  [phase-b-mechanism-development-v3.json](./reports/assets/phase-b-mechanism-development-v3.json)
  and [phase-b-mechanism-development-v3.csv](./reports/assets/phase-b-mechanism-development-v3.csv)
- **Integrity gate:** `bun test tests/phase-b-mechanism-evidence-artifacts.test.ts`
- **Honest verdict (advancement withheld):** The 101-input V3 temporal predictor failed all 8
  advancement criteria (`0/8` passed across `46,080` rows), and the NHI paired surface-conflict
  response declined (`-0.013306`, explicitly not adaptation). Both negative results are retained
  verbatim.

## 3. CQM-25 Capability Law & Deviations / Errata

- **Capability protocols & falsifiers:** [cqm-capability-profile.json](./alife/cqm-capability-profile.json)
  and [ADR 0018](./adr/0018-cqm-25-capability-law-2026-10-22.md). All canonical
  `assessment.score` fields remain `null` until multi-seed external calibration; provisional author
  estimates in [cqm-capability-estimates.json](./alife/cqm-capability-estimates.json) confer no
  measured capability.
- **Post-preregistration deviations and errata:** Recorded transparently in
  [ERRATA.md](../ERRATA.md), [CLAIMS.md](../CLAIMS.md), and the portability erratum inside
  [ORGANISM-INTELLIGENCE-V4-RESULTS-2026-07-11.md](./reports/ORGANISM-INTELLIGENCE-V4-RESULTS-2026-07-11.md)
  (12-decimal projected scientific seal for cross-platform portability without mutating frozen V4
  artifact bytes).
