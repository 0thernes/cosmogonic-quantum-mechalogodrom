# Configuration Reference

**Cosmogonic Quantum Mechalogodrom (CQM)** runs out of the box with zero required environment variables or external services. All simulation, physics, and WebAssembly kernels execute locally.

## 1. Environment Variables (`.env`)

See [.env.example](../.env.example) for the template.

| Variable                                                                                     | Default | Scope                   | Description                                                                                                                                                                              |
| -------------------------------------------------------------------------------------------- | ------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PORT`                                                                                       | `3000`  | `server.ts`             | Local HTTP port for `bun dev` and `bun start`.                                                                                                                                           |
| `CQM_NO_SYNC`                                                                                | `0`     | `scripts/sync-guard.ts` | Set to `1` to bypass automatic `origin/main` pre-dev sync check.                                                                                                                         |
| `GROQ_API_KEY`, `CEREBRAS_API_KEY`, `OPENROUTER_API_KEY`, `GEMINI_API_KEY`, `OPENAI_API_KEY` | unset   | `src/server/copilot.ts` | Optional API keys for the read-only Copilot side chat (fenced outside the deterministic simulation core; see [docs/COPILOT-PROVIDERS-2026-06-26.md](./COPILOT-PROVIDERS-2026-06-26.md)). |

## 2. Browser URL Query Parameters

| Query Parameter    | Example             | Description                                                                                               |
| ------------------ | ------------------- | --------------------------------------------------------------------------------------------------------- |
| `?deterministic=1` | `/?deterministic=1` | Forces Seeded Reproducible Mode in the browser (disables Wild hardware timing/crypto jitter).             |
| `?seed=<uint32>`   | `/?seed=42`         | Sets the deterministic PRNG world seed and enables Seeded Reproducible Mode.                              |
| `?tier=<tier>`     | `/?tier=desktop`    | Overrides automatic hardware quality detection (`phone`, `tablet`, `laptop`, `desktop`, `ultra`, `mega`). |

## 3. Local Storage Persistence

Client preferences and the isolated sparse Big Tree food checkpoint are stored under versioned `localStorage` keys managed by [src/memory/store.ts](../src/memory/store.ts). Clearing browser storage resets the dome to default initial conditions.
