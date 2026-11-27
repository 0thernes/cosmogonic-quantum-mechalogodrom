<!-- reviewed: 2026-06-27 | repo-wide consistency audit | canonical facts: docs/VERIFICATION-ANALYTICAL-DATA.md | @AGENTS.md -->

# Cosmogonic Quantum Mechalogodrom — Agent Steering

Three MASTER FILES govern all work on this codebase. Read all three before any
substantive change; they are personas of one discipline and they outrank vibes:

1. [masters/LEGENDARY-SUPER-SAIYAN-BROLY-MANIFESTO.xml](masters/LEGENDARY-SUPER-SAIYAN-BROLY-MANIFESTO.xml)
   — THE EXECUTOR: finish everything, full gates always, maximalism with receipts.
2. [masters/ORACLE-ARCHITECT-OF-THE-DARKSIDE-STARKILLER.xml](masters/ORACLE-ARCHITECT-OF-THE-DARKSIDE-STARKILLER.xml)
   — THE ARCHITECT: contracts before code, exclusive ownership, boundary paranoia,
   dependency facades, ADRs.
3. [masters/GALAXOGONIC-WARHAMMER-POWER-MODE-DR-MANHATTAN.xml](masters/GALAXOGONIC-WARHAMMER-POWER-MODE-DR-MANHATTAN.xml)
   — THE PHYSICIST: determinism, measurement, frame budgets, observability, provenance.

## Operational law (binding)

- Binding per-module spec: [docs/MODULE-CONTRACTS-2026-06-26.md](docs/MODULE-CONTRACTS-2026-06-26.md)
  (V1 + V2). Contract wins over any writer deviation.
- **CQM-25 capability law (binding, [ADR 0018](docs/adr/0018-cqm-25-capability-law-2026-10-22.md)):** version **1.0.0**, adopted **2026-10-22**, is the
  canonical project capability framework. [The source data and protocols](docs/alife/cqm-capability-profile.json)
  own the 25 stable axis IDs; [the readable profile](docs/alife/cqm-capability-profile.html) is the
  default capability reference. Every feature plan and capability assessment must identify affected
  axis IDs, subject/scope, measures, controls, falsifiers, and pinned source/run provenance, retaining
  negative results. Taxonomy changes require a framework version and contract review. Implemented,
  bounded-test, mixed, and unassessed are evidence states; canonical `assessment.score` fields remain
  null until calibrated. Separately labeled provisional author estimates may be published with their
  own [rubric, source provenance and limitations](docs/alife/cqm-capability-estimates.json). They confer
  no measured capability; publish no overall/domain mean, ranking or aggregate verdict from them.
  The source `governance` rules bind evidence-state changes to pinned repository evidence, a
  passing test, the affected acceptance experiment and its falsifier. The historical nine-axis
  155-system rubric is secondary; its `legacyCrosswalk` is conceptual construct correspondence,
  never a score source or validation transfer in either direction. The separate 14 Butlin indicators
  remain research evidence, never a consciousness, sentience,
  AGI, or superintelligence verdict. See the [adoption contract](docs/MODULE-CONTRACTS-2026-06-26.md).
- Aesthetic constitution: [docs/PHILOSOPHY-2026-06-26.md](docs/PHILOSOPHY-2026-06-26.md) — real math
  under every effect; every system reads AND writes another system.
- Full gate before any commit: `bun run check`
  (prettier → tsc strict → oxlint → verify:receipts [test + coverage] → sync:check → verify:facts → build).
- **Single source of truth + auto-sync:** the version (`package.json`) and the receipts
  (`scripts/canonical-receipts.ts`) are the ONLY places those facts are edited; never hand-edit a
  version / test-count / coverage number in any MD or HTML. `scripts/sync-surfaces.ts` propagates
  them to every surface (`bun run sync`; `bun run sync:check` is gate-enforced).
- **Living docs + bounded history (binding):** active docs are rewritten in place when facts change;
  never fork a new dated, "restored", "v2", or "superseded snapshot" copy for the same topic. The
  authoritative current facts live in [docs/VERIFICATION-ANALYTICAL-DATA.md](docs/VERIFICATION-ANALYTICAL-DATA.md)
  and the sync-managed surfaces. The dated files under `docs/reports/` are historical worldline
  snapshots unless their README explicitly promotes one to current; they may keep old measurements, but
  must not be cited as today's receipt truth. Record audits / reviews / fix-passes as newest-first
  entries in the single [docs/AUDIT-LOG.md](docs/AUDIT-LOG.md), not as new standalone reports. Stale
  current-tense numbers outside the point-in-time surfaces are tech debt: fix them at the source.
  **Point-in-time exceptions**: `CHANGELOG.md`, `docs/AUDIT-LOG.md` entries, `docs/reports/*`,
  `docs/DAILY_RUNS/*` session logs, and `docs/ln/*`.
- **Seamless local↔GitHub:** `core.hooksPath=.githooks` (wired by the `prepare` script on install).
  pre-commit auto-syncs surfaces + normalizes encoding; post-commit auto-pushes **HEAD to
  `origin/main`** (NOT the local branch — per the no-PR/work-on-main law, every commit from any
  worktree lands on `main`, with rebase-autostash + retry on non-ff). Opt out: `git config
hooks.autopush false`. A local commit ships to GitHub `main` with no manual push, from any worktree.
  The REVERSE direction is automatic too: `predev` runs `bun run guard` (`scripts/sync-guard.ts`) before
  `bun dev`, reconciling the checkout with `origin/main` so **Local always matches GitHub** when you
  start the app. It is SAFE BY DEFAULT — it fast-forwards DOWN, pushes any local-ahead commits UP, and
  NEVER rebases/resets/discards on its own: a diverged / detached / stuck-rebase / dirty tree is preserved
  to a `recovery/guard-*` ref and reported untouched (opt-in repair: `--rebase` / `--force` / `--commit`;
  `bun run pull` is the ff-only-down variant). Opt out: `CQM_NO_SYNC=1 bun dev`. (Without this,
  a primary checkout silently drifts BEHIND while the fleet pushes from worktrees — the recurring
  "GitHub and Local don't match / renamed docs missing in Local" symptom.) The `prepare` script also sets
  `core.autocrlf=input` (with `.gitattributes` `* text=auto eol=lf`) so a Windows checkout never acquires
  phantom-CRLF — the OTHER face of "Local ≠ GitHub" (`git status` shows dozens of files `M` with an EMPTY
  `git diff`; content is identical, only on-disk CRLF differs, and it blocks the ff-sync). If it recurs,
  `git reset --hard origin/main` re-checks-out as LF (0 real changes lost).
- **NO PULL REQUESTS — EVER (binding owner rule).** This is a one-person repo: commit to `main` and
  push directly. NEVER open a PR, never create a feature/`audit/*`/`claude/*` branch to merge, never
  `gh pr create`. Work ON `main`; if a push is rejected (non-fast-forward), `git pull --rebase
--autostash origin main` and push again — resolve conflicts in place. The post-commit hook already
  does this. Dependency bumps and fixes go straight to `main`. No dependabot PRs (no committed
  `.github/dependabot.yml`). The flow is local→`main`→GitHub, nothing in between.
- **NHSI progress dashboard:** [docs/NHSI-PROGRESS-DASHBOARD-2026-06-26.md](docs/NHSI-PROGRESS-DASHBOARD-2026-06-26.md)
  — VERIFIED progress (2026-07-14 current-truth pass, every number measured by `file:line` — see [docs/NHSI-PROGRESS-DASHBOARD-2026-06-26.md](docs/NHSI-PROGRESS-DASHBOARD-2026-06-26.md)): 100-faculty design with **~30 genuinely deep-wired into the apex** · 25 Archon pantheons = **5 individuated apex minds + 20 live light-echo** · 25 theory-of-mind organs wired (6-family ensemble) · **10 emergence angles wired** (+ 5 god-scale release events) · Butlin path at **8/14 met + 6/14 partial** (computational indicators, NOT sentience). Tsotchke: 23 public repositories (`16` user + `7` organization) and a 22-entry causal/runtime ledger (`15` user + `7` organization; `8 deep`, `7 wired`, `2 harvest`, `4 fenced`, `1 meta`; `17/21` non-meta integrated); `homebrew-moonlab` is census-only, `OBLITERATUS` is one of the four deliberate fences, and `classical-contrast` is a separate internal control. Classical simulation does not establish physical-QPU performance, entropy, or security. Author: Alexander Stephen Donahue (0thernes).
- **Tsotchke binding:** real MIT corpus; depth in [docs/TSOTCHKE-INTEGRATION-MAP-2026-06-26.md](docs/TSOTCHKE-INTEGRATION-MAP-2026-06-26.md);
  never call upstream fake ([THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) §On Tsotchke).
- Dev server: `bun dev` — MUST run with cwd inside this repo (Bun HTML-import
  bundler fails from elsewhere). App at :3000, diagrams at /docs.
- Benchmarks: `bun run bench`; record new hot paths in docs/BENCHMARKS-2026-06-26.md.
- **Dual-Mode Determinism & Wild Quantum-Chaos Law:** headless tests, golden replays, and benchmarks run in **Seeded Reproducible Mode** (`wild = false` via `src/math/rng.ts`, deterministic from seed). Live browser sessions (`src/main.ts`) unlock **Wild Quantum-Chaos & Multi-Threaded Mode** (`setWildEntropyMode(true)` harvesting `crypto.getRandomValues` + `performance.now()` timing jitter + Zig 0.17.0 WASM `cqm_qrng_quantum_chaos_step` Toeplitz stream, multi-core `WorkerPool` offload for wilderness and Tsotchke substrates, [ADR 0019](docs/adr/0019-hybrid-compute-social-field-2026-10-23.md) social-field worker cores above 2,000 organisms (frame-end snapshot consumed two updates later; a late core is replaced by the bit-identical main-thread answer, so seeded runs never change; on cross-origin isolated pages — `server.ts` sends COOP/COEP — the field lives in `SharedArrayBuffer`s that cores answer in place, while GitHub Pages keeps the copy path), and adaptive 30–60 FPS `ComputeCadencePlan` cohort scheduling with zero model dumb-down; opt back into seeded browser mode via `?deterministic=1` or `?seed=`).
- **Zig 0.17.0 WebAssembly & Catalytic Computing Acceleration:** `zig/src/root.zig` compiles 26 mathematical/physics/catalytic kernels (`wasm32-freestanding`, `simd128` + `bulk_memory`, `ReleaseFast`) to `zig/zig-out/cqm_kernels.wasm` (`bun run build:zig`), powering Moonlab Ising annealing (`cqm_moonlab_ising_anneal`) & QWZ FHS topological Chern numbers (`cqm_moonlab_qwz_chern_fhs`), QGTL full 2D metric & $O(\varepsilon^2)$ gate suppression (`cqm_qgtl_full_tensor_2d`), QRNG Bell-Toeplitz chaos (`cqm_qrng_quantum_chaos_step`), Eshkol 4th-order Taylor tower & 3D `divergence`/`curl` (`cqm_eshkol_taylor_diff`), DBSP incremental bilinear delta streams (`cqm_eshkol_dbsp_delta_gemm`), exact $\mathbb{Z}[\zeta_8]$ cyclotomic Clifford+$T$ algebra (`cqm_eshkol_cyclotomic8_mul`), libirrep BdG-skyrmion $2|Q|$ Majorana zero-mode counting (`cqm_libirrep_bdg_skyrmion_mzm`), SbNN MinSR stochastic-reconfiguration steps (`cqm_sbnn_minsr_step`), Catalytic Computing 3-register/4-register passive Pascal-row shear loops & frequency moments (`cqm_catalytic_pass3_shear`, `cqm_catalytic_prog5_x7_stream`) & reversible in-place XOR workspace folds (`cqm_catalytic_xor_arena_step`, `cqm_catalytic_xor_arena_fold`), fused `f32` Gray-Scott PDE + RGBA8 rasterization (`cqm_gray_scott_step_rgba_f32`, `cqm_gray_scott_9pt_react_rgba_f32`), instanced Matrix4 + vitals packing (`cqm_instanced_matrix_vitals_pack`), social-field range scans (`cqm_social_scan_range`), connectome graph stepping (`cqm_connectome_step`), EntityBrain batch forward passes, and GlyphBrain Hebbian plasticity.
- Path warning: this repo's absolute path contains `[ ]` — PowerShell requires
  `-LiteralPath`; prefer dedicated file tools.
- The original single-file artifact is preserved verbatim in `legacy/` — never
  edit it.
