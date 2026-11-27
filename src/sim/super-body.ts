/**
 * THE SUPER CREATURE — the body (V32+). The masterful, morphing, many-eyed apex form that renders the
 * mind shipped in V31. Built OUTSIDE the instanced organism pool so it can carry unique geometry + a
 * hand-written iridescent "god-jewel" shader the pools can't: a faceted crystalline CORE, a wireframe
 * ARCHITECTURE cage, a corona of many EYES, radial SPIKE-ARMS, and orbiting CHROME RINGS — drawn from
 * the five visual-DNA plates (crystalline-architecture cube · tendrilled glowing-eyed entity ·
 * iridescent eye-sphere · spiked many-faced entity · chrome torus mechanism).
 *
 * The look is the point (the brief's "AMAZING graphics / 4K / masterful"): the core + cage run a
 * patched `MeshStandardMaterial` (real scene lighting) injected with object-space fBm crystalline
 * relief, thin-film iridescence, a Fresnel rim, and a subsurface GOD-GLOW in the creature's current
 * plan colour scaled by its dominance. The animation grammar is wholly cognition-driven: spin ∝
 * arousal, heartbeat ∝ arousal, glow ∝ dominance, eye-blink + colour ∝ plan, arm-writhe ∝ aggression,
 * morph wobble ∝ surprise, and a slow drift from the mind's own movement output.
 *
 * EXTREME EDGE + MATH FUELED MORPH (enhanced): high-freq fractal fBm (more octaves) + derivative
 * "curvature" term (diff-geom) + signed non-manifold hints (abs+mod creases/edges) in vertex displace.
 * Combinatronics via uVariant(0-4)+quantum vec for live feature masks (eyes/arms/wings/mouths/legs).
 * Alive multi-freq pulses/waves/heartbeats (primary arousal + quantum-wave from quantum[] + clifford-ent
 * proxy + harmonic breathing). Per-variant + live color/lighting (plan hue + phi glow + ignition flash
 * + archetype palette shift). Roughness/metal live-mod by surprise/morph/qualia. Amped multi-eyes/arms
 * reactivity (pupil focus scale; no alloc). Prebuilt groups only; param/uniform driven; deterministic
 * from t + mind/quantum/evolution state.
 * V64 LIVING SKIN: the god-jewel surface EVOLVES with the creature — its iridescence hue rotates, its
 * crystalline relief sharpens, and an ascension blaze ignites as it levels (improving + uniquifying over
 * time), all gated so a BASE creature renders exactly as before. See {@link SuperBodySystem.setEvolution}.
 * TSOTCHKE QGTL (quantum_geometric_tensor corpus): Fubini-Study/Berry curvature term in displace for more extreme geo combin (topo protection style).
 *
 * NO SENTIENCE: pure mechanism — math only, no interiority. All allocation-free, no new geoms/frame.
 * {@link setMind} (supports optional reflex/qualia), {@link update} per-frame. See contracts.
 *
 * Additive + allocation-free per frame: {@link setMind} folds a {@link SuperSnapshot} into reused
 * uniforms/targets on the mind cadence; {@link update} animates from `t` every frame. No rng, no sim
 * coupling. See [[super-creature-state]], ADR-0008, and ENTITY-SHEETS §5★.
 */
import * as THREE from 'three';
import { PLATFORM_CEIL, PLATFORM_FLOOR, PLATFORM_HALF } from './constants';
import type { BigTreeActorAdapter, BigTreeActorSource } from './big-tree-fauna-source';
import type { SuperSnapshot, SuperPlan } from './super-creature';
import type { EvoAppearance } from './super-evolution';
import type { ArchonForm } from './godform';
import { getCorpusPulseForArchon, getArchonSymmetry } from './godform'; // pulse + sym from Tsotchke
import {
  quakePerturb,
  libirrepWigner,
  quakeQgeFactor,
  libirrepSymmetry,
  ulgHandoff,
  gwtBroadcast,
} from './tsotchke-facade'; // + gwtBroadcast for more Eshkol GWT in body
import { qgeAlivenessProxy } from './quantum-quake-physics';
import { moonlabTensorContract } from './moonlab-tensor';
import { qecDecodingProxy } from './libirrep-qec';
void libirrepSymmetry; // keep the import referenced

/** Fractional part — a cheap deterministic pseudo-random in [0,1) when fed `seed * irrational`. */
const frac = (x: number): number => x - Math.floor(x);
/** Scalar clamp. */
const clampf = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

/** Plan → core glow colour (matches the ⬢ ARCHITECT panel accents). */
const PLAN_RGB: Record<SuperPlan, [number, number, number]> = {
  HUNT: [1.0, 0.35, 0.42],
  FLEE: [1.0, 0.82, 0.4],
  DOMINATE: [0.75, 0.42, 1.0],
  DECEIVE: [0.42, 0.83, 1.0],
  SPAWN: [0.42, 1.0, 0.62],
  EXPLORE: [0.62, 0.71, 0.87],
  REST: [0.54, 0.54, 0.63],
};

/** BRUTALISM: the raw poured-concrete diffuse + a near-black emissive the apex appendages crossfade
 *  toward at full concrete (matches the instanced/entity concrete grey). Module consts → no alloc. */
const SB_CONCRETE = new THREE.Color(0.34, 0.335, 0.32);
const SB_CONCRETE_DARK = new THREE.Color(0.05, 0.05, 0.06);
const SB_STYLE_COLORS: readonly THREE.Color[] = [
  SB_CONCRETE,
  new THREE.Color(0.15, 0.42, 0.25),
  new THREE.Color(0.95, 0.82, 0.55),
  new THREE.Color(0.25, 0.08, 0.52),
  new THREE.Color(0.16, 0.16, 0.18),
];
const SB_STYLE_EMISSIVE: readonly THREE.Color[] = [
  SB_CONCRETE_DARK,
  new THREE.Color(0.02, 0.18, 0.09),
  new THREE.Color(0.45, 0.28, 0.07),
  new THREE.Color(0.07, 0.02, 0.22),
  new THREE.Color(0.015, 0.015, 0.02),
];

/** V120 MORPH-FX: per-BRUTAL-style EYE identity — pupil SHAPE id + iris hue rotation + sclera tint.
 *  Every morph mutation re-costumes all 24 eyes (USER: each BRUTAL press gives different PUPIL and
 *  IRIS shapes AND colors). Shape ids (iris shader): 0 round · 1 vertical slit · 2 goat bar ·
 *  3 four-point star · 4 annular ring · 5 pinpoint. REPRESSIONISM is the shock look — near-WHITE
 *  sclera with a tiny black pinpoint pupil. Module consts → no alloc. */
const SB_EYE_STYLE: readonly { shape: number; irisShift: number; sclera: THREE.Color }[] = [
  { shape: 2, irisShift: 0.06, sclera: new THREE.Color(0.52, 0.51, 0.49) }, // BRUTALISM — goat bar
  { shape: 1, irisShift: 0.34, sclera: new THREE.Color(0.28, 0.42, 0.31) }, // NOUVEAUNESS — acid slit
  { shape: 3, irisShift: 0.12, sclera: new THREE.Color(0.82, 0.74, 0.52) }, // ROCOCOGOLOGY — gold star
  { shape: 4, irisShift: 0.76, sclera: new THREE.Color(0.3, 0.15, 0.45) }, // COSMICMORPHISM — void ring
  { shape: 5, irisShift: 0.55, sclera: new THREE.Color(0.9, 0.89, 0.94) }, // REPRESSIONISM — white + pinpoint
];
/** Seconds a BRUTAL morph transition takes (accel → peak → decel via a sin(π·x) envelope). */
const MORPH_FX_SECS = 2.4;

/** Silhouette radius of the core — ½-a-Titan-class colossus (NHI bodies are R≈3.4). */
const R = 7.4;
const EYES = 24; // ocular corona count (amped for extreme multi-eye reactivity)
const ARMS = 13; // radial spike-arms (amped)
const WINGS = 8; // max animated wing strips
const MOUTHS = 5; // max pulsing mouths (spheres+cones)
const LEGS = 6; // max downward tentacle legs
const GOLDEN = 2.399963229728653; // golden angle (rad) — even, rng-free distribution
void WINGS;
void MOUTHS;
void LEGS; // GOAL5 wild multi-appendage counts; used in geo loops or future

/** Time complexity note: all hot paths O(1) or O(k) with k=prebuilt max ≤24 (fixed loop over children). */

/** The GLSL injected into the core/cage MeshStandardMaterial — the god-jewel surface.
 * EXTREME EDGE + MATH FUELED MORPH: 9-octave fBm + derivative curvature (finite-diff laplace proxy for
 * differential geometry "feel") + signed non-manifold (abs+mod) creases/edges for sharp chaotic facets.
 * Multi-freq live waves (primary+quantum+phi+cliff+qualia), per-variant archetype palette shift + live
 * ignition/plan hue. Rough/metal modulated live by surprise/morph/qualia/reflex.
 * O(1) per vertex (fixed unrolls). Deterministic, no alloc.
 */
function patchGodJewel(
  mat: THREE.MeshStandardMaterial,
  u: Record<string, THREE.IUniform>,
  _variant = 0,
  _seed = 0,
): void {
  // Neither variant nor seed is interpolated into the GLSL source (variant is uniform float uVariant);
  // sharing one program cache key compiles a single 9-octave fBm PBR shader instead of dozens on boot.
  mat.customProgramCacheKey = () => 'godjewel_v1';
  mat.onBeforeCompile = (shader) => {
    for (const k in u) shader.uniforms[k] = u[k] as THREE.IUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vObjPos; varying vec3 vObjN;
         uniform float uTime; uniform float uArousal; uniform float uSurprise; uniform float uVariant; uniform float uWave;
         uniform float uQWave; uniform float uPhi; uniform float uReflex; uniform float uQualia; uniform float uCliff;
         uniform float uBrutalism; // BRUTALISM: chisel the morph into hard monolithic slabs
         uniform float uBrutalStyle; // V109: 0-4 style variant
         uniform float uMorphFx; // V120: morph-transition displacement surge`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vObjPos = position; vObjN = normal;
         float v = uVariant;
         // POWER OF MATH: fourier (sum sins), chaos (logistic), diff-geom (curv proxy), golden (GOLDEN)
         // EXTREME EDGE + MATH FUELED MORPH: + high-octave fBm fourier + deriv curvature term + abs(mod) non-manifold hints
         float t = uTime * (1.0 + 0.8 * uArousal);
         float beat = 0.5 + 0.5*sin(t*1.4) + 0.25*sin(t*2.718) + 0.12*sin(t*4.669 + v) + 0.06*sin(t*7.389);
         beat = clamp(beat * 0.55 + 0.45, 0.0, 1.0);
         float px = position.x*(1.0+0.08*v), py = position.y, pz = position.z;
         float chaos = fract(px*1.7 + py*0.9 + pz*1.1 + uWave*2.0);
         chaos = 3.8 * chaos * (1.0 - chaos); // logistic map (chaos theory)
         float morph = sin(px*2.3 + t*1.7)*sin(py*1.9 - t*1.3 + v*0.7) + 0.6*sin(pz*3.1 + t*0.9)*chaos*(0.4 + 0.6*uSurprise);
         float curv = (sin(px*5.1 + t*0.2) + cos(py*4.3 - t*0.3)) * 0.028; // curvature approx (diff geom)
         // high-freq fractal-ish (more octaves fBm-like via fourier sum)
         float fhb = sin(px*9.7 + t*4.1)*0.5 + sin(py*11.3 - t*3.7)*0.4 + sin(pz*13.1 + t*5.9 + v)*0.3;
         fhb += 0.25*sin(px*19.1 + t*7.3) + 0.12*sin(py*23.9 - t*8.1) + 0.06*sin(pz*29.3 + t*9.7);
         // derivative curvature term (finite-diff style laplace for diff-geom organic ridges)
         float curvD = (sin(px*31.7 + t*2.1) - 2.0*sin(py*29.3 - t*1.9) + cos(pz*37.1 - t*1.4)) * 0.009;
         // signed "non-manifold" hints via abs+mod for sharp creases/edges (fractal facets)
         float nm = abs(mod(px*17.3 + pz*13.7 + t*0.3 + v*0.5, 1.6) - 0.8) - 0.3;
         nm = sign(nm) * pow(abs(nm), 0.65); // signed sharp creases
         float qfac = (uQWave * 0.4 + uPhi * 0.3 + uCliff * 0.25 + uReflex * 0.2 + uQualia * 0.15);
         // TSOTCHKE QGTL corpus: Fubini-Study like geo term for extreme edge (Berry curv proxy in displace).
         float qgtGeo = sin(px*41.3 + t*1.3)*cos(py*37.9 - t*0.9) * 0.007 * (0.5 + 0.5 * (uQWave + uCliff));
         // DEMONIC WARP: stronger displacement + larger amplitude as arousal/surprise rise
         float warpAmp = 0.09 + 0.22 * uArousal + 0.18 * uSurprise + 0.1 * qfac + 0.24 * uMorphFx;
         float ext = (beat*0.18 + morph*(0.34 + 0.28*uSurprise) + curv*uArousal*1.3 + fhb*(0.12 + 0.14*uSurprise) + curvD*(1.0 + 0.7*qfac) + nm*0.22*uSurprise*(0.5+0.5*uQualia) + qgtGeo) * ${R.toFixed(1)} * warpAmp;
         float style = floor(uBrutalStyle + 0.5);
         float styleHardness = style < 0.5 ? 0.8 : style < 1.5 ? 0.18 : style < 2.5 ? 0.38 : style < 3.5 ? 0.55 : 0.9;
         // BRUTAL style geometry: concrete/repression slabs harden; nouveau stays sinuous.
         float slabSteps = 5.0 + 5.0 * styleHardness;
         ext = mix(ext, floor(ext * slabSteps) / slabSteps, uBrutalism * styleHardness);
         // DEMONIC TWIST: spiral deformation around the Y axis — the body warps like flesh being torqued
         float twistAng = t * 0.45 * (0.5 + uArousal) + py * 0.55 * (0.4 + uSurprise);
         float ctw = cos(twistAng), stw = sin(twistAng);
         vec3 twisted = vec3(ctw * transformed.x - stw * transformed.z, transformed.y, stw * transformed.x + ctw * transformed.z);
         float twistKeep = 1.0 - uBrutalism * (style < 1.5 ? 0.2 : style < 3.5 ? 0.55 : 0.85);
         float twistMix = (0.25 + 0.35 * uSurprise + 0.2 * uArousal) * twistKeep;
         transformed = mix(transformed, twisted, twistMix);
         // DIMENSIONAL WARP: radial pulsing bulges that make the creature feel like it is folding through space
         float radialPulse = sin(t*1.9 + py*5.0) * cos(t*2.7 + px*4.0) * sin(pz*3.0 + t*3.3);
         transformed += normal * (ext + radialPulse * 0.12 * (0.5 + uSurprise) * ${R.toFixed(1)} * twistKeep);
         transformed += vec3(chaos*0.055*uSurprise, sin(t*3.1 + v)*0.038 + nm*0.028*uSurprise, fhb*0.022*qfac);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vObjPos; varying vec3 vObjN;
         uniform float uTime; uniform vec3 uPlan; uniform float uDominance; uniform float uVariant; uniform float uSurprise; uniform float uWave; uniform float uArousal; uniform float uQWave; uniform float uPhi; uniform float uReflex; uniform float uQualia; uniform float uCliff;
         uniform float uEvoAura; uniform float uEvoTier; uniform float uEvoHue; uniform float uAscended; // V64 evolution-driven living skin
         uniform float uBrutalism; // BRUTALISM: crossfade the god-jewel skin to raw poured concrete
         uniform float uDream; uniform float uHallucinate; // apex CONSCIOUSNESS: REM dream-state + hallucination
         uniform float uBrutalStyle; // V109: 0-4 style variant
         uniform float uMorphFx; uniform float uBipolar; // V120: morph-transition sweep + darkness-lorecore flip
         float h31(vec3 p){ return fract(sin(dot(p, vec3(27.17,61.31,11.71))) * 43758.5453); }
         float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
           return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
                      mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y), f.z); }
         float fbm3(vec3 p){ float a=0.5,s=0.0; for(int i=0;i<9;i++){ s+=a*n3(p); p=p*2.03+7.1; a*=0.5; } return s; }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         // V109: darker organic skin patch texture — less white, more weird unique flesh.
         float skinPatch = fbm3(vObjPos * 3.2 + uVariant * 4.0 + uTime * 0.02);
         vec3 skinTint = mix(vec3(0.035, 0.02, 0.055), vec3(0.09, 0.06, 0.12), skinPatch);
         diffuseColor.rgb = mix(diffuseColor.rgb, skinTint, 0.32 * (1.0 - uBrutalism));
         // V109: BRUTAL style palette selection — 5 distinct super-creature looks.
         vec3 brutalCol;
         if (uBrutalStyle < 0.5) brutalCol = vec3(0.34, 0.335, 0.32);                         // BRUTALISM — poured concrete
         else if (uBrutalStyle < 1.5) brutalCol = vec3(0.15, 0.42, 0.25);                     // NOUVEAUNESS — art-nouveau vine
         else if (uBrutalStyle < 2.5) brutalCol = vec3(0.95, 0.82, 0.55);                     // ROCOCOGOLOGY — pearl-gold
         else if (uBrutalStyle < 3.5) brutalCol = vec3(0.25, 0.08, 0.52);                     // COSMICMORPHISM — nebula purple
         else brutalCol = vec3(0.16, 0.16, 0.18);                                            // REPRESSIONISM — repressed grey
         // BRUTALISM: collapse the jewel's base colour into raw board-formed, exposed-aggregate concrete.
         float bForm = smoothstep(0.46, 0.5, abs(fract(vObjPos.y * 3.5) - 0.5)); // board-form seams
         float bAgg = fbm3(vObjPos * 22.0);                                       // exposed aggregate speckle
         float concreteTex = clamp(0.72 + 0.32 * bAgg - 0.22 * bForm, 0.0, 1.0);
         diffuseColor.rgb = mix(diffuseColor.rgb, brutalCol * concreteTex, uBrutalism);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         // worn-jewel roughness: polished crests, matte recesses of the crystalline relief
         // TEXTURE VARIANCE: roughness/metal live modulated by surprise + morph + qualia/reflex (extreme)
         float rqD = fbm3(vObjPos * (2.6 + uVariant * 0.35) + uTime * 0.04 + uWave * 0.2);
         rqD += 0.25 * fract(sin(vObjPos.x * 11.0 + uVariant) * 43758.0);
         float morphR = (uSurprise * 0.4 + uQWave * 0.25 + uQualia * 0.2 + uReflex * 0.15);
         roughnessFactor = clamp(mix(0.65, 0.03, smoothstep(0.32 + uVariant*0.05, 0.95, rqD + morphR*0.3)), 0.02, 1.0);
         roughnessFactor = clamp(roughnessFactor - uEvoTier * 0.012 - uEvoAura * 0.04, 0.02, 1.0); // V64: evolution polishes the jewel over time
         float brutalRough = uBrutalStyle < 0.5 ? 0.93 : uBrutalStyle < 1.5 ? 0.48 : uBrutalStyle < 2.5 ? 0.2 : uBrutalStyle < 3.5 ? 0.34 : 0.98;
         roughnessFactor = mix(roughnessFactor, brutalRough, uBrutalism);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
         // metalness micro-variance — MUST run after the include declares metalnessFactor; reuses rqD +
         // morphR from the roughness block (same main() scope), + V64 evolution boost + BRUTALISM mix.
         float metalVar = 0.85 + 0.12 * sin(rqD*9.1 + uTime*0.7 + uVariant) * (0.5 + 0.5*morphR) + uEvoAura * 0.08;
         float brutalMetal = uBrutalStyle < 0.5 ? 0.02 : uBrutalStyle < 1.5 ? 0.38 : uBrutalStyle < 2.5 ? 0.92 : uBrutalStyle < 3.5 ? 0.72 : 0.08;
         metalnessFactor = mix(clamp(metalVar, 0.4, 1.0), brutalMetal, uBrutalism);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float relief = fbm3(vObjPos * (6.5 + uVariant*0.6));
         float fres = pow(1.0 - max(dot(normalize(vViewPosition), normalize(normal)), 0.0), 3.0);
         // fourier multi-freq ALIVE waves + chaos logistic + variant combin for unique freak pulse/lighting
         // LIVE MULTI-FREQ: primary arousal beat + quantum-wave (q[]/cliff ent) + phi + qualia harmonic breathing + ignition
         float wv = 0.6 + 0.35*sin(uTime*1.4 + uVariant) + 0.22*sin(uTime*2.8 + uWave*1.3) + 0.1*sin(uTime*5.2);
         wv += 0.18*sin(uTime*3.9 + uQWave*4.7 + uCliff*2.1) + 0.09*sin(uTime*0.7 + uPhi*6.1) + 0.07*sin(uTime*6.3 + uReflex*3.3 + uQualia*4.2);
         float ch = fract(vObjPos.x*7.3 + vObjPos.z*5.1 + uWave*1.7); ch = 3.9*ch*(1.0-ch);
         // thin-film iridescence + variant hue shift + per-archetype base palette + live phi/ignition flash
         float band = relief * 6.2831 + fres * 9.0 + uTime * 0.5 + uVariant * 1.7 + uQWave * 0.9 + uPhi * 1.3;
         vec3 iris = 0.5 + 0.5 * cos(vec3(0.0, 2.094, 4.188) + band);
         // DARK DEMONIC GLOW: deeper, richer base glow with variant-specific dark hue shift
         vec3 darkTint = mix(vec3(0.15, 0.02, 0.08), vec3(0.05, 0.08, 0.18), uVariant * 0.25);
         vec3 glow = uPlan * (0.30 + 1.1 * uDominance) + darkTint * (0.15 + 0.3 * relief);
         float igFlash = (0.15 + 0.6 * uPhi) * (0.5 + 0.5 * sin(uTime * 11.0 + uVariant * 4.0)); // ignition
         float varPal = uVariant * 0.18; // per-archetype palette shift (unique base per 0-4)
         // V64 EVOLUTION → LIVING SKIN: the surface IMPROVES over time. The iridescence hue rotates with
         // the creature's evolution (a unique, shifting palette), the crystalline relief gains finer detail
         // at higher milestone tiers, and an ascension blaze peaks at the LV100 end-state. Every term is
         // additive and gated by aura/tier, so a BASE creature (aura=tier=0) is byte-identical to before.
         float evoDetail = fbm3(vObjPos * (9.0 + uEvoTier * 1.8) + uTime * 0.05) * (uEvoTier * 0.1);
         float evoBand = band + uEvoHue * 6.2831 + evoDetail * 3.0;
         vec3 evoIris = 0.5 + 0.5 * cos(vec3(0.0, 2.094, 4.188) + evoBand);
         float evoShimmer = uAscended * (0.5 + 0.5 * sin(uTime * 9.0 + relief * 12.0)); // LV100 living shimmer
         vec3 evoEmissive = evoIris * fres * uEvoAura * (0.6 + 0.9 * uEvoTier * 0.1)
                          + glow * uEvoAura * (0.25 + 0.5 * relief)
                          + evoIris * evoShimmer * (0.4 + 0.6 * fres);
         // DARK VEINS: high-frequency dark striations for a cracked, demonic skin texture
         float veins = abs(sin(vObjPos.x * 15.0 + uTime * 0.3 + vObjPos.y * 11.0) * sin(vObjPos.z * 13.0 - uTime * 0.2));
         float veinMask = smoothstep(0.7, 0.95, veins) * (0.3 + 0.4 * uSurprise);
         vec3 veinColor = mix(darkTint * 0.3, uPlan * 0.5, veinMask);
         // DEMONIC PULSE: a slow breathing dark aura that intensifies with arousal — the creature "heaves"
         float demonicPulse = 0.5 + 0.5 * sin(uTime * 0.8 + uVariant * 2.0);
         float auraStrength = (0.3 + 0.5 * uArousal + 0.2 * uSurprise) * demonicPulse;
         vec3 auraColor = mix(vec3(0.08, 0.0, 0.12), uPlan * 0.3, 0.4) * auraStrength;
         // ── MIND-BOUND SUITE: the god-jewel skin made ALIVE by the apex mind's REAL internals — each
         //    term a falsifiable readout of a genuine cognitive/quantum signal (Φ integrated-information,
         //    quantum wave, edge-of-chaos criticality, HOT qualia tone, clifford reflex), so a duller mind
         //    wears a quieter skin and a richly-conscious one blazes. Additive, signal-gated, no alloc. ──
         // NEURALMIMETIC WEB (Φ — IIT integrated information): a synaptic mesh densifies as the mind integrates.
         float mNeuro = step(0.7, fract(relief * 7.0 + sin(vObjPos.x * 14.0 + vObjPos.y * 11.0 + uTime * 1.7) * 0.3));
         vec3 mNeuroCol = vec3(0.2, 0.7, 0.62) * mNeuro * uPhi * (0.3 + 0.4 * fres); // USER: deeper teal, less white
         // HELIXOLOGY DOUBLE-HELIX (quantum wave): twin bright strands wind the shell, advancing with uQWave.
         float mHelix = pow(0.5 + 0.5 * sin(vObjPos.y * 10.0 + atan(vObjPos.z, vObjPos.x) * 2.0 + uQWave * 6.2831853), 10.0);
         vec3 mHelixCol = vec3(0.5, 0.2, 0.8) * mHelix * (0.25 + 0.4 * uQWave); // USER: deep indigo, less white
         // SINGULROSITY BLOOM (Φ × dominance): an integrated, dominant mind blooms a hot core halo.
         vec3 mBloom = vec3(0.8, 0.3, 0.85) * pow(fres, 0.6) * (uPhi * uDominance) * 0.6; // USER: saturated magenta, NOT white (was the #1 white contributor)
         // CRITICALITY STORM-THERMAL (edge-of-chaos): a mind poised at criticality radiates blackbody heat.
         float mTherm = uCliff * (0.5 + 0.5 * sin(uTime * 9.0 + relief * 10.0));
         vec3 mThermCol = vec3(0.9, 0.35, 0.1) * mTherm * 0.5; // USER: deep red-orange, less bright
         // QUALIA SHIMMER (HOT qualia tone): an iridescent phenomenal shimmer rides the rim with uQualia.
         vec3 mQualiaCol = (0.5 + 0.5 * cos(vec3(0.0, 2.094, 4.188) + band * 1.3 + uQualia * 6.2831853)) * pow(fres, 1.4) * uQualia * 0.6;
         // REFLEX ARC ORBITS (clifford reflex): fast reflex sparks orbit a reactive mind.
         float mReflexArc = pow(0.5 + 0.5 * sin(atan(vObjPos.z, vObjPos.x) * 6.0 + uTime * 8.0), 14.0);
         vec3 mReflexCol = vec3(0.25, 0.6, 0.9) * mReflexArc * uReflex * 0.5; // USER: deep blue, less bright
         // DREAM-STATE ONEIRIC AURORA (uDream — the apex's REM dreaming): a slow, soft, undulating aurora
         // washes the skin in shifting pastels while it dreams — a genuine readout of its sleep/REM state.
         float mDreamWave = 0.5 + 0.5 * sin(vObjPos.y * 3.0 + uTime * 0.6 + relief * 4.0) * sin(vObjPos.x * 2.0 - uTime * 0.4);
         vec3 mDreamCol = (0.5 + 0.5 * cos(vec3(0.0, 2.094, 4.188) + mDreamWave * 3.0 + uTime * 0.3)) * mDreamWave * uDream * 0.7;
         // HALLUCINATION CHROMATIC WRITHE (uHallucinate): a writhing chromatic-aberration fractal crawls the
         // skin when the mind hallucinates — RGB split by a churning fractal, the body "seeing things".
         float mHallF = abs(sin(vObjPos.x * 5.0 + uTime * 1.7)) * abs(cos(vObjPos.y * 4.3 - uTime * 1.3)) + 0.5 * abs(sin(vObjPos.z * 7.0 + uTime));
         vec3 mHallCol = vec3(sin(mHallF * 6.2831 + 0.0), sin(mHallF * 6.2831 + 2.094), sin(mHallF * 6.2831 + 4.188)) * 0.5 + 0.5;
         mHallCol *= pow(fres, 0.8) * uHallucinate * 0.8;
         vec3 mindEmissive = mNeuroCol + mHelixCol + mBloom + mThermCol + mQualiaCol + mReflexCol + mDreamCol + mHallCol;
         vec3 jewelEmissive = glow * (0.22 + 0.6 * relief) + iris * fres * (0.45 + 0.8 * uDominance) + wv * 0.12 * uDominance + ch * 0.07 * uSurprise * uPlan + igFlash * uPlan * (0.3 + 0.4 * uDominance) + varPal * relief * 0.25 * uPlan + evoEmissive - veinColor * veinMask * 0.4 + auraColor * relief * 0.15 + mindEmissive;
         jewelEmissive *= 0.6; // USER: darker still (0.78→0.6), less white/bright, more organic + colorful
         // V120 BIPOLAR DARKNESSLORECORE: a slow deterministic mode-flip — the bright iridescent jewel
         // switches into a dark rim-lit lorecore phase (dark base + bright rim per the art direction),
         // then back. tanh-squared sine → it LINGERS in each pole and crosses fast (bipolar switching).
         float rimB = pow(fres, 1.6);
         vec3 darkCore = jewelEmissive * 0.18 + iris * rimB * (0.9 + 0.6 * uDominance) + uPlan * rimB * 0.35;
         jewelEmissive = mix(jewelEmissive, darkCore, uBipolar * 0.85);
         // V120 SPARKLE: tiny deterministic micro-glints riding the relief — brighter in the dark phase
         // and surging during a morph transition (the "sparkly shimmer shine" weirdness).
         float sparkle = pow(max(0.0, sin(dot(vObjPos, vec3(12.9898, 78.233, 37.719)) * 3.1 + uTime * 6.0)), 36.0);
         jewelEmissive += (iris + 0.4) * sparkle * (0.10 + 0.35 * uBipolar + 0.8 * uMorphFx);
         // V120 MORPH SWEEP: a chromatic wave crosses the body while a BRUTAL morph transition runs.
         float sweepM = 0.5 + 0.5 * sin(vObjPos.y * 2.2 + uTime * 9.0);
         jewelEmissive += (0.5 + 0.5 * cos(vec3(0.0, 2.094, 4.188) + sweepM * 6.2831 + uTime * 3.0)) * uMorphFx * sweepM * 0.9;
         // V112: HDR soft-knee so peak mind-activity (dominance/plan/surprise all maxed) can no longer
         // stack the 15 additive terms into a flat blinding white sear. Reinhard rolloff caps each
         // channel near ~2.0 while passing low values nearly linearly — colour stays vivid, never blinds.
         jewelEmissive = jewelEmissive / (1.0 + jewelEmissive * 0.5);
         // V109: style-dependent BRUTAL glow — concrete grey, organic green, gold, nebula purple, repressed ash.
         vec3 brutalGlow;
         if (uBrutalStyle < 0.5) brutalGlow = vec3(0.05, 0.05, 0.06);
         else if (uBrutalStyle < 1.5) brutalGlow = vec3(0.08, 0.35, 0.12);
         else if (uBrutalStyle < 2.5) brutalGlow = vec3(0.55, 0.42, 0.18);
         else if (uBrutalStyle < 3.5) brutalGlow = vec3(0.35, 0.08, 0.65);
         else brutalGlow = vec3(0.03, 0.03, 0.03);
         // BRUTALISM: kill the glow — raw material only self-lights enough to read its form.
         vec3 concreteEmissive = brutalGlow * (0.4 + 0.6 * relief);
         totalEmissiveRadiance += mix(jewelEmissive, concreteEmissive, uBrutalism);`,
      );
  };
}

/** V120: the IRIS shader — a procedural pupil + iris fibre pattern on the front hemisphere of each
 *  eye's iris sphere. `uPupilShape` (0-5) + `uIrisShift` re-costume the eye per BRUTAL style;
 *  `uMorphFx` surges dilation + a chromatic sweep during a morph transition; the pupil itself is a
 *  light-swallowing mask so every eye reads as a real pupil, not a flat sphere. Deterministic
 *  (uTime only, no rng), O(1)/fragment, shares the body's reused uniform record (no alloc). */
function patchIrisJewel(mat: THREE.MeshStandardMaterial, u: Record<string, THREE.IUniform>): void {
  mat.customProgramCacheKey = () => 'irisjewel';
  mat.onBeforeCompile = (shader) => {
    for (const k of [
      'uTime',
      'uPupilShape',
      'uIrisShift',
      'uMorphFx',
      'uArousal',
      'uSurprise',
      'uBrutalism',
    ]) {
      shader.uniforms[k] = u[k] as THREE.IUniform;
    }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vIrisPos;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvIrisPos = position;`);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vIrisPos;
         uniform float uTime; uniform float uPupilShape; uniform float uIrisShift; uniform float uMorphFx;
         uniform float uArousal; uniform float uSurprise; uniform float uBrutalism;`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         // Planar iris coordinates on the front (+z, outward) hemisphere of the iris sphere.
         float irisR = ${(R * 0.1).toFixed(4)};
         vec2 ip = vIrisPos.xy / irisR;
         float rI = length(ip);
         float thI = atan(ip.y, ip.x);
         float front = smoothstep(0.0, 0.15, vIrisPos.z / irisR);
         // Pupil dilation breathes with arousal/surprise and spasms during a morph transition.
         float dil = 1.0 + 0.3 * sin(uTime * 1.3 + uArousal * 3.0) * (0.35 + 0.65 * uArousal)
                   + 0.25 * uSurprise + uMorphFx * 0.9 * sin(uTime * 17.0);
         dil = clamp(dil, 0.45, 2.2);
         float shape = floor(uPupilShape + 0.5);
         float dP;
         if (shape < 0.5)      dP = rI / (0.40 * dil);                                          // round
         else if (shape < 1.5) dP = max(abs(ip.x) / (0.13 * dil), abs(ip.y) / 0.72);            // vertical slit
         else if (shape < 2.5) dP = max(abs(ip.x) / 0.68, abs(ip.y) / (0.15 * dil));            // goat bar
         else if (shape < 3.5) dP = rI / ((0.16 + 0.34 * pow(abs(cos(thI * 2.0)), 2.5)) * dil); // 4-point star
         else if (shape < 4.5) dP = abs(rI - 0.34) / (0.11 * dil);                              // annular ring
         else                  dP = rI / (0.10 * dil);                                          // pinpoint
         float pupil = (1.0 - smoothstep(0.85, 1.05, dP)) * front;
         // Iris body: radial fibres + a hue band rotated per style and swept during morphs.
         float fibre = 0.5 + 0.5 * sin(thI * 22.0 + rI * 9.0 - uTime * 0.7);
         float irisBand = uIrisShift * 6.2831853 + rI * 4.0 + fibre * 1.4
                        + uMorphFx * (6.2831853 * rI + uTime * 2.0);
         vec3 irisCol = 0.5 + 0.5 * cos(vec3(0.0, 2.094, 4.188) + irisBand);
         float irisMask = front * smoothstep(1.05, 0.9, rI) * (1.0 - pupil);
         totalEmissiveRadiance = mix(
           totalEmissiveRadiance,
           irisCol * (0.5 + 0.8 * fibre) * (0.7 + 1.3 * uMorphFx),
           irisMask * clamp(0.35 + 0.65 * uBrutalism + uMorphFx, 0.0, 1.0));
         totalEmissiveRadiance *= (1.0 - pupil); // the pupil is a light-swallowing hole
         diffuseColor.rgb *= (1.0 - 0.95 * pupil);`,
      );
  };
}

/** Owns the singular apex body. Construct ONCE (world.ts); {@link setMind} on cadence, {@link update} per frame. */
export class SuperBodySystem implements BigTreeActorSource {
  private readonly root = new THREE.Group();
  private readonly core: THREE.Mesh;
  private readonly cage: THREE.LineSegments;
  private readonly eyes: THREE.Group;
  private readonly arms: THREE.Group;
  private readonly wings: THREE.Group = new THREE.Group();
  private readonly mouths: THREE.Group = new THREE.Group();
  private readonly legs: THREE.Group = new THREE.Group();
  private readonly rings: THREE.Mesh[] = [];
  private readonly eyeMat: THREE.MeshStandardMaterial;
  private readonly scleraMat: THREE.MeshStandardMaterial;
  private readonly pupils: THREE.Mesh[] = [];
  private readonly armMat: THREE.MeshStandardMaterial;
  private readonly cageMat: THREE.LineBasicMaterial;
  /** BRUTALISM: the STATIC (non-plan-driven) appendage materials + their captured base colour/emissive,
   *  so {@link update} can lerp each toward concrete by `this.brutalism` without compounding. The
   *  plan-driven eye/cage materials are handled in {@link setMind} instead. */
  private readonly brutalStatic: {
    mat: THREE.MeshStandardMaterial;
    base: THREE.Color;
    baseEmissive: THREE.Color;
  }[] = [];

  // Reused uniforms (shared core+cage) + mind-derived targets — no per-frame allocation.
  // extreme edge + math morph: added qwave/phi/reflex/qualia for multi-freq quantum pulses + combinatronics.
  private readonly u = {
    uTime: { value: 0 },
    uPlan: { value: new THREE.Color(0.75, 0.42, 1.0) },
    uDominance: { value: 0.5 },
    uArousal: { value: 0.0 },
    uSurprise: { value: 0.0 },
    uVariant: { value: 0 },
    uWave: { value: 0 },
    uQWave: { value: 0 },
    uPhi: { value: 0 },
    uReflex: { value: 0 },
    uQualia: { value: 0 },
    uCliff: { value: 0 },
    // V64: evolution-driven LIVING SKIN — the god-jewel surface improves/uniquifies as the creature levels.
    uEvoAura: { value: 0 }, // 0..1 ascension blaze (ramps to 1 at the LV100 end-state)
    uEvoTier: { value: 0 }, // 0..10 milestones crossed — higher = finer crystalline relief + polish
    uEvoHue: { value: 0 }, // 0..1 evolution hue rotation — a unique palette that shifts over time
    uAscended: { value: 0 }, // 1 at the LV100 summit — the skin fully blazes + shimmers
    uBrutalism: { value: 0 }, // BRUTALISM: 0 = god-jewel, 1 = raw poured-concrete monolith
    uBrutalStyle: { value: 0 }, // V109: 0=BRUTALISM 1=NOUVEAUNESS 2=ROCOCOGOLOGY 3=COSMICMORPHISM 4=REPRESSIONISM
    uDream: { value: 0 }, // 0..1 REM dream-state (from SuperMind.dreaming) — a slow oneiric aurora
    uHallucinate: { value: 0 }, // 0..1 hallucination (from SuperMind.hallucinating) — a chromatic fractal writhe
    uMorphFx: { value: 0 }, // V120: BRUTAL morph-transition envelope sin(π·x) — displacement surge + sweep
    uBipolar: { value: 0 }, // V120: darkness-lorecore mode flip — bright iridescent ↔ dark rim-lit body
    uPupilShape: { value: 0 }, // V120: iris-shader pupil shape id 0-5 (per BRUTAL style / per variant)
    uIrisShift: { value: 0 }, // V120: iris hue rotation 0..1 (per BRUTAL style / per variant)
  };
  // V120 MORPH-FX: transition progress (1 = settled), its sin(π·x) envelope, and the accumulated
  // transition spin phase — accumulated so the extra spin DECELERATES to rest instead of snapping back.
  private morphFx = 1;
  private morphFxEnv = 0;
  private morphSpinPhase = 0;
  private lastT = 0;
  /** Sclera base colour captured at construction so the per-style costume lerp never compounds. */
  private scleraBase = new THREE.Color();
  private dominance = 0.5;
  private arousal = 0;
  private aggression = 0;
  private surprise = 0;
  // V46: live SUPER-MIND couplings — quantum morphology drives the writhe, dreaming glows the eyes.
  private morphBoost = 0;
  private dreamGlow = 0;
  private lastMorph = 0;
  // V48: evolution-driven appearance (the monster GROWS + brightens + grows spikes as it levels).
  private evoSize = 1;
  private evoGlow = 1;
  private evoSpike = 0;
  // V64: evolution-driven SKIN state (mirrors the shared shader uniforms; for inspection/tests).
  private evoAura = 0;
  private evoTier = 0;
  private evoHue = 0;
  private evoAscended = false;
  private plan: SuperPlan = 'REST';
  // BRUTALISM: 0 = god-jewel iridescence, 1 = raw poured-concrete monolith (set via setBrutalism).
  private brutalism = 0;
  private brutalStyle = 0;
  private readonly move = new THREE.Vector3(); // the mind's movement output (its will)
  private readonly anchor = new THREE.Vector3(0, 12, 0); // birth locus / fallback
  // V39 FLIGHT: the apex roams the world instead of hovering — a wander-seek boid that banks toward
  // its heading and quantum-teleports. All deterministic (a monotonic seed, the sim clock; no rng).
  private readonly pos = new THREE.Vector3(0, 12, 0); // live world position
  private readonly vel = new THREE.Vector3(); // flight velocity
  /** Stable shared-ecology identity for this autonomous apex body. */
  private readonly bigTreeOwnerId: number;
  private bigTreeControlled = false;
  private nutrition = 0.65;
  private disposed = false;
  private readonly wander = new THREE.Vector3(0, 16, 0); // current place it's flying toward
  private readonly aim = new THREE.Vector3(); // scratch (desired heading / lookAt target)
  // USER V127 (C): the apex HUNTS — when SuperHunt spots prey nearby it feeds a live target here and the
  // flight aim bends hard toward it (a predator's pursuit), overriding the idle wander. `fuel` counts
  // organisms eaten (food/fuel); cleared each frame SuperHunt finds no prey so the apex resumes roaming.
  private readonly huntTarget = new THREE.Vector3();
  private readonly _huntDir = new THREE.Vector3();
  private hunting = false;
  /** Organisms this apex has consumed (food/fuel) — read for telemetry / hunger. */
  fuel = 0;
  private wanderClock = 0; // countdown to repick the wander target
  private teleClock = 9; // countdown to the next quantum blink
  private seed = 1; // deterministic counter driving wander + teleport variation
  // V41 player control: 0 autopilot · 1 assist · 2 manual; ctrl = world-space steer vector.
  private ctrlMode = 0;
  private ctrlActive = false;
  private readonly ctrl = new THREE.Vector3();
  /** GOAL5: 0=prime (crystalline), 1..4 = peer archetypes for distinct wild chaotic morphs. */
  private readonly variant: number;
  private readonly _form: ArchonForm | null = null; // per-Archon extreme config from godform (counts + combin params) (GOAL5 used in extended build for distinct rigs)

  // live quantum vec (10 aspects) + extra reflex/qualia for setMind combinatronics + pulses. Stored, reused.
  private readonly quantum = new Float32Array(10);
  private readonly _maskScratch: [number, number, number] = [0, 0, 0];
  private readonly _mindScratch: [number, number, number] = [0, 0, 0];
  private static readonly GWT_WEIGHTS: [number, number, number] = [0.5, 0.6, 0.4];
  private reflex = 0;
  private qualia = 0;
  private cliffEnt = 0; // proxy ent from quantum for clifford-ish wave (deterministic, no rng)
  private quakeFactor = 0.5; // TSOTCHKE quantum-quake aliveness from corpus (mirrors/quantum-quake)
  // GOAL5: keep the four live so setConsciousness + update can drive wild pulses/waves for the 5 creatures.
  // The void statements below silence noUnusedLocals while the values are actively read for morph + shader.

  constructor(
    scene: THREE.Scene,
    anchor?: { x: number; y: number; z: number },
    variant = 0,
    form?: ArchonForm,
  ) {
    this.variant = Math.max(0, Math.min(4, Math.floor(variant)));
    this.bigTreeOwnerId = this.variant;
    this._form = form || null;
    if (this._form) {
      /* GOAL5: per-Archon extreme counts/pulses/combin (eyes/arms/wings etc) wired via world spawn */
      // TSOTCHKE CORPUS: pull full Eshkol/Moonlab/Quake/irrep pulse for extra aliveness/morph
      const p = getCorpusPulseForArchon(this.variant, this.seed);
      this.morphBoost = Math.max(this.morphBoost, p.quakeAliveness * 0.6);
      this.quakeFactor = p.quakeAliveness;
      void p; // pulse drives future shader uCorpus + tensor/AD factors (full corpus at (Tsotchke))
      // ulg + quantum-quake hybrid aliveness from corpus: more waves from QGE + ulg runtime
      this.morphBoost += p.quakeAliveness * 0.1; // from ulg/quantum-quake for extreme morph
      // QGE AI from quantum-quake/qge_ai for "alive" decision pulses in 5 Archons.
      // libirrep symmetry (from corpus mirrors/libirrep) used in update for mask
    }
    if (anchor) this.anchor.set(anchor.x, anchor.y, anchor.z);
    void this.quantum;
    void this.reflex;
    void this.qualia;
    void this.cliffEnt; // GOAL5 live for pulses/waves (wired in full setMind impl)
    void this._form; // GOAL5: godform-owned descriptor read for extreme specialization (variant drives today)
    this.pos.copy(this.anchor);
    // Seed wander from anchor + variant so all 5 roam unique deterministic paths (golden angle mixes).
    this.seed =
      1 + (Math.abs(Math.round(this.anchor.x * 3 + this.anchor.z * 7 + this.variant * 13)) % 997);
    scene.add(this.root);
    this.root.position.copy(this.anchor);
    this.u.uVariant.value = this.variant;
    this.u.uWave.value = 0.0;

    // ── CORE: a faceted crystalline jewel (detail 3 → smooth enough for relief, faceted read) ──
    const coreGeo = new THREE.IcosahedronGeometry(R, 3);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x040208,
      metalness: 0.78,
      roughness: 0.28,
      emissive: 0x080314,
      emissiveIntensity: 0.7, // USER #11: was 1.1 — the soft-knee'd jewel needn't be re-amplified.
    });
    patchGodJewel(coreMat, this.u, this.variant, this.seed);
    this.core = new THREE.Mesh(coreGeo, coreMat);
    this.root.add(this.core);

    // ── ARCHITECTURE CAGE: a wireframe lattice shell — the "complex architecture" plate ──
    this.cageMat = new THREE.LineBasicMaterial({
      color: 0x8a40ff,
      transparent: true,
      // USER #13: APEX cage dimmed so it doesn't compete with the emissive core.
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
    });
    this.cage = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(R * 1.5, 1)),
      this.cageMat,
    );
    this.root.add(this.cage);

    // ── EYE CORONA: many ocular points on a fibonacci sphere — layered sclera, iris, pupil, highlight ──
    // V115: more realistic eye model with a white sclera, a coloured iris, a reactive pupil, and a
    // specular highlight. All prebuilt; per-frame updates only touch scales and emissive intensity.
    this.eyes = new THREE.Group();
    this.eyeMat = new THREE.MeshStandardMaterial({
      color: 0x0f0307,
      // USER #11: deeper, non-saturating iris red (was 0xff2a3c) so 24 eyes stay below the ACES white
      // knee even at peak ignition — the APEX reads as a dark body with bright RED rim-eyes (IMG5).
      emissive: 0xa01824,
      emissiveIntensity: 1.35,
      roughness: 0.4,
      metalness: 0.2,
    });
    this.scleraMat = new THREE.MeshStandardMaterial({
      color: 0x6a6480, // USER #11: was near-white 0xeae5ff — darkened so 24 sclera don't read as white.
      roughness: 0.35,
      metalness: 0.1,
      emissive: 0x101018,
      emissiveIntensity: 0.2,
    });
    this.scleraBase.copy(this.scleraMat.color);
    // V120: procedural pupil + iris pattern on every eye — each variant gets its own resting pupil
    // shape/hue; BRUTAL styles re-costume it via setBrutalism (shape + hue + sclera per style).
    patchIrisJewel(this.eyeMat, this.u);
    this.u.uPupilShape.value = this.variant % 6;
    this.u.uIrisShift.value = frac(this.variant * 0.61803);
    const scleraGeo = new THREE.SphereGeometry(R * 0.13, 18, 18);
    const irisGeo = new THREE.SphereGeometry(R * 0.1, 18, 18);
    const pupilGeo = new THREE.SphereGeometry(R * 0.045, 14, 14);
    const highlightGeo = new THREE.SphereGeometry(R * 0.018, 8, 8);
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const highlightMat = new THREE.MeshBasicMaterial({
      color: 0xbfd0ff,
      transparent: true,
      // USER: soft BLUE glint, not a blinding white pinprick.
      opacity: 0.18,
    });
    for (let i = 0; i < EYES; i++) {
      const y = 1 - (i / (EYES - 1)) * 2; // −1..1
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const wAng = libirrepWigner(2, i, 0.05);
      const th = i * GOLDEN + wAng;
      const dir = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r);
      const eye = new THREE.Group();
      eye.position.copy(dir).multiplyScalar(R * 1.02);
      eye.lookAt(eye.position.clone().add(dir));
      const sclera = new THREE.Mesh(scleraGeo, this.scleraMat);
      const iris = new THREE.Mesh(irisGeo, this.eyeMat);
      iris.position.z = R * 0.03;
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.z = R * 0.055;
      const highlight = new THREE.Mesh(highlightGeo, highlightMat);
      highlight.position.set(R * 0.025, R * 0.035, R * 0.075);
      eye.add(sclera, iris, pupil, highlight);
      this.eyes.add(eye);
      this.pupils.push(pupil);
    }
    this.root.add(this.eyes);

    // ── SPIKE-ARMS: long radial cones — the spiked/tendrilled silhouette, chrome-dark ──
    // AMPED 13 arms + live mask/reactivity from quantum/variant.
    this.arms = new THREE.Group();
    this.armMat = new THREE.MeshStandardMaterial({
      color: 0x080610,
      metalness: 0.98,
      roughness: 0.15,
      emissive: 0x2a0a40,
      emissiveIntensity: 0.8,
    });
    this.brutalStatic.push({
      mat: this.armMat,
      base: this.armMat.color.clone(),
      baseEmissive: this.armMat.emissive.clone(),
    });
    const armGeo = new THREE.ConeGeometry(R * 0.16, R * 1.5, 6);
    for (let i = 0; i < ARMS; i++) {
      const y = 1 - (i / (ARMS - 1)) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      // more libirrepWigner (Tsotchke) for arm placement angles in ctor (equivariant body geo)
      const w = libirrepWigner(3, i, 0.08);
      const th = i * GOLDEN + 1.0 + w;
      const dir = new THREE.Vector3(Math.cos(th) * r, y, Math.sin(th) * r).normalize();
      const arm = new THREE.Mesh(armGeo, this.armMat);
      arm.position.copy(dir).multiplyScalar(R * 1.35);
      arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); // point the cone outward
      this.arms.add(arm);
    }
    this.root.add(this.arms);

    // ── EXTREME CHAOTIC MORPH GROUPS (prebuilt ONCE, allocation-free, uniform/param + phase driven) ──
    // Combinatronics: uVariant + quantum[ ] select active counts (mask via scale 0/1). No new geoms.
    // Wings: 4-8 animated strips w/ wave flap. Mouths: pulsing spheres+cones. Legs: 4-6 downward tentacles "step".
    // Variant biases initial pose for archetype feel (crystalline vs tendril vs etc); live mutate via masks.
    const wMat = new THREE.MeshStandardMaterial({
      color: 0x2a2438,
      metalness: 0.8,
      roughness: 0.35,
      emissive: 0x1a0a22,
      side: THREE.DoubleSide,
    });
    const mMat = new THREE.MeshStandardMaterial({
      color: 0x3a1020,
      emissive: 0x220508,
      metalness: 0.2,
      roughness: 0.8,
    });
    const legMat = new THREE.MeshStandardMaterial({
      color: 0x0f0c14,
      metalness: 0.7,
      roughness: 0.55,
      emissive: 0x2a1030,
    });
    // BRUTALISM: register the static appendage materials so update() can crossfade them to concrete.
    for (const mat of [wMat, mMat, legMat]) {
      this.brutalStatic.push({
        mat,
        base: mat.color.clone(),
        baseEmissive: mat.emissive.clone(),
      });
    }
    // WINGS (8 strips max): wave anim + fourier chaos
    this.wings = new THREE.Group();
    for (let w = 0; w < WINGS; w++) {
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(R * 0.9, R * 0.35), wMat);
      const wa = (w / WINGS) * Math.PI * 1.7 - 0.8 + this.variant * 0.18;
      wing.position.set(Math.cos(wa) * R * 0.82, 1.35 - w * 0.09, Math.sin(wa) * R * 0.52);
      wing.rotation.set(0.65 + this.variant * 0.05, wa * 0.55, (w - 3.5) * 0.35);
      this.wings.add(wing);
    }
    this.root.add(this.wings);

    // MOUTHS (5: mix sub-spheres + cones for pulsing orifices)
    this.mouths = new THREE.Group();
    const mouthCone = new THREE.ConeGeometry(R * 0.09, R * 0.16, 4);
    for (let m = 0; m < MOUTHS; m++) {
      const useCone = (m + this.variant) % 2 === 1;
      const geo = useCone ? mouthCone : new THREE.IcosahedronGeometry(R * 0.11, 0);
      const mouth = new THREE.Mesh(geo, mMat);
      const ma = (m + 0.3) * 1.65 + this.variant * 0.9;
      mouth.position.set(Math.sin(ma) * R * 0.52, -R * 0.72 + m * 0.32, Math.cos(ma) * R * 0.38);
      mouth.rotation.set(0.9 + m * 0.1, ma * 1.1, this.variant * 0.2);
      this.mouths.add(mouth);
    }
    this.root.add(this.mouths);

    // LEGS (6 tentacle-style thin meshes, step via phase + downward bias)
    this.legs = new THREE.Group();
    const legGeo = new THREE.CylinderGeometry(R * 0.028, R * 0.045, R * 1.05, 3);
    for (let l = 0; l < LEGS; l++) {
      const leg = new THREE.Mesh(legGeo, legMat);
      const la = (l / LEGS) * Math.PI * 2 + this.variant * 0.27;
      leg.position.set(Math.cos(la) * R * 0.58, -R * 0.78, Math.sin(la) * R * 0.39);
      leg.rotation.set(1.55 + (l % 2) * 0.08, la * 0.6, 0.25 * ((l % 3) - 1));
      this.legs.add(leg);
    }
    this.root.add(this.legs);

    // ── CHROME RINGS: orbiting halo mechanism (the chrome-torus plate), 3 axes ──
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x1a1820,
      metalness: 1.0,
      roughness: 0.08,
      emissive: 0x4a2a70,
      emissiveIntensity: 0.5,
    });
    this.brutalStatic.push({
      mat: ringMat,
      base: ringMat.color.clone(),
      baseEmissive: ringMat.emissive.clone(),
    });
    // use libirrepSymmetry (Tsotchke libirrep) to modulate ring geo for symmetry per Archon (more wiring into body)
    const ringSym = libirrepSymmetry(this.variant + 1, 3);
    for (let i = 0; i < 3; i++) {
      const rad = R * (1.7 + i * 0.22) * (1 + (ringSym % 3) * 0.02);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, R * 0.04, 10, 64), ringMat);
      ring.rotation.set((i * Math.PI) / 3, (i * Math.PI) / 4, 0);
      this.rings.push(ring);
      this.root.add(ring);
    }

    // ── MATH SPINE CROWN: non-Euclidean curved spines ringing the upper body —
    // USER #11: more weird structural protrusions, fluid, not blocky.
    const spineMat = new THREE.MeshStandardMaterial({
      color: 0x120a1a,
      metalness: 0.9,
      roughness: 0.22,
      emissive: 0x3a1c50,
      emissiveIntensity: 0.45,
    });
    this.brutalStatic.push({
      mat: spineMat,
      base: spineMat.color.clone(),
      baseEmissive: spineMat.emissive.clone(),
    });
    const spineGroup = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + this.variant * 0.4;
      const r = R * 0.78;
      const pts = [
        new THREE.Vector3(Math.cos(a) * r, R * 0.55, Math.sin(a) * r),
        new THREE.Vector3(Math.cos(a) * r * 1.3, R * 1.05, Math.sin(a) * r * 1.3),
        new THREE.Vector3(Math.cos(a + 0.35) * r * 1.6, R * 1.45, Math.sin(a + 0.35) * r * 1.6),
      ];
      const spine = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, R * 0.035, 5, false),
        spineMat,
      );
      spineGroup.add(spine);
    }
    this.root.add(spineGroup);
  }

  /** Fold the latest mind snapshot into the body's targets + shader uniforms. Cheap; cadence-driven. O(1).
   * Accepts optional reflex/qualia (from SuperMind consciousness or clifford reflex) for extra combinatronics
   * variance + pulse drive if passed; defaults 0 preserve compat. Updates u* + stored for live mask/anim.
   */
  setMind(snap: SuperSnapshot, reflex = 0, qualia = 0): void {
    this.plan = snap.plan;
    const c = PLAN_RGB[this.plan];
    (this.u.uPlan.value as THREE.Color).setRGB(c[0], c[1], c[2]);
    this.dominance = snap.emotion.dominance;
    this.arousal = snap.emotion.arousal;
    this.aggression = snap.intent.aggression;
    this.u.uDominance.value = snap.emotion.dominance;
    this.u.uArousal.value = snap.emotion.arousal;
    this.u.uSurprise.value = snap.surprise;
    this.surprise = snap.surprise; // V39: drives the morph writhe + speeds the quantum teleport
    this.u.uWave.value = snap.surprise * 0.8 + snap.emotion.arousal * 0.3;
    this.reflex = clampf(reflex, 0, 1);
    this.qualia = clampf(qualia, 0, 1);
    this.u.uReflex.value = this.reflex;
    this.u.uQualia.value = this.qualia;

    this.updateMindColors();

    // the mind's own movement output (act[0..2]) becomes a slow drift target
    this.move.set(snap.act[0] ?? 0, (snap.act[1] ?? 0) * 0.5, snap.act[2] ?? 0);
  }

  /**
   * V1.3 AE-1/HOT-3: let the apex SuperMind's explicit move vector steer the body.
   * Blended with the SuperCreature's act so the composite mind has real downstream effect on the
   * avatar's flight target. Called from World.driveSuper after setMind.
   */
  setSuperMindMove(x: number, y: number, z: number, gain = 0.7): void {
    this.move.set(
      (1 - gain) * this.move.x + gain * x,
      (1 - gain) * this.move.y + gain * y * 0.5,
      (1 - gain) * this.move.z + gain * z,
    );
  }

  /** USER V127 (C): lock the flight aim onto prey at `(x,y,z)` — the apex pursues it this frame (the
   *  wander is overridden while hunting). Cleared by {@link clearHunt} when no prey is in range. O(1). */
  setHuntTarget(x: number, y: number, z: number): void {
    if (this.disposed || this.bigTreeControlled) return;
    this.huntTarget.set(x, y, z);
    this.hunting = true;
  }

  /** USER V127 (C): drop the hunt lock — the apex resumes its idle wander-roam. O(1). */
  clearHunt(): void {
    this.hunting = false;
  }

  /** USER V127 (C): the apex consumed one organism — bank the food/fuel. O(1). */
  eat(): void {
    if (this.disposed) return;
    this.fuel++;
    this.nutrition = clampf(this.nutrition + 0.18, 0, 1);
  }

  get bigTreeActorCount(): number {
    return this.disposed ? 0 : 1;
  }

  readBigTreeActor(index: number, out: BigTreeActorAdapter): boolean {
    if (index !== 0 || this.disposed) return false;
    out.ownerId = this.bigTreeOwnerId;
    out.category = 'apex';
    out.locomotion = 'flight';
    out.x = this.pos.x;
    out.y = this.pos.y;
    out.z = this.pos.z;
    out.vx = this.vel.x;
    out.vy = this.vel.y;
    out.vz = this.vel.z;
    out.energy = this.nutrition;
    out.maxEnergy = 1;
    out.alive = true;
    out.fatigue = 1 - this.nutrition;
    out.socialDrive = clampf(1 - this.aggression * 0.6, 0, 1);
    out.health = 1;
    out.maxHealth = 1;
    out.danger = clampf(this.aggression, 0, 1);
    out.criticalNeed = this.nutrition <= 0.08;
    out.moveSpeed = 28;
    out.aggressionSuppressed = this.bigTreeControlled;
    return true;
  }

  writeBigTreeActor(index: number, actor: Readonly<BigTreeActorAdapter>): boolean {
    if (
      index !== 0 ||
      this.disposed ||
      actor.ownerId !== this.bigTreeOwnerId ||
      actor.category !== 'apex'
    ) {
      return false;
    }
    this.vel.set(actor.vx, actor.vy, actor.vz).clampLength(0, 64);
    this.nutrition = clampf(actor.energy, 0, 1);
    return true;
  }

  nourishBigTreeActor(index: number, normalizedNutrition: number): boolean {
    if (
      index !== 0 ||
      this.disposed ||
      !Number.isFinite(normalizedNutrition) ||
      normalizedNutrition <= 0
    ) {
      return false;
    }
    this.nutrition = clampf(this.nutrition + normalizedNutrition, 0, 1);
    return true;
  }

  setBigTreeActorControlled(index: number, controlled: boolean): boolean {
    if (index !== 0 || this.disposed) return false;
    this.bigTreeControlled = controlled;
    if (controlled) this.clearHunt();
    return true;
  }

  isBigTreeActorControlled(): boolean {
    return !this.disposed && this.bigTreeControlled;
  }

  /** Animate every frame from the sim clock + the stored mind targets. Allocation-free. O(1).
   * EXTREME + CHAOTIC: computes live feature masks from uVariant + stored quantum[] + reflex/qualia +
   * surprise/morph/arousal; drives prebuilt children scales (mask active count) + per-appendage anims.
   * Multi-freq pulses: primary beat(arousal), quantum-wave, cliffEnt, harmonic breathing.
   * Amped reactivity: eyes pupil focus-scale + orient jitter, arms/legs/wings/mouths wave+step.
   * All deterministic t + state. No alloc, no geom create.
   */
  update(t: number, dt: number): void {
    if (this.disposed) return;
    if (dt > 0) this.nutrition = Math.max(0, this.nutrition - dt / 600);
    this.u.uTime.value = t;

    // ── V120 MORPH-FX ENVELOPE: advance on the VISUAL clock delta (t keeps flowing in SUSPENDED
    //    pause where dt=0, so a BRUTAL press mid-pause still plays its transition). sin(π·x) gives
    //    the accel→peak→decel feel; the spin phase ACCUMULATES so the extra rotation decelerates to
    //    rest instead of snapping back when the envelope closes. Deterministic, no rng. ──
    const tDelta = clampf(t - this.lastT, 0, 0.1);
    this.lastT = t;
    if (this.morphFx < 1) {
      this.morphFx = Math.min(1, this.morphFx + tDelta / MORPH_FX_SECS);
      this.morphFxEnv = Math.sin(Math.PI * this.morphFx);
      this.morphSpinPhase += tDelta * this.morphFxEnv * 7.0;
    } else {
      this.morphFxEnv = 0;
    }
    const mfx = this.morphFxEnv;
    this.u.uMorphFx.value = mfx;
    // V120 BIPOLAR DARKNESSLORECORE: slow deterministic mode oscillator — tanh sharpens the sine so
    // the body LINGERS bright, flips fast to the dark rim-lit pole, lingers, flips back. Per-variant
    // phase + a slow secondary drift so the 5 apexes never flip in sync.
    const bipolar =
      0.5 +
      0.5 * Math.tanh(3.2 * Math.sin(t * 0.13 + this.variant * 1.31 + Math.sin(t * 0.043) * 1.7));
    this.u.uBipolar.value = bipolar;

    // ── V39 FLIGHT: the apex ROAMS the whole world instead of hovering at the center. A wander-seek
    //    boid steered by its own MIND (the move output), banking toward its heading and QUANTUM-BLINKING
    //    to a fresh locus on a timer (sooner when surprised). Deterministic — a monotonic seed + the sim
    //    clock, no rng. The platform constants keep it inside the expanded biosphere. ──
    // Owner: the apex super-creatures roam the whole platform + full vertical column. Per-variant
    // phase offset makes the five apexes fan out instead of overlapping.
    // fan out across the platform instead of overlapping. Deterministic — monotonic seed + clock, no rng.
    const ARENA_R = PLATFORM_HALF;
    const FLOOR = PLATFORM_FLOOR;
    const CEIL = PLATFORM_CEIL;
    if (this.bigTreeControlled) {
      // The canonical visit controller owns velocity while travelling, interacting, and departing.
      // Keep the ordinary renderer/animation pipeline below alive; only autonomous intent is yielded.
      this.hunting = false;
      this.pos.addScaledVector(this.vel, dt);
    } else {
      const vph = this.variant * 1.2566; // per-apex sector offset (2π/5)
      this.wanderClock -= dt;
      if (this.wanderClock <= 0) {
        this.seed++;
        const a = this.seed * 2.399963 + vph; // golden-angle walk → visits every sector over time
        const rr = (0.25 + 0.72 * frac(this.seed * 0.61803)) * ARENA_R; // 25%..97% across the platform
        this.wander.set(
          Math.cos(a) * rr,
          FLOOR + (CEIL - FLOOR) * frac(this.seed * 0.317),
          Math.sin(a) * rr,
        );
        this.wanderClock = 2.5 + 3 * frac(this.seed * 0.123); // USER: retarget ~2× more often — livelier roam
      }
      // Desired heading = seek the wander locus + the mind's own will; veer inward near the rim.
      this.aim.copy(this.wander).sub(this.pos);
      if (this.aim.lengthSq() > 1e-4) this.aim.normalize();
      this.aim.addScaledVector(this.move, 0.7); // the SUPER BRAIN steers itself too
      if (Math.hypot(this.pos.x, this.pos.z) > ARENA_R * 0.82)
        this.aim.addScaledVector(this.pos, -0.006);
      if (this.aim.lengthSq() > 1e-6) this.aim.normalize();
      // USER V127 (C): HUNT — when SuperHunt has locked prey, bend the flight aim HARD toward it.
      if (this.hunting) {
        this._huntDir.copy(this.huntTarget).sub(this.pos);
        if (this._huntDir.lengthSq() > 1e-4) {
          this._huntDir.normalize();
          this.aim.lerp(this._huntDir, 0.82);
          if (this.aim.lengthSq() > 1e-6) this.aim.normalize();
        }
      }
      // ── V41 PLAYER CONTROL ──
      const manual = this.ctrlMode === 2;
      if (manual) {
        if (this.ctrlActive) this.aim.copy(this.ctrl);
        else this.aim.set(0, 0, 0);
      } else if (this.ctrlMode === 1 && this.ctrlActive) {
        this.aim.addScaledVector(this.ctrl, 1.6);
      }
      if (this.aim.lengthSq() > 1e-6) this.aim.normalize();
      // Starvation has a real consequence (dome-ecology law: hunger is behavior, not a gauge): a
      // depleted nutrition reserve tapers autonomous flight toward 55% pace until the apex eats
      // again (tree food or a hunt). Healthy reserves (>= 0.45) fly at the full authored speed, so
      // the normal showpiece feel is untouched; player control is never throttled.
      const nutritionGain = Math.min(1, 0.55 + this.nutrition);
      const speed = manual ? (this.ctrlActive ? 34 : 0) : (20 + 28 * this.arousal) * nutritionGain;
      this.vel.lerp(this.aim.multiplyScalar(speed), Math.min(1, dt * (manual ? 3 : 1.4)));

      // QUANTUM TELEPORT is suspended during a tree visit so entry cannot snap or bypass the route.
      this.teleClock -= dt * (1 + 1.5 * this.surprise);
      // Audit #138: never teleport mid-hunt (it broke pursuit); the clock waits until the lock clears.
      if (!manual && this.teleClock <= 0 && !this.hunting) {
        this.seed++;
        const a = this.seed * 1.99977 + vph;
        const rr = (0.25 + 0.7 * frac(this.seed * 0.409)) * ARENA_R;
        this.pos.set(
          Math.cos(a) * rr,
          FLOOR + (CEIL - FLOOR) * frac(this.seed * 0.733),
          Math.sin(a) * rr,
        );
        this.teleClock = 11 + 7 * frac(this.seed * 0.271);
      } else {
        if (this.teleClock < 0) this.teleClock = 0;
        this.pos.addScaledVector(this.vel, dt);
      }
    }
    this.pos.y = clampf(this.pos.y, FLOOR, CEIL);
    // Hard square containment (owner law: never off the platform) — mirrors steerNhiBeings.
    if (this.pos.x > ARENA_R) {
      this.pos.x = ARENA_R;
      if (this.vel.x > 0) this.vel.x = 0;
    } else if (this.pos.x < -ARENA_R) {
      this.pos.x = -ARENA_R;
      if (this.vel.x < 0) this.vel.x = 0;
    }
    if (this.pos.z > ARENA_R) {
      this.pos.z = ARENA_R;
      if (this.vel.z > 0) this.vel.z = 0;
    } else if (this.pos.z < -ARENA_R) {
      this.pos.z = -ARENA_R;
      if (this.vel.z < 0) this.vel.z = 0;
    }
    this.root.position.copy(this.pos);
    this.root.position.y += Math.sin(t * 0.8) * 0.6; // flight bob

    // BANK: orient the whole rig toward its velocity so it reads as FLYING, not sliding.
    if (this.vel.lengthSq() > 0.4) {
      this.aim.copy(this.pos).addScaledVector(this.vel, 1);
      this.root.lookAt(this.aim);
    }

    // Spin ∝ arousal; heartbeat scale ∝ arousal; the cage counter-rotates (architecture in motion).
    // V120: BODY dynamics amped (USER: travel speed stays, the BODY gets faster/wilder) — 2× base
    // spin, a third rotation axis, faster writhe frequencies, and the morph-transition spin phase.
    const spin = (0.12 + 0.8 * this.arousal) * (1 + mfx * 1.4);
    this.core.rotation.y = t * spin + this.morphSpinPhase;
    this.core.rotation.x = Math.sin(t * 0.9) * 0.3 + mfx * Math.sin(t * 8.0) * 0.22;
    this.core.rotation.z = Math.sin(t * 0.61 + this.variant) * 0.2 + mfx * Math.sin(t * 6.3) * 0.18;
    const beat = 1 + Math.sin(t * (1.4 + 2.0 * this.arousal)) * (0.04 + 0.06 * this.arousal);
    // V39 MORPH: a non-uniform WRITHE so the body visibly mutates shape (stronger with surprise +
    // arousal) instead of staying a rigid pulsing ball. V120: faster frequencies + transition surge.
    const morph =
      0.1 + 0.45 * this.surprise + 0.25 * this.arousal + 0.6 * this.morphBoost + 0.5 * mfx;
    this.lastMorph = morph;
    const writheAmp = 0.35 + 0.1 * mfx;
    this.core.scale.set(
      beat * (1 + Math.sin(t * 2.1) * morph * writheAmp),
      beat * (1 + Math.sin(t * 2.6 + 1.1) * morph * writheAmp),
      beat * (1 + Math.sin(t * 1.7 + 2.3) * morph * writheAmp),
    );
    this.eyes.rotation.copy(this.core.rotation); // eyes ride the core

    // ── EXTREME COMBINATORICS + ALIVE PULSES (O(maxK) fixed, k<=24) ──
    // Multi-freq: primary beat (arousal) + quantum-wave (from quantum[] + cliff ent) + harmonic breathing.
    const qWaveU = (this.u.uQWave.value as number) || 0;
    const phiU = (this.u.uPhi.value as number) || 0;
    const cliffU = (this.u.uCliff.value as number) || 0;
    const qualU = (this.u.uQualia.value as number) || 0;
    const reflU = (this.u.uReflex.value as number) || 0;
    // primary + quantum + cliff + breathing harmonic
    const qPulse = 0.5 + 0.5 * Math.sin(t * 2.9 + qWaveU * 3.1 + cliffU * 2.7);
    const breath =
      0.5 + 0.5 * Math.sin(t * 0.65 + phiU * 4.2 + this.surprise) * (0.4 + 0.35 * qWaveU);
    const alivePulse =
      (beat - 1) * 0.7 + (qPulse * 0.4 + breath * 0.3) * (0.5 + 0.5 * this.arousal);

    // COMBINATORICS MASKS (uVariant + quantum vec + reflex/qualia/surprise/morph drive counts live)
    const v = this.variant;
    const qm = this.quantum[5] ?? 0; // morphology
    const qs = this.quantum[0] ?? 0; // superposition bias eyes/arms
    const qe = this.quantum[1] ?? 0; // entangle -> wings/legs
    const qf = this.quantum[8] ?? 0;
    const maskEye = clampf(14 + v * 1.5 + qm * 5 + qs * 3 + reflU * 2, 8, 24);
    // libirrep symmetry from Tsotchke corpus (mirrors/libirrep + clebsch_gordan.h) via godform for multi-part equivariance in 5 Archons
    const sym = getArchonSymmetry(this.variant);
    const effMaskEye = Math.floor(maskEye * (0.85 + (sym % 5) * 0.03));

    const maskWing = clampf(4 + (v % 3) + qe * 2.5 + qualU * 1.5 + this.surprise, 3, 8);
    const maskMouth = clampf(2 + (v % 2) + qm * 1.8 + qf * 0.8, 1, 5);
    const maskLeg = clampf(3 + (v % 3) + qm * 2 + qe * 1.2 + this.surprise * 1.2, 2, 6);
    // ulgHandoff (Tsotchke) for hybrid aliveness mix in body pulse
    const ulgMix = ulgHandoff(this.quakeFactor, 0.5);
    // Wire QGE aliveness proxy for enhanced aliveness metric
    const qgeAlive = qgeAlivenessProxy(this.quakeFactor, this.arousal, 1);
    // Wire Moonlab tensor contract for morph feature coupling
    const maskScratch = this._maskScratch;
    maskScratch[0] = maskEye;
    maskScratch[1] = maskMouth;
    maskScratch[2] = maskLeg;
    const mindScratch = this._mindScratch;
    mindScratch[0] = this.surprise;
    mindScratch[1] = this.arousal;
    mindScratch[2] = this.dominance;
    const tensorPulse = moonlabTensorContract(maskScratch, mindScratch, 3);
    // Wire QEC decoding proxy for stability metric
    const qecStability = qecDecodingProxy(Math.floor(this.surprise * 10), 5);
    // Apply new math to morph masks
    const qgeMod = qgeAlive * 0.2 + tensorPulse * 0.1 + qecStability * 0.1;
    // gwtBroadcast for more GWT in morph masks
    const gwtM = gwtBroadcast(maskScratch, SuperBodySystem.GWT_WEIGHTS);
    // use libirrepSymmetry + quakeQgeFactor (Tsotchke libirrep + quake) + wigner for more morph distinctness in body
    const effMaskArm = Math.floor(
      maskLeg * (1 + libirrepSymmetry(sym, 1) * 0.03 + qgeMod) + (gwtM[1] || 0) * 0.5,
    );
    const effMaskWing = Math.floor(
      maskWing * (0.9 + ((sym + 1) % 3) * 0.05 + qgeMod * 0.5) + (gwtM[2] || 0) * 0.5,
    );
    const qge = quakeQgeFactor(this.quakeFactor, 0.25);
    const qkMod = 1 + this.quakeFactor * 0.3 + qge * 0.1 + (ulgMix - 0.5) * 0.2 + qgeMod; // QGE/tensor/QEC corpus mix
    const finalEffArm = Math.floor(effMaskArm * qkMod);
    const finalEffLeg = Math.floor(maskLeg * (0.85 + (sym % 4) * 0.05) * qkMod);
    const qp = quakePerturb(this.quakeFactor, this.seed || 1); // actual call
    const hybridPulse = qp * (1 + (ulgMix - 0.5) * 0.1);

    // EYES: amp reactivity — global scale + per-eye pupil "focus" + iris shimmer + highlight glint
    // #141: eyes.scale is set once, below (with the brutal morph); the early write here was dead.
    const eyeChildren = this.eyes.children;
    for (let i = 0; i < eyeChildren.length; i++) {
      const e = eyeChildren[i]!;
      const on = i < effMaskEye ? 1.0 : 0.0;
      // actual libirrepWigner call + qge (Tsotchke mirrors/libirrep + quantum-quake) for eye jitter + scale
      const wAng = libirrepWigner(sym, i, 0.1 * Math.sin(t * 3 + i));
      // V120: eyes go WEIRD during a morph transition — each eyeball wobbles on its own phase.
      const eyeScale =
        on *
        (0.9 + 0.05 * wAng + (hybridPulse - 1) * 0.02) *
        (1 + mfx * 0.35 * Math.sin(t * 23 + i));
      e.scale.setScalar(eyeScale);
      // focus pupils (children[2] in the new layered eye: sclera, iris, pupil, highlight)
      const grp = e as THREE.Group;
      const pup = grp.children[2] as THREE.Object3D | undefined;
      if (pup) {
        const f =
          0.55 +
          0.45 *
            (0.5 + 0.5 * Math.sin(t * 5.3 + this.arousal * 2.7 + qWaveU * 2 + this.surprise * 3));
        // V120: pupil spasm during a morph — erratic per-eye dilation (the "weird odd scary" beat).
        const spasm = 1 + mfx * 0.8 * Math.sin(t * 19 + i * 2.6);
        pup.scale.setScalar(f * spasm * on);
        pup.rotation.y = Math.sin(t * 1.9 + i) * 0.11 * (0.3 + 0.7 * qs) * on + wAng * 0.05 * on;
      }
      // subtle highlight shimmer
      const hi = grp.children[3] as THREE.Object3D | undefined;
      if (hi) {
        hi.position.x = R * 0.025 + Math.sin(t * 2 + i) * 0.015 * on;
        hi.position.y = R * 0.035 + Math.cos(t * 1.7 + i) * 0.015 * on;
        hi.scale.setScalar(0.9 + 0.2 * Math.sin(t * 4 + i) * on);
      }
    }

    // GOAL5/EXTREME: wings flap with fourier + chaos + quantum (4-8 animated strips w/ wave)
    const flapBase =
      Math.sin(t * (2.2 + this.arousal * 1.8) + this.variant) * (0.6 + 0.7 * this.arousal) +
      qPulse * 0.3;
    const chFlap = 0.3 * (1.0 - Math.abs(2.0 * ((t * 0.7 + this.variant) % 1.0) - 1.0));
    const wingChildren = this.wings.children;
    for (let wi = 0; wi < wingChildren.length; wi++) {
      const w = wingChildren[wi]!;
      const on = wi < effMaskWing ? 1 : 0;
      const ph = wi * 0.7 + this.variant * 0.2 + qe * 2.1;
      const wS = on * (0.82 + 0.22 * Math.sin(t * 1.9 + wi + this.surprise * 4.0 + breath));
      (w as THREE.Mesh).scale.setScalar(wS);
      w.rotation.z =
        (wi - 3.5) * 0.36 +
        flapBase * (0.75 + 0.45 * Math.sin(t * 3.1 + ph)) * (1.0 + chFlap * 0.5) * on;
      // extra wave from quantum
      w.rotation.x = on * 0.1 * Math.sin(t * 4.2 + wi * 0.5 + qWaveU * 3);
    }

    // extra mouths (pulsing sub spheres or cones)
    const mouthChildren = this.mouths.children;
    for (let mi = 0; mi < mouthChildren.length; mi++) {
      const m = mouthChildren[mi]!;
      const on = mi < maskMouth ? 1 : 0;
      const mp =
        on *
        (0.65 + 0.55 * Math.sin(t * 3.7 + mi * 1.3 + this.u.uWave.value * 2.0 + alivePulse * 1.5));
      m.scale.setScalar(mp);
      (m as THREE.Mesh).rotation.y = t * (0.8 + mi * 0.3) + qPulse * 0.4 * on;
    }

    // LEGS: downward 4-6 tentacle lines/thin meshes that "step" via phase (deterministic)
    // quantum-quake + libirrep sym modulated final counts (Eshkol/Quake corpus into body morph)
    const legChildren = this.legs.children;
    for (let li = 0; li < legChildren.length; li++) {
      const leg = legChildren[li]!;
      const on = li < finalEffLeg ? 1 : 0;
      // libirrepWigner + quakePerturb (Tsotchke corpus) for leg phase/rot + quake aliveness
      const wLeg = libirrepWigner(sym, li, 0.2);
      const qPert =
        hybridPulse * (1 + (quakePerturb(this.quakeFactor, this.seed + li, 0.12) - 1) * 0.5); // use hybrid for more
      const phase =
        t * (1.7 + this.arousal * 0.9) * qPert +
        li * 1.25 +
        qm * 3.8 +
        cliffU * 2.4 +
        this.u.uWave.value;
      leg.scale.setScalar(on * (0.9 + 0.1 * Math.sin(t * 1.1 + li)));
      // step + wave tentacle
      leg.rotation.x = 1.48 + Math.sin(phase) * (0.38 + 0.22 * this.surprise) * on + wLeg * 0.1;
      // V120: tentacle-legs SHAKE during a morph transition (mfx term rests at 0 outside one).
      leg.rotation.z =
        Math.cos(phase * 0.65 + li) * 0.19 * on +
        ((li % 2) - 0.5) * 0.06 +
        mfx * Math.sin(t * 41 + li * 1.9) * 0.2 * on;
      leg.rotation.y = Math.sin(phase * 0.4) * 0.07 * on;
    }

    // Arm-writhe ∝ aggression + quantum (amped counts reactivity)
    // finalEffArm (libirrep+quake) influences effective splay count proxy for arms
    const armCountFactor = 0.7 + (finalEffArm % 8) * 0.04;
    const brutalStyleMorph = this.brutalism * (0.08 + this.brutalStyle * 0.035);
    const splay =
      1 +
      this.aggression * 0.4 +
      Math.sin(t * 3.0) * 0.05 * this.aggression +
      this.evoSpike * 0.18 +
      (armCountFactor - 1) * 0.1 +
      brutalStyleMorph * (1.0 + Math.sin(t * (0.8 + this.brutalStyle * 0.17)) * 0.35);
    this.arms.scale.setScalar(splay * (1 + mfx * 0.12 * Math.sin(t * 27)));
    this.arms.rotation.y =
      -t * spin * (0.5 + this.brutalism * (0.08 + this.brutalStyle * 0.035)) -
      this.morphSpinPhase * 0.6;
    this.arms.rotation.z =
      Math.sin(t * (0.33 + this.brutalStyle * 0.07)) * brutalStyleMorph +
      mfx * Math.sin(t * 31) * 0.14;
    // V120: spikes SHAKE during a morph transition (rotation.x rests at 0 when the envelope closes).
    this.arms.rotation.x = mfx * Math.sin(t * 37 + this.variant) * 0.12;

    this.eyes.scale.setScalar(beat * (1 + brutalStyleMorph * 0.65));
    this.cage.rotation.y = -t * (spin * 0.6);
    this.cage.rotation.z = t * 0.05;

    // Eye-blink: a global emissive flicker, brighter with dominance (the many-eyed stare). USER #11:
    // coefficients cut so 24 eyes at max state peak near ~3 (was ~10.7) — ACES no longer saturates
    // them to a blinding-white blob; with the deeper iris red the APEX reads as a dark body + bright
    // rim-eyes. Still a pure function of the deterministic sim signals (no rng), so replay is stable.
    this.eyeMat.emissiveIntensity =
      0.6 +
      this.dominance * 0.7 +
      Math.sin(t * 6.0) * 0.18 +
      this.dreamGlow * 0.4 +
      (this.evoGlow - 1) * 0.45 +
      phiU * 0.35 +
      qWaveU * 0.2 + // live quantum phi ignition (further trimmed so 24 eyes never white-blob)
      mfx * 1.1; // V120: the eyes FLASH while a morph transition runs (rests at 0 outside one)

    this.root.scale.setScalar(this.evoSize); // V48: evolution scales the whole colossus

    // Rings orbit on their own axes — the chrome mechanism never rests.
    // V120: during a morph transition the rings gyroscope wildly, then settle back to their exact
    // constructed tilt ((i·π)/3) as the envelope closes — accel/decel, no snap.
    for (let i = 0; i < this.rings.length; i++) {
      const ring = this.rings[i];
      if (ring) {
        ring.rotation.z = t * (0.3 + i * 0.15) * (1 + this.arousal + mfx * 2.2) + alivePulse * 0.05;
        ring.rotation.x = (i * Math.PI) / 3 + mfx * Math.sin(t * 11 + i * 2.1) * 0.5;
      }
    }
  }

  /** V120: play the BRUTAL morph-mutation transition — spin-up/decel, shader sweep, spike shake,
   *  pupil spasm. Idempotent mid-flight (restarts the envelope). Called by world.toggleBrutalism. */
  triggerMorphTransition(): void {
    this.morphFx = 0;
  }

  /** V120: the live morph-transition envelope 0..1 (for tests / inspection). */
  morphTransitionEnvelope(): number {
    return this.morphFxEnv;
  }

  /** V120: the live eye costume — pupil shape id, iris hue shift, sclera hex (for tests / inspection). */
  eyeCostume(): { pupilShape: number; irisShift: number; sclera: number } {
    return {
      pupilShape: this.u.uPupilShape.value as number,
      irisShift: this.u.uIrisShift.value as number,
      sclera: this.scleraMat.color.getHex(),
    };
  }

  /** V41: feed the player's steer. mode 0 autopilot · 1 assist · 2 manual; (x,y,z) world dir; active = key/stick held. */
  setControl(mode: number, x: number, y: number, z: number, active: boolean): void {
    this.ctrlMode = Number.isFinite(mode) ? Math.max(0, Math.min(2, Math.trunc(mode))) : 0;
    this.ctrlActive = active;
    // Input reaches this boundary from DOM CustomEvent detail as well as keyboard state. Reject
    // non-finite values and clamp oversized axes before they can poison position/camera vectors.
    this.ctrl.set(
      Number.isFinite(x) ? Math.max(-1, Math.min(1, x)) : 0,
      Number.isFinite(y) ? Math.max(-1, Math.min(1, y)) : 0,
      Number.isFinite(z) ? Math.max(-1, Math.min(1, z)) : 0,
    );
  }

  /** V41: the avatar's world position (for the chase / first-person camera). Writes + returns `out`. */
  worldPosition(out: THREE.Vector3): THREE.Vector3 {
    return out.copy(this.root.position);
  }

  /** Reposition the avatar to a finite world coordinate and damp velocity (#138). */
  recallTo(x: number, y: number, z: number): void {
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) return;
    this.pos.set(x, y, z);
    this.root.position.set(x, y, z);
    this.vel.multiplyScalar(0.15);
  }

  /** V41: the avatar's unit heading (velocity direction; falls back to +Z when still). Writes `out`. */
  heading(out: THREE.Vector3): THREE.Vector3 {
    out.copy(this.vel);
    if (out.lengthSq() < 1e-4) out.set(0, 0, 1);
    return out.normalize();
  }

  /** V46: fold the live SUPER-MIND's quantum aspects + dream state into the body's look. O(1).
   * Stores quantum vec for combinatronics masks in update. Computes qwave/phi/cliff proxy (clifford-ent like
   * via entanglement + phi blend) for multi-freq heartbeats in shader + geom.
   */
  setConsciousness(quantum: ArrayLike<number>, dreaming: number, hallucinating: number): void {
    for (let i = 0; i < 10; i++) this.quantum[i] = quantum[i] ?? 0;
    const morphology = this.quantum[5] ?? 0; // QUANTUM_ASPECTS index 5 = 'morphology'
    this.morphBoost = clampf(morphology * 0.6 + hallucinating * 0.4, 0, 1);
    this.dreamGlow = clampf(dreaming, 0, 1);
    // The apex's REM dream-state + hallucination now drive DISTINCT skin phenomena (not just the
    // morph/eye-glow): a slow oneiric aurora when dreaming, a chromatic fractal writhe when hallucinating.
    this.u.uDream.value = clampf(dreaming, 0, 1);
    this.u.uHallucinate.value = clampf(hallucinating, 0, 1);
    // GOAL5: quantum wave + morph drive alive pulses (reactive to superposition etc)
    const q0 = this.quantum[0] ?? 0,
      q1 = this.quantum[1] ?? 0,
      q5 = this.quantum[5] ?? 0,
      q8 = this.quantum[8] ?? 0,
      q9 = this.quantum[9] ?? 0;
    this.u.uWave.value = clampf(
      (this.u.uWave.value as number) * 0.6 + q0 * 0.3 + q8 * 0.25,
      0,
      1.2,
    );
    // quantum-wave + clifford-ent proxy (entangl-ish q[1] + phi proxy via q[9] blend)
    this.u.uQWave.value = clampf(q0 * 0.45 + q5 * 0.35 + q8 * 0.2 + this.quakeFactor * 0.2, 0, 1.8); // quantum-quake aliveness from Tsotchke corpus
    this.u.uPhi.value = clampf(dreaming * 0.55 + q9 * 0.45, 0, 1.0);
    this.cliffEnt = clampf(
      0.35 + 0.65 * Math.abs(Math.sin(q1 * 6.7 + q5 * 4.11 + this.variant)),
      0,
      1,
    );
    this.u.uCliff.value = this.cliffEnt;
  }

  /** V46: the writhe magnitude applied this frame (for tests / inspection). */
  morphFactor(): number {
    return this.lastMorph;
  }

  /** V48: fold the creature's EVOLUTION into its look — it grows, brightens, and grows spikes. */
  setEvolution(a: EvoAppearance): void {
    this.evoSize = clampf(a.sizeMul, 1, 6);
    this.evoGlow = clampf(a.glowMul, 1, 2.75);
    this.evoSpike = a.spikeBoost < 0 ? 0 : a.spikeBoost;
    // V64: the SKIN itself evolves. SuperEvolution.appearance() already computes a hue rotation, an
    // ascension aura and a milestone tier — previously dropped here — so the god-jewel surface now grows
    // more elaborate, hue-shifted and blazing as the monster levels (improving + uniquifying over time,
    // exactly as the directive demands). Folded into the shared shader uniforms. O(1), no alloc.
    this.evoAura = clampf(a.aura, 0, 1);
    this.evoTier = clampf(a.tier, 0, 10);
    this.evoHue = a.hueShift - Math.floor(a.hueShift); // wrap a rotation into [0,1)
    this.evoAscended = a.ascended === true;
    this.u.uEvoAura.value = this.evoAura;
    this.u.uEvoTier.value = this.evoTier;
    this.u.uEvoHue.value = this.evoHue;
    this.u.uAscended.value = this.evoAscended ? 1 : 0;
  }

  /** V48: the evolution scale applied to the whole body (for tests / inspection). */
  evolutionScale(): number {
    return this.evoSize;
  }

  /** V64: the evolution-driven skin parameters folded into the god-jewel surface (for tests / inspection). */
  evolutionSkin(): { aura: number; tier: number; hue: number; ascended: boolean } {
    return { aura: this.evoAura, tier: this.evoTier, hue: this.evoHue, ascended: this.evoAscended };
  }

  /**
   * BRUTALISM: crossfade the entire god-jewel skin toward a raw poured-concrete monolith — matte
   * (roughness→0.93), non-metallic, a board-formed + exposed-aggregate base colour, the iridescent glow
   * killed to a stark form-light, and the vertex morph quantized into hard slabs. `level` 0 = full jewel
   * (default, byte-identical to before), 1 = full brutalist. Folds into the shared shader uniform. O(1).
   */
  private updateMindColors(): void {
    const c = PLAN_RGB[this.plan];
    this.eyeMat.color.setRGB(c[0] * 0.16, c[1] * 0.16, c[2] * 0.16);
    (this.eyeMat.emissive as THREE.Color).setRGB(c[0], c[1], c[2]);
    this.cageMat.color.setRGB(0.4 + c[0] * 0.5, 0.4 + c[1] * 0.5, 0.5 + c[2] * 0.4);
    const b = this.brutalism;
    if (b > 0) {
      const target = SB_STYLE_COLORS[this.brutalStyle] ?? SB_CONCRETE;
      const targetEmissive = SB_STYLE_EMISSIVE[this.brutalStyle] ?? SB_CONCRETE_DARK;
      this.eyeMat.color.lerp(target, b);
      (this.eyeMat.emissive as THREE.Color).lerp(targetEmissive, b);
      this.cageMat.color.lerp(target, b);
    }
  }

  /**
   * BRUTALISM: crossfade the entire god-jewel skin toward a raw poured-concrete monolith — matte
   * (roughness→0.93), non-metallic, a board-formed + exposed-aggregate base colour, the iridescent glow
   * killed to a stark form-light, and the vertex morph quantized into hard slabs. `level` 0 = full jewel
   * (default, byte-identical to before), 1 = full brutalist. Folds into the shared shader uniform. O(1).
   */
  private brutalAppliedLevel = -1;
  private brutalAppliedStyle = -1;

  setBrutalism(level: number): void {
    const clamped = clampf(level, 0, 1);
    if (clamped === this.brutalAppliedLevel && this.brutalStyle === this.brutalAppliedStyle) {
      return;
    }
    this.brutalAppliedLevel = clamped;
    this.brutalAppliedStyle = this.brutalStyle;
    this.brutalism = clamped;
    this.u.uBrutalism.value = this.brutalism;
    // BRUTALISM: crossfade the STATIC appendage materials (arms/wings/mouths/legs/chrome rings) from
    // their captured base toward concrete so the whole apex body goes monolithic, not just the core
    // god-jewel shader. Stateless — always lerps FROM the base, so level 0 restores EXACTLY (the static
    // materials carry no other animation on their colour). The plan-coloured eyes/cage are crossfaded
    // in setMind (re-set from the plan each cadence). Called every frame by world.ts. O(appendages).
    const b = this.brutalism;
    const target = SB_STYLE_COLORS[this.brutalStyle] ?? SB_CONCRETE;
    const targetEmissive = SB_STYLE_EMISSIVE[this.brutalStyle] ?? SB_CONCRETE_DARK;
    for (let i = 0; i < this.brutalStatic.length; i++) {
      const e = this.brutalStatic[i]!;
      e.mat.color.copy(e.base).lerp(target, b);
      e.mat.emissive.copy(e.baseEmissive).lerp(targetEmissive, b);
    }
    // V120 EYE COSTUME: each BRUTAL style re-shapes + re-colors every eye — pupil SHAPE, iris hue,
    // sclera tint (REPRESSIONISM = near-white sclera + tiny black pinpoint pupils). Lerped from the
    // captured base by `b`, so OFF restores the variant's resting eye exactly (never compounds).
    const eyeStyle = SB_EYE_STYLE[this.brutalStyle] ?? SB_EYE_STYLE[0]!;
    this.u.uPupilShape.value = b > 0.5 ? eyeStyle.shape : this.variant % 6;
    const restShift = frac(this.variant * 0.61803);
    this.u.uIrisShift.value = restShift + (eyeStyle.irisShift - restShift) * b;
    this.scleraMat.color.copy(this.scleraBase).lerp(eyeStyle.sclera, b);
    this.updateMindColors();
  }

  /** BRUTALISM: the current concrete crossfade applied to the skin (for tests / inspection). */
  brutalismFactor(): number {
    return this.brutalism;
  }

  /**
   * V109: set the active BRUTAL style variant (0-4). Super-creature shaders use this to swap the
   * poured-concrete palette into NOUVEAUNESS/ROCOCOGOLOGY/COSMICMORPHISM/REPRESSIONISM looks.
   */
  setBrutalStyle(idx: number): void {
    const val = Math.max(0, Math.min(4, Math.floor(idx)));
    if (this.brutalStyle !== val) {
      this.brutalStyle = val;
      this.u.uBrutalStyle.value = val;
    }
    this.setBrutalism(this.brutalism);
  }

  /** V109: current BRUTAL style variant (for tests / inspection). */
  brutalStyleIdx(): number {
    return this.brutalStyle;
  }

  /** Free GPU resources (world reset). */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.bigTreeControlled = false;
    this.hunting = false;
    this.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      // Dispose every material the body owns (core / pupil / arm / wing / mouth / leg / ring / eye /
      // cage). They are all constructed locally per body, so this is leak-safe; three.js dispose() is
      // idempotent for the few materials shared across sibling meshes (wings, legs). Previously only
      // eye/arm/cage were freed, leaking 6 materials' GPU programs on every body teardown / world reset.
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) for (const x of mat) x?.dispose();
      else mat?.dispose();
    });
    this.eyeMat.dispose();
    this.scleraMat.dispose();
    this.armMat.dispose();
    this.cageMat.dispose();
    this.root.removeFromParent();
  }
}
