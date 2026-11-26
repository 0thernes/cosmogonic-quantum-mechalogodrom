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
   this pass. **Affects a theorem statement:** no (the repository has no theorems).
2. **Where:** `LICENSE`, line 3 (copyright line). **What is wrong:** the copyright holder is given as
   the handle plus a limited-liability company ("LLC") that has not been formed. **Correction:**
   `Copyright (c) 2026 Alexander Stephen Donahue`. Not edited in this pass, which was limited to
   claim documents. **Affects a theorem statement:** no.
3. **Where:** `package.json`, line 7 (`author`). **What is wrong:** the author is given as a
   corporation ("Corp") that has not been formed. **Correction:** name the individual author,
   Alexander Stephen Donahue. Not edited in this pass. **Affects a theorem statement:** no.
4. **Where:** `README.zh-CN.md`, `AGENTS.md`, `CLAUDE.md`, `.memory/preferences-2026-06-26.md`.
   **What is wrong:** these files repeat the "Corp" entity wording or the earlier "digital
   biologics" and "proto-sentient" phrasing that the English README no longer uses (the Chinese
   README in translation). **Correction:**
   use the wording of [CLAIMS.md](./CLAIMS.md): "simulated organisms", "simulated agent lineages",
   "consciousness-proxy module", and the individual author's name. Not edited in this pass.
   **Affects a theorem statement:** no.

### Known issues in the formal code (not yet fixed)

None. The repository contains no Lean or other formal-methods code.
