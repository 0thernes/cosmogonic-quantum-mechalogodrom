# Errata

Known errors in frozen artifacts and in files outside the scope of a documentation pass. Each entry
gives the location, the error, the correction, and whether it affects a theorem statement.

## 2026-11-26 statement audit

Audit log:
[2026-11-26-statement-audit.md](https://github.com/0thernes/0thernes-research-archive/blob/main/docs/reviews/2026-11-26-statement-audit.md).

1. **Where:** `docs/alife/cqm-alife-audit.pdf`, document-information dictionary (`author` field).
   **What is wrong:** the field credits an AI tool ("prepared for" the author "with" an AI assistant)
   and does not name the author. **Correction:** the author is Alexander Stephen Donahue (GitHub:
   0thernes); the PDF was prepared with AI assistance. The PDF is frozen and is not regenerated in
   this pass. **Affects a theorem statement:** no (unrelated to the discrete invariants formalized
   later in `lean/`).
2. **Where:** `LICENSE`, line 3 (copyright line). **What was wrong:** the copyright holder was given as
   the handle plus a limited-liability company ("LLC") that has not been formed. **Correction:**
   updated to `Copyright (c) 2026 Alexander Stephen Donahue (0thernes) <0_0@0thernes.art>.` **Status:**
   resolved in `LICENSE`. **Affects a theorem statement:** no.
3. **Where:** `package.json`, line 7 (`author`). **What was wrong:** the author was given as a
   corporation ("Corp") that has not been formed. **Correction:** updated to name the individual author,
   `Alexander Stephen Donahue <0_0@0thernes.art> (https://0thernes.art)`. **Status:** resolved in
   `package.json`. **Affects a theorem statement:** no.
4. **Where:** `README.zh-CN.md`, `AGENTS.md`, `CLAUDE.md`, `.memory/preferences-2026-06-26.md`.
   **What was wrong:** these files repeated the "Corp" entity wording or the earlier "digital
   biologics" and "proto-sentient" phrasing that the English README no longer uses (the Chinese
   README in translation). **Correction:** updated to use the wording of [CLAIMS.md](./CLAIMS.md):
   "simulated organisms", "simulated agent lineages", "consciousness-proxy module", and the individual
   author's name (`Alexander Stephen Donahue`). **Status:** resolved in `README.zh-CN.md`, `AGENTS.md`,
   `CLAUDE.md`, and `.memory/preferences-2026-06-26.md`. **Affects a theorem statement:** no.

### Known issues in the formal code (not yet fixed)

None. The in-repo Lean 4.35.0 formalization (`lean/`, 11 discrete invariant theorems `C1`–`C11`
bundled in `prove_all_cqm_invariants`, plus `nonvac_all_cqm_hypotheses`) builds with `0 sorry`,
depends strictly on `[propext, Classical.choice, Quot.sound]`, and passes all 5 distinct local
kernel implementations (6 completed runs) recorded in [lean/results/six_kernel_audit.txt](./lean/results/six_kernel_audit.txt).
