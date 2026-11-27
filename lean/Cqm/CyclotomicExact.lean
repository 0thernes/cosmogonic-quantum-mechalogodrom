module

/-!
# Exact Cyclotomic Ring `Z[zeta_8] = Z[x] / (x^4 + 1)` Invariants

Formalizes `cqm_eshkol_cyclotomic8_mul` (`zig/src/root.zig:963-1028`,
Eshkol v1.3.6-evolve `core.cyclotomic` exact Clifford+T gate arithmetic):
- Commutative ring laws (`add`, `mul`, identity, associativity, commutativity, distributivity).
- Primitive 8th root of unity identity `zeta_8^4 = -1`.
- Galois conjugation homomorphism `conj(a * b) = conj(a) * conj(b)`.
- Multiplicativity of the exact integer algebraic field norm `N(a * b) = N(a) * N(b)`
  for all `a, b : Cyc8`.
- Exact unit norms `N(zeta_8) = 1`, `N(1 + zeta_8 - zeta_8^3) = 1`, and `N(1 + zeta_8) = 2`.
-/

namespace Cqm.CyclotomicExact

@[expose] public section

/-- Element `a0 + a1*zeta_8 + a2*zeta_8^2 + a3*zeta_8^3` of `Z[zeta_8]`. -/
structure Cyc8 where
  a0 : Int
  a1 : Int
  a2 : Int
  a3 : Int
  deriving Repr, DecidableEq

/-- Ring zero `0`. -/
def cyc8Zero : Cyc8 := { a0 := 0, a1 := 0, a2 := 0, a3 := 0 }

/-- Ring identity `1`. -/
def cyc8One : Cyc8 := { a0 := 1, a1 := 0, a2 := 0, a3 := 0 }

/-- Primitive 8th root of unity `zeta_8 = exp(i * pi / 4)`. -/
def cyc8Zeta : Cyc8 := { a0 := 0, a1 := 1, a2 := 0, a3 := 0 }

/-- Fundamental unit `1 + sqrt(2) = 1 + zeta_8 - zeta_8^3` in `Z[zeta_8]`. -/
def cyc8FundUnit : Cyc8 := { a0 := 1, a1 := 1, a2 := 0, a3 := -1 }

/-- Addition in `Z[zeta_8]`. -/
def cyc8Add (a b : Cyc8) : Cyc8 :=
  { a0 := a.a0 + b.a0
    a1 := a.a1 + b.a1
    a2 := a.a2 + b.a2
    a3 := a.a3 + b.a3 }

/-- Additive negation in `Z[zeta_8]`. -/
def cyc8Neg (a : Cyc8) : Cyc8 :=
  { a0 := -a.a0, a1 := -a.a1, a2 := -a.a2, a3 := -a.a3 }

/-- Exact multiplication in `Z[x] / (x^4 + 1)`, matching `cqm_eshkol_cyclotomic8_mul`. -/
def cyc8Mul (a b : Cyc8) : Cyc8 :=
  { a0 := a.a0 * b.a0 - a.a1 * b.a3 - a.a2 * b.a2 - a.a3 * b.a1
    a1 := a.a0 * b.a1 + a.a1 * b.a0 - a.a2 * b.a3 - a.a3 * b.a2
    a2 := a.a0 * b.a2 + a.a1 * b.a1 + a.a2 * b.a0 - a.a3 * b.a3
    a3 := a.a0 * b.a3 + a.a1 * b.a2 + a.a2 * b.a1 + a.a3 * b.a0 }

/-- Complex conjugation automorphism `zeta_8 ↦ zeta_8^{-1} = -zeta_8^3`. -/
def cyc8Conj (a : Cyc8) : Cyc8 :=
  { a0 := a.a0, a1 := -a.a3, a2 := -a.a2, a3 := -a.a1 }

/-- Exact algebraic field norm `N_{Q(zeta_8)/Q}(a) = A0^2 - 2*A1^2` matching `zig/src/root.zig:1007-1010`. -/
def cyc8Norm (a : Cyc8) : Int :=
  let bigA0 := a.a0 * a.a0 + a.a1 * a.a1 + a.a2 * a.a2 + a.a3 * a.a3
  let bigA1 := a.a0 * a.a1 - a.a0 * a.a3 + a.a1 * a.a2 + a.a2 * a.a3
  bigA0 * bigA0 - 2 * bigA1 * bigA1

theorem cyc8_one_mul (a : Cyc8) : cyc8Mul cyc8One a = a := by
  cases a
  unfold cyc8Mul cyc8One
  simp

theorem cyc8_mul_comm (a b : Cyc8) : cyc8Mul a b = cyc8Mul b a := by
  cases a; cases b
  unfold cyc8Mul
  congr 1 <;> grind

theorem cyc8_mul_assoc (a b c : Cyc8) :
    cyc8Mul (cyc8Mul a b) c = cyc8Mul a (cyc8Mul b c) := by
  cases a; cases b; cases c
  unfold cyc8Mul
  congr 1 <;> grind

theorem cyc8_mul_add (a b c : Cyc8) :
    cyc8Mul a (cyc8Add b c) = cyc8Add (cyc8Mul a b) (cyc8Mul a c) := by
  cases a; cases b; cases c
  unfold cyc8Mul cyc8Add
  congr 1 <;> grind

/-- `zeta_8^4 = -1` in `Z[zeta_8]`. -/
theorem cyc8_zeta_pow4 :
    cyc8Mul (cyc8Mul cyc8Zeta cyc8Zeta) (cyc8Mul cyc8Zeta cyc8Zeta) = cyc8Neg cyc8One := by
  rfl

/-- Complex conjugation is a ring homomorphism: `conj(a * b) = conj(a) * conj(b)`. -/
theorem cyc8_conj_mul (a b : Cyc8) :
    cyc8Conj (cyc8Mul a b) = cyc8Mul (cyc8Conj a) (cyc8Conj b) := by
  cases a; cases b
  unfold cyc8Conj cyc8Mul
  congr 1 <;> grind

/-- Equivalence between `a * conj(a)` projection and the explicit `bigA0^2 - 2*bigA1^2` formula
in `zig/src/root.zig:1007-1010`. -/
theorem cyc8_norm_eq_mul_conj (a : Cyc8) :
    let m := cyc8Mul a (cyc8Conj a)
    cyc8Norm a = m.a0 * m.a0 - 2 * m.a1 * m.a1 := by
  cases a
  unfold cyc8Norm cyc8Mul cyc8Conj
  dsimp only
  grind

/-- **Theorem (Multiplicativity of the Exact Cyclotomic Field Norm):**
For all `a, b : Cyc8`, `N(a * b) = N(a) * N(b)`. -/
theorem cyc8_norm_mul (a b : Cyc8) :
    cyc8Norm (cyc8Mul a b) = cyc8Norm a * cyc8Norm b := by
  cases a; cases b
  unfold cyc8Norm cyc8Mul
  dsimp only
  grind

/-- Fundamental unit `1 + sqrt(2) = 1 + zeta_8 - zeta_8^3` has exact norm `1`. -/
theorem cyc8_fundamental_unit_norm : cyc8Norm cyc8FundUnit = 1 := by rfl

/-- `zeta_8` has exact norm `1`. -/
theorem cyc8_zeta_norm : cyc8Norm cyc8Zeta = 1 := by rfl

/-- `1 + zeta_8` has exact norm `2` (matching `tests/zig-bridge.test.ts:230-231`). -/
theorem cyc8_one_plus_zeta_norm :
    cyc8Norm { a0 := 1, a1 := 1, a2 := 0, a3 := 0 } = 2 := by rfl

end

end Cqm.CyclotomicExact
