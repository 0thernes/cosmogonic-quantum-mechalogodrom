# Evaluation Harnesses (`evals/`)

This directory indexes the empirical, causal, and capability evaluation harnesses for **Cosmogonic Quantum Mechalogodrom (CQM)**. Under [ADR 0018](../docs/adr/0018-cqm-25-capability-law-2026-10-22.md) and [CLAIMS.md](../CLAIMS.md), all positive and negative evaluation results are retained with pinned seed families and explicit falsifiers.

## 1. CQM-25 Capability Profile & Governance Evaluation

- **Data & Protocols:** [docs/alife/cqm-capability-profile.json](../docs/alife/cqm-capability-profile.json)
- **Provisional Author Estimates (Uncalibrated):** [docs/alife/cqm-capability-estimates.json](../docs/alife/cqm-capability-estimates.json)
- **Verification Command:**
  ```sh
  bun test tests/cqm-capability-law.test.ts tests/capability-authority.test.ts
  ```

## 2. Pre-Registered V4 Cross-Being Neural Causality Evaluation

- **Report & Negative-Result Retention:** [docs/reports/ORGANISM-INTELLIGENCE-V4-RESULTS-2026-07-11.md](../docs/reports/ORGANISM-INTELLIGENCE-V4-RESULTS-2026-07-11.md)
- **Artifacts:** [docs/reports/assets/organism-intelligence-causal-benchmark-v4.json](../docs/reports/assets/organism-intelligence-causal-benchmark-v4.json) · [docs/reports/assets/cross-being-neural-causality-v1.csv](../docs/reports/assets/cross-being-neural-causality-v1.csv)

## 3. Phase-B Neural & Temporal Mechanism Evaluation

- **Report & Negative-Result Retention:** [docs/reports/PHASE-B-MECHANISM-DEVELOPMENT-V3-2026-07-11.md](../docs/reports/PHASE-B-MECHANISM-DEVELOPMENT-V3-2026-07-11.md)
- **Verification Command:**
  ```sh
  bun run evidence:phase-b:mechanisms:check
  ```

## 4. Read-Only Copilot Sandbox Security Evaluation

- **Policy & Budgets:** [docs/ai.md](../docs/ai.md) · [docs/threat-model.md](../docs/threat-model.md)
- **Verification Command:**
  ```sh
  bun test tests/ai-sandbox.test.ts tests/copilot.test.ts
  ```
