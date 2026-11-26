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

## What the repository does not claim

- **No formal verification.** The repository contains no Lean files and no other formal-methods
  code. No theorem is proved and no open problem is resolved.
- **No biological life, sentience, consciousness or super-intelligence.** "Digital biologics" is the
  name of a simulation module (`src/sim/digital-biologics.ts`). "NHSI" is a research-program name.
  The consciousness and sentience modules compute indicator proxies; meeting an indicator shows that
  a mechanism exists in code, not that any experience exists.
- **No physical quantum hardware.** Quantum registers, Bell tests and random-number generators are
  classical simulations or deterministic facades. They do not show physical-QPU behavior, hardware
  entropy or cryptographic security.
- **No first or best claim.** Historical comparison tables in the README and in `docs/reports/` are
  the author's own scoring and confer no ranking.
