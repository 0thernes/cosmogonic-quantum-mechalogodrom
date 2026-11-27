module

/-!
# Ecology Conservation, Ordered Clamping, and Lineage DAG Invariants

Formalizes three core structural invariants from CQM's simulation kernel:
1. Ordered-branch clamping (`clampInt`) matching the hardened `src/math/scalar.ts`
   bounds and idempotence laws.
2. Zero-sum bilateral wealth conservation (`behaviors.ts:market`).
3. Strict parent-to-child generation monotonicity forbidding ancestry cycles.
-/

namespace Cqm.EcologyConservation

@[expose] public section

/-- Ordered-branch integer clamp matching `src/math/scalar.ts` (`v > lo ? (v < hi ? v : hi) : lo`). -/
def clampInt (v lo hi : Int) : Int :=
  if v > lo then (if v < hi then v else hi) else lo

/-- **Theorem (Clamp Range Guarantee):**
Whenever `lo ≤ hi`, `clampInt v lo hi` lies in `[lo, hi]` for every `v : Int`. -/
theorem clampInt_bounds (v lo hi : Int) (h : lo ≤ hi) :
    lo ≤ clampInt v lo hi ∧ clampInt v lo hi ≤ hi := by
  unfold clampInt
  by_cases h1 : v > lo
  · by_cases h2 : v < hi
    · simp only [h1, h2, ↓reduceIte]; omega
    · simp only [h1, h2, ↓reduceIte]; omega
  · simp only [h1, ↓reduceIte]; omega

/-- **Theorem (Clamp Idempotence):**
Whenever `lo ≤ hi`, clamping twice equals clamping once. -/
theorem clampInt_idempotent (v lo hi : Int) (h : lo ≤ hi) :
    clampInt (clampInt v lo hi) lo hi = clampInt v lo hi := by
  unfold clampInt
  by_cases h1 : v > lo
  · by_cases h2 : v < hi
    · simp only [h1, h2, ↓reduceIte]
    · have hhi_not_lt : ¬(hi < hi) := by omega
      by_cases hhi_gt : hi > lo
      · simp only [h1, h2, hhi_gt, hhi_not_lt, ↓reduceIte]
      · simp only [h1, h2, hhi_gt, ↓reduceIte]; omega
  · have hlo_not_gt : ¬(lo > lo) := by omega
    simp only [h1, hlo_not_gt, ↓reduceIte]

/-- **Theorem (Zero-Sum Bilateral Wealth Transfer):**
Any pairwise energy/wealth trade `(eA + d, eB - d)` conserves total system wealth `eA + eB`. -/
theorem wealth_trade_conservation (eA eB delta : Int) :
    (eA + delta) + (eB - delta) = eA + eB := by
  omega

/-- Inductive ancestry relation over a lineage graph given by a parent map. -/
inductive Ancestor {Node : Type} (isParent : Node → Node → Prop) : Node → Node → Prop
  | step {p c : Node} : isParent p c → Ancestor isParent p c
  | trans {a b c : Node} : Ancestor isParent a b → Ancestor isParent b c → Ancestor isParent a c

/-- Any path in a strictly generation-increasing lineage strictly increases generation. -/
theorem ancestor_gen_lt {Node : Type} (isParent : Node → Node → Prop) (gen : Node → Nat)
    (hmono : ∀ p c, isParent p c → gen p < gen c)
    {a b : Node} (hanc : Ancestor isParent a b) :
    gen a < gen b := by
  induction hanc with
  | step h => exact hmono _ _ h
  | trans _ _ ih1 ih2 => exact Nat.lt_trans ih1 ih2

/-- **Theorem (Strict Lineage DAG Acyclicity):**
If every parent-to-child birth strictly increments generation (`gen p < gen c`),
no organism can ever be its own ancestor (`¬ Ancestor isParent x x`). -/
theorem lineage_dag_acyclic {Node : Type} (isParent : Node → Node → Prop) (gen : Node → Nat)
    (hmono : ∀ p c, isParent p c → gen p < gen c) (x : Node) :
    ¬ Ancestor isParent x x := by
  intro hcyc
  have hlt : gen x < gen x := ancestor_gen_lt isParent gen hmono hcyc
  exact Nat.lt_irrefl (gen x) hlt

end

end Cqm.EcologyConservation
