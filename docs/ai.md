# AI & LLM Integration Policy (Fenced Read-Only Copilot)

## 1. Deterministic Simulation Core Has Zero LLM Dependency

The **Cosmogonic Quantum Mechalogodrom (CQM)** simulation core (`src/world.ts`, `src/sim/**`, `src/math/**`, `zig/src/root.zig`, `native/**`) does **not** use Large Language Models, tokenizers, or external network calls. All organism controllers (`EntityBrainField`, `GlyphBrainBatch`, `MechalogodromBrain`, `SuperMind`) are local, deterministic numerical substrates.

## 2. Optional Read-Only Copilot Side Chat (`src/server/copilot.ts`)

An optional read-only assistant panel is provided in the local server UI (`src/server/copilot.ts`, `src/server/ai-sandbox.ts`, `src/ui/copilot.ts`) for answering questions about the repository and live telemetry.

### Safety, Token, Cost, Latency & Privacy Budgets

- **Sandbox Isolation ([src/server/ai-sandbox.ts](../src/server/ai-sandbox.ts)):** Refuse-by-default read-only allowlist. The assistant cannot write files, mutate simulation state, or access files outside the repository root.
- **Token & Cost Budget:** Requests cap context windows and output `max_tokens` per turn; default operation uses zero-cost keyless providers or local deterministic fallbacks unless the operator explicitly configures a provider API key in `.env` (see [docs/COPILOT-PROVIDERS-2026-06-26.md](./COPILOT-PROVIDERS-2026-06-26.md)).
- **Latency Budget:** Asynchronous non-blocking fetch with bounded timeout so UI frame pacing (30–60 FPS) is never stalled by network latency.
- **Privacy Policy:** No user credentials, `.env` secrets, or off-repository paths are ever transmitted; secret redaction is enforced by [src/server/ai-sandbox.ts](../src/server/ai-sandbox.ts) and tested in `tests/ai-sandbox.test.ts`.
- **Evaluation (`eval`):** Sandbox boundary, path-traversal prevention, and provider fallback behavior are verified in `tests/ai-sandbox.test.ts` and `tests/copilot.test.ts`.
