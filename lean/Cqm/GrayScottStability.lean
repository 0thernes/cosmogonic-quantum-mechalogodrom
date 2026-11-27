module

/-!
# Gray-Scott 9-Point Karl Sims Laplacian & Discrete Fixed-Point Invariants

Formalizes the exact integer-scaled 9-point isotropic stencil used in
`ReactionDiffusionSystem.step()` (`src/sim/reaction-diffusion.ts`) and
`cqm_gray_scott_9pt_react_rgba_f32` (`zig/src/root.zig:2239`):
`lap = 0.2 * (W + E + N + S) + 0.05 * (NW + NE + SW + SE) - C`,
scaled by 20 into exact integers:
`20 * lap = 4 * (W + E + N + S) + (NW + NE + SW + SE) - 20 * C`.
-/

namespace Cqm.GrayScottStability

@[expose] public section

/-- Exact 20x integer-scaled 9-point Karl Sims discrete Laplacian stencil. -/
def karlSimsLap20 (c w e n s nw ne sw se : Int) : Int :=
  4 * (w + e + n + s) + (nw + ne + sw + se) - 20 * c

/-- **Theorem (Zero-Sum Conservation):**
Any spatially constant field has identically zero 9-point Laplacian. -/
theorem karl_sims_lap20_const_zero (c : Int) :
    karlSimsLap20 c c c c c c c c c = 0 := by
  unfold karlSimsLap20
  omega

/-- **Theorem (Discrete Maximum Principle / Stencil Bounds):**
If all 9 stencil cells lie in `[0, S]`, then `-20 * S ≤ 20 * lap ≤ 20 * S`. -/
theorem karl_sims_lap20_bounds (S c w e n s nw ne sw se : Int)
    (hc : 0 ≤ c ∧ c ≤ S) (hw : 0 ≤ w ∧ w ≤ S) (he : 0 ≤ e ∧ e ≤ S)
    (hn : 0 ≤ n ∧ n ≤ S) (hs : 0 ≤ s ∧ s ≤ S)
    (hnw : 0 ≤ nw ∧ nw ≤ S) (hne : 0 ≤ ne ∧ ne ≤ S)
    (hsw : 0 ≤ sw ∧ sw ≤ S) (hse : 0 ≤ se ∧ se ≤ S) :
    -20 * S ≤ karlSimsLap20 c w e n s nw ne sw se ∧
      karlSimsLap20 c w e n s nw ne sw se ≤ 20 * S := by
  unfold karlSimsLap20
  omega

/-- Exact unscaled algebraic reaction-diffusion RHS for `(u, v)` at a uniform state. -/
def grayScottUniformNext (u v du dv feed kill react dt : Int) : Int × Int :=
  let lapU := karlSimsLap20 u u u u u u u u u
  let lapV := karlSimsLap20 v v v v v v v v v
  let reaction := react * u * v * v
  let uNext := u + (du * lapU - reaction + feed * (1 - u)) * dt
  let vNext := v + (dv * lapV + reaction - (feed + kill) * v) * dt
  (uNext, vNext)

/-- **Theorem (Uniform Trivial Equilibrium):**
For ALL diffusion, feed, kill, reaction, and timestep parameters, `(u = 1, v = 0)`
is an exact fixed point of the Gray-Scott discrete update. -/
theorem gray_scott_uniform_fixed_point (du dv feed kill react dt : Int) :
    grayScottUniformNext 1 0 du dv feed kill react dt = (1, 0) := by
  unfold grayScottUniformNext karlSimsLap20
  simp

end

end Cqm.GrayScottStability
