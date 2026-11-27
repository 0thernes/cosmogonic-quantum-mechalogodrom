import { describe, expect, test } from 'bun:test';
import {
  baseDigits,
  catalyticBalancedMultilinearProduct,
  catalyticDigitSumDichotomy,
  catalyticFrobeniusCollapseChar2,
  catalyticStreamingFrequencyMoment,
  CatalyticXorArena,
  digitSum,
  executeCatalyticR3Program,
  lucasBinomModP,
  PROGRAMS_R3,
} from '../src/math/catalytic-register';
import { zigInstancedMatrixVitalsPack } from '../src/math/zig-bridge';

describe('Catalytic Computing & Register Programs (catalytic-register-frontiers T1-T4 + Zig 0.17.0 WASM)', () => {
  test('Theorem T1 / T1a-T1d: base-p digit-sum dichotomy and Lucas modular binomials', () => {
    expect(baseDigits(5, 19)).toEqual([4, 3]); // 19 = 4 + 3*5
    expect(digitSum(5, 19)).toBe(7);
    expect(lucasBinomModP(10, 3, 7n)).toBe(120n % 7n);
    expect(lucasBinomModP(10, 3, 0n)).toBe(120n);

    // T1a: x^(p^m) in 2 accesses (s_p(p^m) = 1 <= min(p-1, 2-1))
    const t1a = catalyticDigitSumDichotomy(5, 25, 2);
    expect(t1a.feasible).toBe(true);
    expect(t1a.classification).toBe('T1a-frobenius-2-access');

    // T1b: F_2 saturation — x^3 impossible over F_2 for all t >= 0 (s_2(3) = 2 > 2-1 = 1)
    const t1b = catalyticDigitSumDichotomy(2, 3, 100);
    expect(t1b.feasible).toBe(false);
    expect(t1b.classification).toBe('T1b-f2-saturation-impossible');

    // T1c: universal threshold s_p(d) >= p impossible for all t
    const t1c = catalyticDigitSumDichotomy(3, 8, 50); // 8 = 2 + 2*3 => s_3(8) = 4 >= 3
    expect(t1c.feasible).toBe(false);
    expect(t1c.classification).toBe('T1c-universal-threshold-impossible');

    // T1d: char-0 recovery when 2 <= d < p (x^d feasible iff t >= d + 1)
    expect(catalyticDigitSumDichotomy(7, 4, 4).feasible).toBe(false);
    expect(catalyticDigitSumDichotomy(7, 4, 5).feasible).toBe(true);
    expect(catalyticDigitSumDichotomy(7, 4, 5).classification).toBe('T1d-char0-recovery');
  });

  test('Theorem T2: strictly bilinear 2-access Frobenius collapse over characteristic-2 rings', () => {
    // Over GF(2)[z]/(z^4 + z + 1) (fieldPoly = 0b10011n = 19n), compute x^(2^3) = x^8 in 4 regs, 10 ops, 2 accesses
    const res = catalyticFrobeniusCollapseChar2(0b0110n, 3, [0b1011n, 0b1101n, 0b0101n], 0b10011n);
    expect(res.registerCount).toBe(4);
    expect(res.bilinearOpCount).toBe(10); // 4k - 2 = 10
    expect(res.inputAccesses).toBe(2);
    expect(res.catalyticRestored).toBe(true);
    expect(res.computedValue).toBe(res.expectedValue);

    // Unreduced input deg(x) >= deg(fieldPoly) reduces properly mod fieldPoly
    const unreduced = catalyticFrobeniusCollapseChar2(0b10110n, 2, [0b11001n, 0b00111n], 0b10011n);
    expect(unreduced.catalyticRestored).toBe(true);
    expect(unreduced.computedValue).toBe(unreduced.expectedValue);
    expect(unreduced.computedValue).toBeLessThan(16n);
  });

  test('Theorems T3a-T3g: all 3-register Pascal-row shear loops prog4_x5 .. prog9_x15 compute x^(2t-3) and restore (tau1, tau2)', () => {
    const ts = [4, 5, 6, 7, 8, 9] as const;
    for (const t of ts) {
      const resMod = executeCatalyticR3Program(t, 17n, 314159n, 271828n, 1000003n, 999n);
      expect(resMod.degree).toBe(2 * t - 3);
      expect(resMod.catalyticRestored).toBe(true);
      expect(resMod.exactMatch).toBe(true);
      expect(resMod.computedDeltaR0).toBe(resMod.expectedPower);

      // Characteristic-0 exact integer ring Z (modulus = 0n)
      const resInt = executeCatalyticR3Program(t, 3n, -7n, 11n, 0n, 42n);
      expect(resInt.catalyticRestored).toBe(true);
      expect(resInt.exactMatch).toBe(true);
      expect(resInt.computedDeltaR0).toBe(3n ** BigInt(2 * t - 3));
    }
    // Global integer optimality T3f: log_13(8) < log_{2t-3}(t) for all tested t != 8
    const optExp = PROGRAMS_R3[8].exponent;
    for (const t of [4, 5, 6, 7, 9] as const) {
      expect(optExp).toBeLessThan(PROGRAMS_R3[t].exponent);
    }
  });

  test('Theorem T3i & Zig WASM Kernel 19: zero-write-wear 4-register catalytic streaming frequency moments F_7(f)', () => {
    const stream = [2, 3, 5, 7, 11];
    const tsRes = catalyticStreamingFrequencyMoment(stream, 5, 1000003n);
    expect(tsRes.degree).toBe(7);
    expect(tsRes.catalyticRestored).toBe(true);
    expect(tsRes.exactMatch).toBe(true);

    const wasmRes = CatalyticXorArena.streamMomentF7Wasm(new Int32Array(stream), 1000003n);
    expect(wasmRes.allCatalyticRestored).toBe(true);
    expect(wasmRes.momentModP).toBe(tsRes.momentValue);
  });

  test('Theorem T4: balanced zero-workspace bilinear multilinear product matches (7d^2 - 4)/3 ops and restores all catalytic registers', () => {
    for (const inputs of [
      [3, 5],
      [3, 5, 7, 11],
      [2, 3, 5, 7, 11, 13, 17, 19],
    ]) {
      const d = inputs.length;
      const expectedProd = inputs.reduce((acc, v) => acc * BigInt(v), 1n);
      const res = catalyticBalancedMultilinearProduct(inputs, [19, 23, 29, 31, 37, 41], 0n);
      expect(res.d).toBe(d);
      expect(res.registerCount).toBe(Math.log2(d) + 2);
      expect(res.primitiveOpCount).toBe((7 * d * d - 4) / 3);
      expect(res.primitiveOpCount).toBe(res.expectedOpCount);
      expect(res.catalyticRestored).toBe(true);
      expect(res.exactMatch).toBe(true);
      expect(res.computedDeltaR0).toBe(expectedProd);
    }
  });

  test('CatalyticXorArena & Zig WASM Kernel 20/21: reversible in-place buffer fold and instanced Matrix4+Vitals pack', () => {
    const liveBuffer = new Uint32Array([0x12345678, 0x9abcdef0, 0xdeadbeef, 0xcafebabe]);
    const snapshot = new Uint32Array(liveBuffer);
    const work = new Uint32Array([0xa5a5a5a5, 0x5a5a5a5a, 0x0f0f0f0f, 0xf0f0f0f0]);
    const fold = CatalyticXorArena.foldAndRestoreInPlace(liveBuffer, work);
    expect(fold.restored).toBe(true);
    expect(fold.preHash).toBe(fold.postHash);
    expect(fold.foldedHash).not.toBe(fold.preHash);
    expect(Array.from(liveBuffer)).toEqual(Array.from(snapshot));

    const tr = new Float32Array([5, -3, 12, 0, 0, 0, 1, 1.5, 1.5, 1.5]);
    const vr = new Float32Array([80, 20, 100, 0.6, 0.1]);
    const mat = new Float32Array(16);
    const vit = new Float32Array(4);
    expect(zigInstancedMatrixVitalsPack(tr, vr, mat, vit, 1)).toBe(1);
    expect(mat[0]).toBeCloseTo(1.5, 6);
    expect(mat[12]).toBeCloseTo(5, 6);
    expect(mat[13]).toBeCloseTo(-3, 6);
    expect(mat[14]).toBeCloseTo(12, 6);
    expect(vit[0]).toBeCloseTo(0.8, 6);
    expect(vit[1]).toBeCloseTo(0.2, 6);
    expect(vit[2]).toBeCloseTo(0.6, 6);
    expect(vit[3]).toBeCloseTo(0.8, 6);
  });
});
