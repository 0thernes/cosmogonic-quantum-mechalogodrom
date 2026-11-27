module

import Solution

/-!
# Strict Axiom Allowlist Audit

Every exported theorem in `Cqm.Solution` and every non-vacuity witness in
`Cqm.NonVacuity` must depend ONLY on a subset of the three standard Lean 4 axioms
`[propext, Classical.choice, Quot.sound]`.
No `sorryAx`, no `Lean.ofReduceBool`, no `Lean.trustCompiler`, and no custom axioms.
-/

#print axioms Cqm.Solution.c1_bitvec_xor_cancel
#print axioms Cqm.Solution.c2_catalytic_xor_list_restore
#print axioms Cqm.Solution.c3_catalytic_mod_shear_restore
#print axioms Cqm.Solution.c4_gf256_frobenius_linear
#print axioms Cqm.Solution.c5_gf256_shear_extract_and_restore
#print axioms Cqm.Solution.c6_prog5_x7_exact_and_clean
#print axioms Cqm.Solution.c7_cyc8_ring_and_root
#print axioms Cqm.Solution.c8_cyc8_norm_multiplicative
#print axioms Cqm.Solution.c9_gray_scott_invariants
#print axioms Cqm.Solution.c10_social_field_partition_determinism
#print axioms Cqm.Solution.c11_ecology_and_clamp_invariants
#print axioms Cqm.Solution.prove_all_cqm_invariants
#print axioms Cqm.NonVacuity.nonvac_all_cqm_hypotheses
