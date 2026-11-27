# Upgrading & Migration Guide

This guide documents version upgrade procedures and compatibility guarantees across releases of **Cosmogonic Quantum Mechalogodrom (CQM)**. See [CHANGELOG.md](../CHANGELOG.md) for the complete version history.

## Upgrading to `v0.23.0`

1. **Toolchain Requirements:**
   - Ensure Bun `1.3.14` is installed (`bun --version`).
   - If recompiling the WebAssembly kernel module (`bun run build:zig`), ensure Zig `0.17.0` is on `PATH` (`zig version`).
2. **Dependency Sync:**
   ```sh
   bun install --frozen-lockfile
   ```
3. **Capability Framework Migration ([ADR 0018](./adr/0018-cqm-25-capability-law-2026-10-22.md)):**
   - CQM-25 (`v1.0.0`, [docs/alife/cqm-capability-profile.json](./alife/cqm-capability-profile.json)) replaces the historical 9-axis rubric as the canonical capability framework.
   - Canonical `assessment.score` fields remain `null` until empirically calibrated; provisional author estimates live separately in [docs/alife/cqm-capability-estimates.json](./alife/cqm-capability-estimates.json).
4. **Local Storage Checkpoints:**
   - Versioned `localStorage` keys in [src/memory/store.ts](../src/memory/store.ts) automatically migrate or reset incompatible legacy schemas without manual intervention.
5. **Verification After Upgrade:**
   ```sh
   bun run check
   ```
