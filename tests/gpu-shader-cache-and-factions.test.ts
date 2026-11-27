/**
 * Regression suite for Cycle 2/3 zero-degradation GPU/CPU optimizations and errata consistency:
 *  1. `decideFactionInto` is bit-identical to `decideFaction` across all 8 factions & FSM transitions.
 *  2. Shader `customProgramCacheKey` discipline prevents cold-start duplicate PBR shader compilation
 *     on Archon god-jewel bodies, monoliths, living ground, and alien vegetation.
 *  3. `LICENSE` copyright holder names the individual author (no unformed corporate entity).
 */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { mulberry32 } from '../src/math/rng';
import {
  decideFaction,
  decideFactionInto,
  FACTION_COUNT,
  type FactionDecision,
  type FactionPercept,
} from '../src/sim/factions';

describe('Cycle 2/3 hardening — zero-alloc factions, shader cache discipline & errata truth', () => {
  test('decideFactionInto matches decideFaction identically across all 8 factions and FSM states', () => {
    const pRng = mulberry32(0xface2026);
    const out: FactionDecision = { intent: 'wander', nextState: 0 };
    for (let trial = 0; trial < 40; trial++) {
      const p: FactionPercept = {
        threat: pRng(),
        crowd: pRng(),
        energy: pRng(),
        kin: pRng(),
        resource: pRng(),
        novelty: pRng(),
      };
      for (let faction = 0; faction < FACTION_COUNT; faction++) {
        for (let fsm = 0; fsm < 4; fsm++) {
          const seed = ((trial * 97 + faction * 13 + fsm) >>> 0) + 1;
          const ref = decideFaction(faction, p, mulberry32(seed), fsm);
          const got = decideFactionInto(out, faction, p, mulberry32(seed), fsm);
          expect(got).toBe(out);
          expect(got.intent).toBe(ref.intent);
          expect(got.nextState).toBe(ref.nextState);
        }
      }
    }
  });

  test('PBR shader patches use stable program cache keys (no per-seed/per-hue GLSL explosion)', () => {
    const superBody = readFileSync('src/sim/super-body.ts', 'utf8');
    expect(superBody).toContain("mat.customProgramCacheKey = () => 'godjewel_v1'");
    expect(superBody).not.toContain("'godjewel_' + variant + '_' + seed");

    const envSrc = readFileSync('src/sim/environment.ts', 'utf8');
    expect(envSrc).toContain("mat.customProgramCacheKey = () => 'monolithSkinV109'");
    expect(envSrc).toContain('uniform float uMonoHue;');
    expect(envSrc).not.toContain('${hue.toFixed(5)}');
    expect(envSrc).toContain(
      "this.groundMaterial.customProgramCacheKey = () => 'cqmLivingGroundV1'",
    );

    const vegSrc = readFileSync('src/sim/vegetation.ts', 'utf8');
    expect(vegSrc).toContain("mat.customProgramCacheKey = () => 'alienVegetationV1'");

    const postfxSrc = readFileSync('src/core/postfx.ts', 'utf8');
    expect(postfxSrc).toContain('get needsComposer(): boolean');
  });

  test('LICENSE names the individual author rather than an unformed LLC or Corp', () => {
    const license = readFileSync('LICENSE', 'utf8');
    expect(license).toContain('Copyright (c) 2026 Alexander Stephen Donahue (0thernes)');
    expect(license).not.toContain('0thernes LLC');
    expect(license).not.toContain('0thernes Corp');
  });
});
