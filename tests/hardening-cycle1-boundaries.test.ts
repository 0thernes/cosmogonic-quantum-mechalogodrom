/**
 * Cycle 1 Hardening Regression Suite — Finite/NaN boundary safety & contract checks.
 *
 * Verifies every numerical boundary bug discovered during Cycle 1 of the three-cycle
 * hardening audit:
 *   1. `clamp` / `clamp01` / `sentienceTier` never pass `NaN` through.
 *   2. `SuperMind.think()` sanitizes non-finite percepts and never throws inside `vqeEnergyProxy`.
 *   3. `vqeEnergyProxy` handles `NaN`/`±Infinity` angles and weights cleanly.
 *   4. `GlyphBrainBatch.thinkAll()` never propagates `NaN` from non-finite sensory channels.
 *   5. `MechalogodromBrain.tick()` and `stdpWeightDelta()` never produce `NaN` on non-finite inputs.
 *   6. `stepOct2026WaveSubstrates()` and `evaluateSbnnMinsrStep()` stay finite on non-finite inputs.
 *   7. `SpatialHash` guards non-finite insert/query coordinates cleanly (no `NaN` buckets or infinite rings).
 */
import { describe, expect, test } from 'bun:test';
import { mulberry32 } from '../src/math/rng';
import { clamp, clamp01, sentienceTier } from '../src/math/scalar';
import { SpatialHash } from '../src/math/spatial-hash';
import { GlyphBrainBatch } from '../src/sim/glyph-brain';
import { MechalogodromBrain, stdpWeightDelta } from '../src/sim/mechalogodrom-brain';
import { vqeEnergyProxy } from '../src/sim/moonlab-vqe';
import { SuperMind } from '../src/sim/super-mind';
import { evaluateSbnnMinsrStep, stepOct2026WaveSubstrates } from '../src/sim/tsotchke-oct2026-wave';

type SuperPercept = Parameters<SuperMind['think']>[0];

describe('Cycle 1 hardening — NaN / non-finite numerical boundaries', () => {
  test('scalar clamp, clamp01, and sentienceTier map NaN safely and preserve finite outputs', () => {
    expect(clamp01(Number.NaN)).toBe(0);
    expect(clamp01(Number.NEGATIVE_INFINITY)).toBe(0);
    expect(clamp01(Number.POSITIVE_INFINITY)).toBe(1);
    expect(clamp01(-0)).toBe(0);
    expect(clamp01(0.42)).toBe(0.42);

    expect(clamp(Number.NaN, -3, 7)).toBe(-3);
    expect(clamp(Number.NEGATIVE_INFINITY, -3, 7)).toBe(-3);
    expect(clamp(Number.POSITIVE_INFINITY, -3, 7)).toBe(7);
    expect(clamp(2.5, -3, 7)).toBe(2.5);

    expect(sentienceTier(Number.NaN)).toBe('DORMANT');
    expect(sentienceTier(Number.NEGATIVE_INFINITY)).toBe('DORMANT');
    expect(sentienceTier(Number.POSITIVE_INFINITY)).toBe('TRANSCENDENT');
  });

  test('vqeEnergyProxy stays finite and non-throwing on non-finite inputs', () => {
    const a = vqeEnergyProxy(Number.NaN, Number.POSITIVE_INFINITY, Number.NaN);
    expect(Number.isFinite(a)).toBe(true);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThanOrEqual(1);
  });

  test('SuperMind.think sanitizes non-finite percept fields without crashing VQE', () => {
    const mind = new SuperMind(mulberry32(1337));
    const badPercept: SuperPercept = {
      energy: Number.NaN,
      threat: Number.POSITIVE_INFINITY,
      crowding: Number.NEGATIVE_INFINITY,
      chaos: Number.NaN,
      wealthRel: Number.NaN,
      preyClose: Number.NaN,
      rivalClose: Number.NaN,
      pull: Number.NaN,
      light: Number.NaN,
      sound: Number.NaN,
      phase: Number.NaN,
    };
    const intent = mind.think(badPercept, 'full');
    expect(Number.isFinite(intent.move.x)).toBe(true);
    expect(Number.isFinite(intent.aggression)).toBe(true);
    expect(Number.isFinite(intent.deception)).toBe(true);
    expect(Number.isFinite(intent.dominance)).toBe(true);
    expect(Number.isFinite(intent.curiosity)).toBe(true);
    expect(Number.isFinite(intent.consciousness.phi)).toBe(true);
  });

  test('GlyphBrainBatch.thinkAll remains finite when fed non-finite sensory channels', () => {
    const batch = new GlyphBrainBatch(42, [0, 1, 2]);
    const bad = new Float32Array([
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      Number.NaN,
      0.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      0.2,
    ]);
    const snaps = batch.thinkAll(bad);
    for (const i of [0, 1, 2]) {
      const sn = snaps[i]!;
      expect(Number.isFinite(sn.activity)).toBe(true);
      expect(Number.isFinite(sn.novelty)).toBe(true);
      expect(Number.isFinite(sn.valence)).toBe(true);
    }
  });

  test('MechalogodromBrain.tick and stdpWeightDelta remain finite on non-finite inputs', () => {
    expect(stdpWeightDelta(Number.NaN)).toBe(0);
    expect(stdpWeightDelta(2, 0.02, 0.021, Number.NaN)).toBe(0);

    const brain = new MechalogodromBrain(777);
    const snap = brain.tick({
      fusion: Number.NaN,
      dimension: Number.POSITIVE_INFINITY,
      power: Number.NaN,
      chaos: Number.NEGATIVE_INFINITY,
      warp: Number.NaN,
      apexVitality: Number.NaN,
      apexTranscendence: Number.NaN,
      apexAgony: Number.NaN,
      variantGeometry: new Float32Array(10).fill(Number.NaN),
    });
    expect(Number.isFinite(snap.activity)).toBe(true);
    expect(Number.isFinite(snap.strangeness)).toBe(true);
    expect(Number.isFinite(snap.consciousnessProxy)).toBe(true);
    expect(Number.isFinite(snap.plasticity)).toBe(true);
    expect(Number.isFinite(snap.fusion)).toBe(true);
  });

  test('Tsotchke Oct 2026 wave substrates stay finite on non-finite inputs', () => {
    const minsr = evaluateSbnnMinsrStep(
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NaN,
      Number.NaN,
    );
    expect(Number.isFinite(minsr.updateNorm)).toBe(true);
    expect(Number.isFinite(minsr.meanEnergy)).toBe(true);

    const tel = stepOct2026WaveSubstrates(
      Number.NaN,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NaN,
    );
    expect(Number.isFinite(tel.geoRefineAspectQuality)).toBe(true);
    expect(Number.isFinite(tel.bonsaiRetainedFidelity)).toBe(true);
    expect(Number.isFinite(tel.moonlabAnnealExpectedEnergy)).toBe(true);
    expect(Number.isFinite(tel.qgtlBerryCurvature)).toBe(true);
    expect(Number.isFinite(tel.eshkolDivergence)).toBe(true);
    expect(Number.isFinite(tel.sbnnMinsrUpdateNorm)).toBe(true);
  });

  test('SpatialHash ignores non-finite inserts and returns empty on non-finite queries', () => {
    const grid = new SpatialHash<{ id: number; position: { x: number; z: number } }>(8);
    grid.insert({ id: 1, position: { x: Number.NaN, z: 0 } });
    grid.insert({ id: 2, position: { x: 0, z: Number.POSITIVE_INFINITY } });
    grid.insert({ id: 3, position: { x: 4, z: 4 } });

    expect(grid.query(Number.NaN, 0, 10)).toHaveLength(0);
    expect(grid.query(4, 4, Number.POSITIVE_INFINITY)).toHaveLength(0);
    expect(grid.query(4, 4, -5)).toHaveLength(0);
    expect(grid.queryNearFirst(Number.NaN, 0, 10, 8, 1)).toHaveLength(0);
    expect(grid.queryCells(Number.NaN, 0, 10)).toHaveLength(0);

    const valid = grid.query(4, 4, 8);
    expect(valid.map((item) => item.id)).toEqual([3]);
  });
});
