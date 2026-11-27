module

/-!
# CQM Catalytic Register & Reversible Workspace Invariants

Zero-Mathlib Lean 4.35.0 formalization of the discrete catalytic primitives
implemented in `zig/src/root.zig` and `src/math/catalytic-register.ts`:

1. Bitwise XOR self-cancellation and arbitrary-length reversible buffer folding
   (`cqm_catalytic_xor_arena_fold`).
2. Modular additive shear restoration.
3. Exact bit-level formalization of `gf256FrobeniusSq` (`zig/src/root.zig:1651`)
   over `GF(2^8) = F_2[z]/(z^8 + z^4 + z^3 + z + 1)`, its `F_2`-linearity
   `(u ^^^ x)^2 = u^2 ^^^ x^2`, dirty-catalyst cancellation, and exact
   forward/reverse restoration (`cqm_catalytic_xor_arena_step`).
4. Literal 5-access Pascal-row shear loop `prog5_x7` (`D_5 = 576`, matching
   `cqm_catalytic_pass3_shear(t=5)` and `cqm_catalytic_prog5_x7_stream`) over
   all `o u v x : Int`, proving exact output `o + 576 * x^7` and exact dirty
   register restoration `(u, v)`.
-/

namespace Cqm.CatalyticInvariants

@[expose] public section

/-- Single-word bitwise XOR self-cancellation: `(tau ^^^ w) ^^^ w = tau`. -/
theorem bitvec_xor_self_cancel {n : Nat} (tau w : BitVec n) :
    (tau ^^^ w) ^^^ w = tau := by
  ext i
  simp

/-- In-place XOR workspace fold over a list of `n`-bit words. -/
def catalyticXorFoldList {n : Nat} (tau work : List (BitVec n)) : List (BitVec n) :=
  List.zipWith (· ^^^ ·) tau work

/-- Applying the XOR fold twice restores every borrowed word bit-for-bit. -/
theorem catalytic_xor_list_restore {n : Nat} :
    ∀ (tau work : List (BitVec n)),
      tau.length = work.length →
      catalyticXorFoldList (catalyticXorFoldList tau work) work = tau
  | [], [], _ => rfl
  | t :: ts, w :: ws, hlen => by
      simp only [List.length_cons, Nat.add_right_cancel_iff] at hlen
      simp only [catalyticXorFoldList, List.zipWith_cons_cons, bitvec_xor_self_cancel]
      exact congrArg (t :: ·) (catalytic_xor_list_restore ts ws hlen)

/-- Modular additive shear restoration modulo any integer `m`. -/
theorem catalytic_mod_shear_restore (tau shear m : Int) :
    ((tau + shear) - shear) % m = tau % m := by
  have h : (tau + shear) - shear = tau := by omega
  rw [h]

/-- One iteration of the carryless-multiply-and-reduce loop in `gf256FrobeniusSq`
(`zig/src/root.zig:1656-1662`, polynomial `z^8 + z^4 + z^3 + z + 1`, `0x1b`). -/
def gf256Step (a b prod : BitVec 8) : BitVec 8 × BitVec 8 × BitVec 8 :=
  let prod' := if b.getLsbD 0 then prod ^^^ a else prod
  let hi := a.getLsbD 7
  let a' := if hi then (a <<< 1) ^^^ 0x1b#8 else a <<< 1
  let b' := b >>> 1
  (a', b', prod')

/-- Run `k` steps of the `GF(2^8)` shift-and-add loop. -/
def gf256Loop : Nat → BitVec 8 → BitVec 8 → BitVec 8 → BitVec 8
  | 0, _, _, prod => prod
  | k + 1, a, b, prod =>
      let (a', b', prod') := gf256Step a b prod
      gf256Loop k a' b' prod'

/-- Exact bit-for-bit model of `gf256FrobeniusSq` from `zig/src/root.zig:1651`. -/
def gf256FrobeniusSq (a : BitVec 8) : BitVec 8 :=
  gf256Loop 8 a a 0#8

private theorem bitvec_xor_interleave (a b c d : BitVec 8) :
    (a ^^^ b) ^^^ (c ^^^ d) = (a ^^^ c) ^^^ (b ^^^ d) := by
  ext i
  simp [Bool.xor_left_comm]

private theorem foldr_xor_zip :
    ∀ (xs ys : List (BitVec 8)), xs.length = ys.length →
      (List.zipWith (· ^^^ ·) xs ys).foldr (· ^^^ ·) 0#8 =
        (xs.foldr (· ^^^ ·) 0#8) ^^^ (ys.foldr (· ^^^ ·) 0#8)
  | [], [], _ => rfl
  | x :: xs, y :: ys, h => by
      simp only [List.length_cons, Nat.add_right_cancel_iff] at h
      simp only [List.zipWith_cons_cons, List.foldr_cons]
      rw [foldr_xor_zip xs ys h, bitvec_xor_interleave]

/-- Closed-form `F_2`-linear basis expansion of `a ↦ a^2` in `GF(2^8)`. -/
def gf256SqTerms (a : BitVec 8) : List (BitVec 8) :=
  [ if a.getLsbD 0 then 0x01#8 else 0#8,
    if a.getLsbD 1 then 0x04#8 else 0#8,
    if a.getLsbD 2 then 0x10#8 else 0#8,
    if a.getLsbD 3 then 0x40#8 else 0#8,
    if a.getLsbD 4 then 0x1b#8 else 0#8,
    if a.getLsbD 5 then 0x6c#8 else 0#8,
    if a.getLsbD 6 then 0xab#8 else 0#8,
    if a.getLsbD 7 then 0x9a#8 else 0#8 ]

def gf256SqLinear (a : BitVec 8) : BitVec 8 :=
  (gf256SqTerms a).foldr (· ^^^ ·) 0#8

private theorem gf256FrobeniusSq_eq_linear_all :
    ∀ a : BitVec 8, gf256FrobeniusSq a = gf256SqLinear a := by
  decide

private theorem xor_ite_const (b1 b2 : Bool) (c : BitVec 8) :
    (if (b1 ^^ b2) then c else 0#8) =
      (if b1 then c else 0#8) ^^^ (if b2 then c else 0#8) := by
  cases b1 <;> cases b2 <;> simp

private theorem gf256SqLinear_xor (u x : BitVec 8) :
    gf256SqLinear (u ^^^ x) = gf256SqLinear u ^^^ gf256SqLinear x := by
  have hzip : gf256SqTerms (u ^^^ x) =
      List.zipWith (· ^^^ ·) (gf256SqTerms u) (gf256SqTerms x) := by
    unfold gf256SqTerms
    simp only [List.zipWith_cons_cons, List.zipWith_nil_left, BitVec.getLsbD_xor, xor_ite_const]
  unfold gf256SqLinear
  rw [hzip]
  exact foldr_xor_zip (gf256SqTerms u) (gf256SqTerms x) rfl

/-- **Theorem (GF(2^8) Frobenius Linearity):**
`gf256FrobeniusSq (u ^^^ x) = gf256FrobeniusSq u ^^^ gf256FrobeniusSq x` for all `u, x : BitVec 8`. -/
theorem gf256FrobeniusSq_xor (u x : BitVec 8) :
    gf256FrobeniusSq (u ^^^ x) = gf256FrobeniusSq u ^^^ gf256FrobeniusSq x := by
  rw [gf256FrobeniusSq_eq_linear_all, gf256FrobeniusSq_eq_linear_all,
      gf256FrobeniusSq_eq_linear_all]
  exact gf256SqLinear_xor u x

/-- Forward catalytic byte-pair shear matching `cqm_catalytic_xor_arena_step` (`zig/src/root.zig:1709-1721`). -/
def gf256ShearForward (u v x : BitVec 8) : BitVec 8 × BitVec 8 × BitVec 8 :=
  let vPre := v ^^^ gf256FrobeniusSq u
  let uNew := u ^^^ x
  let vNew := vPre ^^^ gf256FrobeniusSq uNew
  let extracted := vNew ^^^ (vPre ^^^ gf256FrobeniusSq u)
  (uNew, vNew, extracted)

/-- Reverse catalytic byte-pair uncompute matching `cqm_catalytic_xor_arena_step` (`zig/src/root.zig:1743-1750`). -/
def gf256ShearReverse (uCur vCur x : BitVec 8) : BitVec 8 × BitVec 8 :=
  let vMid := vCur ^^^ gf256FrobeniusSq uCur
  let uPrev := uCur ^^^ x
  let vPrev := vMid ^^^ gf256FrobeniusSq uPrev
  (uPrev, vPrev)

/-- **Theorem (Dirty-Catalyst Independence):**
For ALL dirty bytes `(u, v)` and input byte `x`, the extracted value equals `x^2` in `GF(2^8)`. -/
theorem gf256_shear_extract_invariant (u v x : BitVec 8) :
    (gf256ShearForward u v x).2.2 = gf256FrobeniusSq x := by
  unfold gf256ShearForward
  dsimp only
  rw [gf256FrobeniusSq_xor]
  ext i
  simp [Bool.xor_comm, Bool.xor_left_comm]

/-- **Theorem (Exact Byte-Pair Restoration):**
For ALL dirty bytes `(u, v)` and input byte `x`, forward shear followed by reverse uncompute restores `(u, v)` bit-for-bit. -/
theorem gf256_shear_roundtrip_restore (u v x : BitVec 8) :
    let fwd := gf256ShearForward u v x
    gf256ShearReverse fwd.1 fwd.2.1 x = (u, v) := by
  unfold gf256ShearForward gf256ShearReverse
  dsimp only
  apply Prod.ext
  · exact bitvec_xor_self_cancel u x
  · rw [bitvec_xor_self_cancel u x]
    ext i
    simp [Bool.xor_comm, Bool.xor_left_comm]

/-- Literal 5-access Pascal-row shear loop `prog5_x7` over `Int` (unscaled by `D_5 = 576`),
matching `PROG5_STEPS` in `zig/src/root.zig:1489-1495` and `src/math/catalytic-register.ts:407-466`. -/
def prog5X7ExecInt (o u v x : Int) : Int × Int × Int :=
  -- Step 1: alpha = 1, q_next = -1
  let d1 := -1567 * u ^ 7 - 5292 * u ^ 5 * v - 7245 * u ^ 3 * v ^ 2 - 3570 * u * v ^ 3
  let o1 := o + d1
  let v1a := v - (-1) * u ^ 2
  let u1 := u + 1 * x
  let v1 := v1a + (-1) * u1 ^ 2
  -- Step 2: alpha = 1, q_next = 3
  let d2 := -73006 * u1 ^ 7 + 92358 * u1 ^ 5 * v1 - 29610 * u1 ^ 3 * v1 ^ 2 + 9730 * u1 * v1 ^ 3
  let o2 := o1 + d2
  let v2a := v1 - 3 * u1 ^ 2
  let u2 := u1 + 1 * x
  let v2 := v2a + 3 * u2 ^ 2
  -- Step 3: alpha = 1, q_next = -3
  let d3 := -174132 * u2 ^ 5 * v2 - 12320 * u2 * v2 ^ 3
  let o3 := o2 + d3
  let v3a := v2 - (-3) * u2 ^ 2
  let u3 := u2 + 1 * x
  let v3 := v3a + (-3) * u3 ^ 2
  -- Step 4: alpha = 1, q_next = 1
  let d4 := 73006 * u3 ^ 7 + 92358 * u3 ^ 5 * v3 + 29610 * u3 ^ 3 * v3 ^ 2 + 9730 * u3 * v3 ^ 3
  let o4 := o3 + d4
  let v4a := v3 - 1 * u3 ^ 2
  let u4 := u3 + 1 * x
  let v4 := v4a + 1 * u4 ^ 2
  -- Step 5: alpha = -4, q_next = 0
  let d5 := 1567 * u4 ^ 7 - 5292 * u4 ^ 5 * v4 + 7245 * u4 ^ 3 * v4 ^ 2 - 3570 * u4 * v4 ^ 3
  let o5 := o4 + d5
  let u5 := u4 + (-4) * x
  (o5, u5, v4)

/-- **Theorem (3-Register Passive `prog5_x7` Algebraic Soundness & Restoration):**
For ALL dirty integer register states `(o, u, v)` and ALL inputs `x : Int`,
`prog5X7ExecInt o u v x = (o + 576 * x ^ 7, u, v)`. -/
theorem prog5_x7_exact_and_clean (o u v x : Int) :
    prog5X7ExecInt o u v x = (o + 576 * x ^ 7, u, v) := by
  unfold prog5X7ExecInt
  dsimp only
  refine Prod.ext ?_ (Prod.ext ?_ ?_)
  · grind
  · grind
  · grind

end

end Cqm.CatalyticInvariants
