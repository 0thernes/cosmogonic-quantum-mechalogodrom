module

/-!
# ADR 0019 Social-Field Worker Partition Invariance

Formalizes the multi-core determinism contract of `SocialScanPool` and
`SharedSocialScanPool` (`src/core/social-scan-pool.ts:131-135, 291-292`) and
`scanSocialRange` (`src/sim/social-field.ts`, `cqm_social_scan_range`):

Worker `k ∈ {0, ..., w - 1}` owns the half-open index interval
`[floor(n * k / w), floor(n * (k + 1) / w))`.

We prove:
1. Every worker range is non-empty-ordered (`from ≤ to`) and within `[0, n]`.
2. Distinct workers `k1 < k2 < w` own strictly disjoint index intervals.
3. Every organism index `i < n` belongs to a **unique** worker `k < w`.
4. Applying pure per-organism scans over worker ranges in **any** completion order
   (any permutation of `0..w-1`) yields the bit-identical output at every index `i < n`
   as sequential single-thread execution.
-/

namespace Cqm.SocialFieldDeterminism

@[expose] public section

/-- Start index of worker `k` out of `w` workers for population `n`. -/
def workerFrom (n w k : Nat) : Nat := (n * k) / w

/-- Exclusive end index of worker `k` out of `w` workers for population `n`. -/
def workerTo (n w k : Nat) : Nat := (n * (k + 1)) / w

/-- Predicate stating that organism index `i` is owned by worker `k`. -/
def inWorkerRange (n w k i : Nat) : Prop :=
  workerFrom n w k ≤ i ∧ i < workerTo n w k

theorem worker_range_monotone (n w k : Nat) :
    workerFrom n w k ≤ workerTo n w k := by
  unfold workerFrom workerTo
  exact Nat.div_le_div_right (Nat.mul_le_mul_left n (Nat.le_succ k))

theorem worker_range_in_bounds (n w k : Nat) (hw : 0 < w) (hk : k < w) :
    workerTo n w k ≤ n := by
  unfold workerTo
  have hle : k + 1 ≤ w := hk
  have hmul : n * (k + 1) ≤ n * w := Nat.mul_le_mul_left n hle
  calc (n * (k + 1)) / w ≤ (n * w) / w := Nat.div_le_div_right hmul
    _ = n := Nat.mul_div_cancel n hw

/-- **Theorem (Disjointness of Worker Ranges):**
For any `k1 < k2`, worker `k1`'s interval ends at or before worker `k2`'s start. -/
theorem worker_partition_disjoint (n w k1 k2 : Nat) (hlt : k1 < k2) :
    workerTo n w k1 ≤ workerFrom n w k2 := by
  unfold workerTo workerFrom
  exact Nat.div_le_div_right (Nat.mul_le_mul_left n hlt)

/-- **Theorem (Exact Unique Coverage):**
For every `w > 0` and every organism `i < n`, there exists a UNIQUE worker `k < w`
whose range `[workerFrom n w k, workerTo n w k)` contains `i`. -/
theorem worker_partition_cover_unique (n w i : Nat) (hw : 0 < w) (hi : i < n) :
    ∃ k : Nat, k < w ∧ inWorkerRange n w k i ∧
      ∀ k' : Nat, k' < w → inWorkerRange n w k' i → k' = k := by
  have hn : 0 < n := Nat.lt_of_le_of_lt (Nat.zero_le i) hi
  let k := (i * w + w - 1) / n
  -- Better witness: largest k < w such that (n * k) / w ≤ i; specifically k = ((i + 1) * w - 1) / n!
  -- Check: n * k ≤ (i + 1) * w - 1 < (i + 1) * w => (n * k) / w ≤ i
  -- And n * (k + 1) > (i + 1) * w - 1 => n * (k + 1) ≥ (i + 1) * w => (n * (k + 1)) / w ≥ i + 1 > i!
  refine ⟨k, ?_, ?_, ?_⟩
  · -- k < w
    have h1 : i * w + w - 1 < n * w := by
      have hle : i + 1 ≤ n := hi
      have hm : (i + 1) * w ≤ n * w := Nat.mul_le_mul_right w hle
      have hpos : 0 < (i + 1) * w := Nat.mul_pos (Nat.succ_pos i) hw
      have heq : (i + 1) * w = i * w + w := Nat.succ_mul i w
      omega
    have hdiv := Nat.div_lt_of_lt_mul h1
    exact hdiv
  · -- inWorkerRange n w k i
    unfold inWorkerRange workerFrom workerTo
    have heq : (i + 1) * w = i * w + w := Nat.succ_mul i w
    have hpos : 0 < i * w + w := by
      rw [← heq]
      exact Nat.mul_pos (Nat.succ_pos i) hw
    have hmul_le : n * k ≤ i * w + w - 1 := by
      have := Nat.mul_div_le (i * w + w - 1) n
      exact this
    have hlt_mul : n * k < (i + 1) * w := by omega
    have hfrom : (n * k) / w ≤ i := by
      have hdiv := Nat.div_lt_of_lt_mul (by rw [Nat.mul_comm]; exact hlt_mul)
      omega
    have hgt : i * w + w - 1 < n * (k + 1) := by
      have hrem : (i * w + w - 1) % n < n := Nat.mod_lt _ hn
      have hdivmod : n * k + (i * w + w - 1) % n = i * w + w - 1 := Nat.div_add_mod _ n
      rw [Nat.mul_add, Nat.mul_one]
      omega
    have hge : (i + 1) * w ≤ n * (k + 1) := by omega
    have hto : i < (n * (k + 1)) / w := by
      have hdiv := Nat.div_le_div_right (c := w) hge
      rw [Nat.mul_div_cancel _ hw] at hdiv
      omega
    exact ⟨hfrom, hto⟩
  · -- uniqueness
    intro k' _ hk'
    have hfrom : workerFrom n w k ≤ i := by
      have heq : (i + 1) * w = i * w + w := Nat.succ_mul i w
      have hpos : 0 < i * w + w := by rw [← heq]; exact Nat.mul_pos (Nat.succ_pos i) hw
      have hmul_le : n * k ≤ i * w + w - 1 := Nat.mul_div_le _ n
      have hlt_mul : n * k < (i + 1) * w := by omega
      have hdiv := Nat.div_lt_of_lt_mul (by rw [Nat.mul_comm]; exact hlt_mul)
      unfold workerFrom; omega
    have hto : i < workerTo n w k := by
      have heq : (i + 1) * w = i * w + w := Nat.succ_mul i w
      have hpos : 0 < i * w + w := by rw [← heq]; exact Nat.mul_pos (Nat.succ_pos i) hw
      have hrem : (i * w + w - 1) % n < n := Nat.mod_lt _ hn
      have hdivmod : n * k + (i * w + w - 1) % n = i * w + w - 1 := Nat.div_add_mod _ n
      have hge : (i + 1) * w ≤ n * (k + 1) := by rw [Nat.mul_add, Nat.mul_one]; omega
      have hdiv := Nat.div_le_div_right (c := w) hge
      rw [Nat.mul_div_cancel _ hw] at hdiv
      unfold workerTo; omega
    rcases Nat.lt_trichotomy k' k with hlt | heq | hgt
    · have hd := worker_partition_disjoint n w k' k hlt
      have := hk'.2
      omega
    · exact heq
    · have hd := worker_partition_disjoint n w k k' hgt
      have := hk'.1
      omega

/-- Write the pure kernel `scan` into indices owned by worker `k`, leaving all other indices untouched. -/
def applyWorkerRange {α : Type} (n w k : Nat) (scan : Nat → α) (buf : Nat → α) : Nat → α :=
  fun i => if workerFrom n w k ≤ i ∧ i < workerTo n w k then scan i else buf i

/-- Apply a list of worker completions in arbitrary schedule order `order`. -/
def applyWorkerSchedule {α : Type} (n w : Nat) (scan : Nat → α)
    (order : List Nat) (init : Nat → α) : Nat → α :=
  order.foldl (fun buf k => applyWorkerRange n w k scan buf) init

private theorem applyWorkerSchedule_eq_scan_of_mem {α : Type} (n w : Nat) (scan : Nat → α)
    (i : Nat) :
    ∀ (order : List Nat) (buf : Nat → α),
      (∃ k ∈ order, inWorkerRange n w k i) →
      applyWorkerSchedule n w scan order buf i = scan i
  | [], _, ⟨_, hmem, _⟩ => by cases hmem
  | k0 :: ks, buf, ⟨k, hmem, hrange⟩ => by
      simp only [applyWorkerSchedule, List.foldl_cons]
      cases hmem with
      | head =>
          -- Once `i` is written at step `k0`, every later worker either leaves `i` untouched or writes `scan i`.
          have hstep : applyWorkerRange n w k0 scan buf i = scan i := by
            unfold applyWorkerRange
            unfold inWorkerRange at hrange
            simp [hrange]
          have hpres : ∀ (rest : List Nat) (b : Nat → α),
              b i = scan i →
              List.foldl (fun acc m => applyWorkerRange n w m scan acc) b rest i = scan i := by
            intro rest
            induction rest with
            | nil => intro b hb; exact hb
            | cons m ms ih =>
                intro b hb
                simp only [List.foldl_cons]
                apply ih
                unfold applyWorkerRange
                split
                · rfl
                · exact hb
          exact hpres ks (applyWorkerRange n w k0 scan buf) hstep
      | tail _ htail =>
          exact applyWorkerSchedule_eq_scan_of_mem n w scan i ks
            (applyWorkerRange n w k0 scan buf) ⟨k, htail, hrange⟩

/-- **Theorem (ADR 0019 Parallel Completion-Order Determinism):**
For any population `n`, worker count `w > 0`, pure per-organism kernel `scan`, initial buffer `init`,
and ANY completion schedule `order` containing every worker `0..w-1` (in any order or permutation),
the final buffer agrees with `scan i` at EVERY organism index `i < n` — identically to single-thread execution. -/
theorem parallel_scan_order_invariant {α : Type} (n w : Nat) (hw : 0 < w)
    (scan : Nat → α) (init : Nat → α) (order : List Nat)
    (hcomplete : ∀ k : Nat, k < w → k ∈ order) :
    ∀ i : Nat, i < n → applyWorkerSchedule n w scan order init i = scan i := by
  intro i hi
  obtain ⟨k, hkw, hrange, _⟩ := worker_partition_cover_unique n w i hw hi
  exact applyWorkerSchedule_eq_scan_of_mem n w scan i order init ⟨k, hcomplete k hkw, hrange⟩

end

end Cqm.SocialFieldDeterminism
