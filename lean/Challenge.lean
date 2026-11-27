module

public import Cqm

/-!
# Formal Challenge Statements for CQM Discrete Invariants

Self-contained propositions for external multi-kernel auditing (following the
Challenge / Solution separation convention). All proofs live in `Solution.lean`
and `Cqm.*`.
-/

namespace Cqm.Challenge

open Cqm.CatalyticInvariants
open Cqm.CyclotomicExact
open Cqm.GrayScottStability
open Cqm.SocialFieldDeterminism
open Cqm.EcologyConservation

@[expose] public section

def C1_BitVecXorCancel : Prop :=
  ∀ {n : Nat} (tau w : BitVec n), (tau ^^^ w) ^^^ w = tau

def C2_CatalyticXorListRestore : Prop :=
  ∀ {n : Nat} (tau work : List (BitVec n)),
    tau.length = work.length →
    catalyticXorFoldList (catalyticXorFoldList tau work) work = tau

def C3_CatalyticModShearRestore : Prop :=
  ∀ (tau shear m : Int), ((tau + shear) - shear) % m = tau % m

def C4_GF256FrobeniusLinear : Prop :=
  ∀ (u x : BitVec 8),
    gf256FrobeniusSq (u ^^^ x) = gf256FrobeniusSq u ^^^ gf256FrobeniusSq x

def C5_GF256ShearExtractAndRestore : Prop :=
  ∀ (u v x : BitVec 8),
    let fwd := gf256ShearForward u v x
    fwd.2.2 = gf256FrobeniusSq x ∧ gf256ShearReverse fwd.1 fwd.2.1 x = (u, v)

def C6_Prog5X7ExactAndClean : Prop :=
  ∀ (o u v x : Int), prog5X7ExecInt o u v x = (o + 576 * x ^ 7, u, v)

def C7_Cyc8RingAndRoot : Prop :=
  (∀ a : Cyc8, cyc8Mul cyc8One a = a) ∧
  (∀ a b : Cyc8, cyc8Mul a b = cyc8Mul b a) ∧
  (∀ a b c : Cyc8, cyc8Mul (cyc8Mul a b) c = cyc8Mul a (cyc8Mul b c)) ∧
  (∀ a b c : Cyc8, cyc8Mul a (cyc8Add b c) = cyc8Add (cyc8Mul a b) (cyc8Mul a c)) ∧
  cyc8Mul (cyc8Mul cyc8Zeta cyc8Zeta) (cyc8Mul cyc8Zeta cyc8Zeta) = cyc8Neg cyc8One

def C8_Cyc8NormMultiplicative : Prop :=
  (∀ a b : Cyc8, cyc8Conj (cyc8Mul a b) = cyc8Mul (cyc8Conj a) (cyc8Conj b)) ∧
  (∀ a b : Cyc8, cyc8Norm (cyc8Mul a b) = cyc8Norm a * cyc8Norm b) ∧
  cyc8Norm cyc8FundUnit = 1 ∧
  cyc8Norm cyc8Zeta = 1

def C9_GrayScottInvariants : Prop :=
  (∀ c : Int, karlSimsLap20 c c c c c c c c c = 0) ∧
  (∀ S c w e n s nw ne sw se : Int,
    (0 ≤ c ∧ c ≤ S) → (0 ≤ w ∧ w ≤ S) → (0 ≤ e ∧ e ≤ S) →
    (0 ≤ n ∧ n ≤ S) → (0 ≤ s ∧ s ≤ S) →
    (0 ≤ nw ∧ nw ≤ S) → (0 ≤ ne ∧ ne ≤ S) →
    (0 ≤ sw ∧ sw ≤ S) → (0 ≤ se ∧ se ≤ S) →
    -20 * S ≤ karlSimsLap20 c w e n s nw ne sw se ∧
      karlSimsLap20 c w e n s nw ne sw se ≤ 20 * S) ∧
  (∀ du dv feed kill react dt : Int,
    grayScottUniformNext 1 0 du dv feed kill react dt = (1, 0))

def C10_SocialFieldPartitionDeterminism : Prop :=
  (∀ n w k1 k2 : Nat, k1 < k2 → workerTo n w k1 ≤ workerFrom n w k2) ∧
  (∀ n w i : Nat, 0 < w → i < n →
    ∃ k : Nat, k < w ∧ inWorkerRange n w k i ∧
      ∀ k' : Nat, k' < w → inWorkerRange n w k' i → k' = k) ∧
  (∀ (α : Type) (n w : Nat), 0 < w →
    ∀ (scan : Nat → α) (init : Nat → α) (order : List Nat),
      (∀ k : Nat, k < w → k ∈ order) →
      ∀ i : Nat, i < n → applyWorkerSchedule n w scan order init i = scan i)

def C11_EcologyAndClampInvariants : Prop :=
  (∀ v lo hi : Int, lo ≤ hi → lo ≤ clampInt v lo hi ∧ clampInt v lo hi ≤ hi) ∧
  (∀ v lo hi : Int, lo ≤ hi → clampInt (clampInt v lo hi) lo hi = clampInt v lo hi) ∧
  (∀ eA eB delta : Int, (eA + delta) + (eB - delta) = eA + eB) ∧
  (∀ (Node : Type) (isParent : Node → Node → Prop) (gen : Node → Nat),
    (∀ p c, isParent p c → gen p < gen c) →
    ∀ x : Node, ¬ Ancestor isParent x x)

end

end Cqm.Challenge
