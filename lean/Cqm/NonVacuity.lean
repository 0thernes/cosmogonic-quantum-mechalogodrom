module

public import Cqm.CatalyticInvariants
public import Cqm.CyclotomicExact
public import Cqm.GrayScottStability
public import Cqm.SocialFieldDeterminism
public import Cqm.EcologyConservation

/-!
# Concrete Non-Vacuity Witnesses

Rules out vacuous hypothesis bundles across every CQM Lean 4.35.0 module by
exhibiting concrete inhabited witnesses with explicit `0 ≠ 1` separation.
-/

namespace Cqm.NonVacuity

open Cqm.CatalyticInvariants
open Cqm.CyclotomicExact
open Cqm.GrayScottStability
open Cqm.SocialFieldDeterminism
open Cqm.EcologyConservation

@[expose] public section

/-- Concrete witness for bitwise XOR catalytic buffer folding (matches `zig/src/root.zig:2198`). -/
theorem nonvac_catalytic_xor_witness :
    let tau : List (BitVec 32) := [0xdeadbeef#32, 0xcafebabe#32, 0x12345678#32, 0x9abcdef0#32]
    let work : List (BitVec 32) := [0x11111111#32, 0x22222222#32, 0x33333333#32, 0x44444444#32]
    tau.length = work.length ∧
      catalyticXorFoldList tau work ≠ tau ∧
      catalyticXorFoldList (catalyticXorFoldList tau work) work = tau := by
  decide

/-- Concrete witness for `GF(2^8)` Frobenius byte-pair shear scrambling and exact restoration. -/
theorem nonvac_gf256_shear_witness :
    let fwd := gf256ShearForward 0xde#8 0xad#8 0x42#8
    fwd.1 ≠ 0xde#8 ∧
      fwd.2.2 = gf256FrobeniusSq 0x42#8 ∧
      gf256ShearReverse fwd.1 fwd.2.1 0x42#8 = (0xde#8, 0xad#8) := by
  decide

/-- Concrete witness for `prog5_x7` (`576 * 3^7 = 1,259,712`) with non-zero dirty catalysts. -/
theorem nonvac_prog5_x7_witness :
    prog5X7ExecInt 42 (-7) 11 3 = (42 + 576 * 3 ^ 7, -7, 11) := by
  rfl

/-- Concrete witness for `Z[zeta_8]` non-trivial multiplicative norm (`N(1+zeta_8) * N(1+zeta_8) = 4`). -/
theorem nonvac_cyc8_witness :
    let a : Cyc8 := { a0 := 1, a1 := 1, a2 := 0, a3 := 0 }
    cyc8Zero ≠ cyc8One ∧
      cyc8Norm a = 2 ∧
      cyc8Norm (cyc8Mul a a) = 4 := by
  decide

/-- Concrete witness for 10,000 organisms partitioned across 8 ADR-0019 worker cores. -/
theorem nonvac_social_partition_witness :
    0 < 8 ∧
      workerFrom 10000 8 0 = 0 ∧
      workerTo 10000 8 0 = 1250 ∧
      workerFrom 10000 8 7 = 8750 ∧
      workerTo 10000 8 7 = 10000 := by
  decide

/-- Concrete witness for Gray-Scott stencil bounds at scale `S = 1000`. -/
theorem nonvac_gray_scott_witness :
    karlSimsLap20 1000 1000 1000 1000 1000 1000 1000 1000 1000 = 0 ∧
      karlSimsLap20 0 1000 1000 1000 1000 1000 1000 1000 1000 = 20000 := by
  decide

/-- Concrete witness for strict lineage DAG acyclicity (`Nat` successor generation graph). -/
theorem nonvac_lineage_dag_witness :
    (∀ p c : Nat, c = p + 1 → p < c) ∧
      ¬ Ancestor (fun p c : Nat => c = p + 1) 0 0 := by
  refine ⟨fun p c h => by omega, ?_⟩
  exact lineage_dag_acyclic (fun p c : Nat => c = p + 1) (fun x => x) (fun p c h => by omega) 0

/-- Master conjunction bundling all concrete non-vacuity witnesses. -/
theorem nonvac_all_cqm_hypotheses :
    (let tau : List (BitVec 32) := [0xdeadbeef#32, 0xcafebabe#32, 0x12345678#32, 0x9abcdef0#32]
     let work : List (BitVec 32) := [0x11111111#32, 0x22222222#32, 0x33333333#32, 0x44444444#32]
     tau.length = work.length ∧
       catalyticXorFoldList tau work ≠ tau ∧
       catalyticXorFoldList (catalyticXorFoldList tau work) work = tau) ∧
    (let fwd := gf256ShearForward 0xde#8 0xad#8 0x42#8
     fwd.1 ≠ 0xde#8 ∧
       fwd.2.2 = gf256FrobeniusSq 0x42#8 ∧
       gf256ShearReverse fwd.1 fwd.2.1 0x42#8 = (0xde#8, 0xad#8)) ∧
    prog5X7ExecInt 42 (-7) 11 3 = (42 + 576 * 3 ^ 7, -7, 11) ∧
    (let a : Cyc8 := { a0 := 1, a1 := 1, a2 := 0, a3 := 0 }
     cyc8Zero ≠ cyc8One ∧ cyc8Norm a = 2 ∧ cyc8Norm (cyc8Mul a a) = 4) ∧
    (0 < 8 ∧ workerFrom 10000 8 0 = 0 ∧ workerTo 10000 8 0 = 1250 ∧
     workerFrom 10000 8 7 = 8750 ∧ workerTo 10000 8 7 = 10000) ∧
    (karlSimsLap20 1000 1000 1000 1000 1000 1000 1000 1000 1000 = 0 ∧
     karlSimsLap20 0 1000 1000 1000 1000 1000 1000 1000 1000 = 20000) ∧
    ((∀ p c : Nat, c = p + 1 → p < c) ∧
     ¬ Ancestor (fun p c : Nat => c = p + 1) 0 0) :=
  ⟨nonvac_catalytic_xor_witness,
   nonvac_gf256_shear_witness,
   nonvac_prog5_x7_witness,
   nonvac_cyc8_witness,
   nonvac_social_partition_witness,
   nonvac_gray_scott_witness,
   nonvac_lineage_dag_witness⟩

end

end Cqm.NonVacuity
