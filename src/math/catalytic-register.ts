/**
 * Catalytic Computing & Register Programs (`src/math/catalytic-register.ts`)
 *
 * Implements exact-arithmetic passive catalytic register programs and reversible in-place
 * catalytic workspace borrowing from Alexander S. Donahue's `catalytic-register-frontiers`
 * (Zenodo `10.5281/zenodo.24517198`, extending Vinciguerra `arXiv:2609.18692` and
 * Alekseev et al. MFCS 2025 `arXiv:2504.17412` / Buhrman et al. STOC 2014):
 *
 *   - **Theorem T1 (`catalyticDigitSumDichotomy` & `lucasBinomModP`):** Complete base-p
 *     digit-sum dichotomy for passive 2-register programs over F_p:
 *       f in RP_{F_p}^{pass}(2, t) <==> forall d >= 2 with alpha_d != 0, s_p(d) <= min(p - 1, t - 1).
 *     Includes T1a (x^(p^m) in 2 accesses), T1b (F_2 saturation: x^3 impossible for all t >= 0),
 *     T1c (universal threshold s_p(d) >= p), and T1d (char-0 recovery 2 <= d < p => t >= d + 1).
 *   - **Theorem T2 (`catalyticFrobeniusCollapseChar2`):** Strictly bilinear 2-access Frobenius
 *     collapse x^(2^k) over characteristic-2 commutative rings in k + 1 registers and 4k - 2
 *     bilinear ops with exact restoration of all borrowed catalytic registers.
 *   - **Theorems T3a-T3g (`PROGRAMS_R3` & `executeCatalyticR3Program`):** Literal 3-register
 *     passive Pascal-row shear loops for t in {4, 5, 6, 7, 8, 9} -> x^{2t-3} (including
 *     compact practical `prog5_x7` [D_5 = 576, log_7 5 ~= 0.82709] and integer-optimal
 *     `prog8_x13` [log_13 8 ~= 0.81071]), restoring (R_1, R_2) = (tau_1, tau_2).
 *   - **Theorems T3h & T3i (`catalyticStreamingFrequencyMoment`):** Zero-write-wear catalytic
 *     streaming frequency moments F_D(f) = sum_i f_i^D (mod m) in 4 registers with zero heap
 *     workspace and bit-identical restoration of catalytic registers (R_1, R_2, R_3).
 *   - **Theorem T4 (`catalyticBalancedMultilinearProduct`):** Balanced zero-workspace bilinear
 *     multilinear product x_0 * ... * x_{d-1} (d = 2^k) in log_2 d + 2 registers and
 *     (7d^2 - 4)/3 strictly distinct-operand bilinear updates.
 *   - **Catalytic In-Place Workspace (`CatalyticXorArena`):** Borrows existing live simulation
 *     TypedArrays in-place via reversible XOR group injection (tau_i <- tau_i ^ w_i) and
 *     uncomputes w_i to restore tau_i bit-for-bit with zero heap allocation.
 */

import { zigCatalyticProg5X7Stream, zigCatalyticXorArenaFold } from './zig-bridge';

export interface CatalyticR3Step {
  readonly terms: ReadonlyArray<readonly [number, number, bigint]>;
  readonly qNext: bigint;
  readonly alpha: bigint;
}

export interface CatalyticR3ProgramSpec {
  readonly id: string;
  readonly label: string;
  readonly theorem: string;
  readonly t: 4 | 5 | 6 | 7 | 8 | 9;
  readonly degree: 5 | 7 | 9 | 11 | 13 | 15;
  readonly shearDeg: number;
  readonly D: bigint;
  readonly badPrimes: readonly bigint[];
  readonly exponent: number;
  readonly steps: readonly CatalyticR3Step[];
}

export interface CatalyticR3ExecutionResult {
  readonly programId: string;
  readonly t: number;
  readonly degree: number;
  readonly x: bigint;
  readonly modulus: bigint;
  readonly expectedPower: bigint;
  readonly computedDeltaR0: bigint;
  readonly finalRegisters: readonly [bigint, bigint, bigint];
  readonly initialCatalytic: readonly [bigint, bigint];
  readonly catalyticRestored: boolean;
  readonly exactMatch: boolean;
}

export interface CatalyticStreamingMomentResult {
  readonly degree: 5 | 7 | 9 | 11 | 13 | 15;
  readonly modulus: bigint;
  readonly streamLength: number;
  readonly momentValue: bigint;
  readonly expectedMomentValue: bigint;
  readonly finalRegisters: readonly [bigint, bigint, bigint, bigint];
  readonly initialCatalytic: readonly [bigint, bigint, bigint];
  readonly catalyticRestored: boolean;
  readonly exactMatch: boolean;
}

export interface CatalyticDigitSumVerdict {
  readonly prime: bigint;
  readonly degree: bigint;
  readonly budgetT: number;
  readonly digitSum: number;
  readonly maxAllowedDigitSum: number;
  readonly feasible: boolean;
  readonly classification:
    | 'T1a-frobenius-2-access'
    | 'T1b-f2-saturation-impossible'
    | 'T1c-universal-threshold-impossible'
    | 'T1d-char0-recovery'
    | 'T1-general-dichotomy';
}

export interface CatalyticFrobeniusChar2Result {
  readonly k: number;
  readonly registerCount: number;
  readonly bilinearOpCount: number;
  readonly inputAccesses: 2;
  readonly computedValue: bigint;
  readonly expectedValue: bigint;
  readonly catalyticRestored: boolean;
}

export interface CatalyticMultilinearProductResult {
  readonly d: number;
  readonly k: number;
  readonly registerCount: number;
  readonly primitiveOpCount: number;
  readonly expectedOpCount: number;
  readonly computedDeltaR0: bigint;
  readonly expectedProduct: bigint;
  readonly catalyticRestored: boolean;
  readonly exactMatch: boolean;
}

export function modPos(a: bigint, m: bigint): bigint {
  if (m === 0n) return a;
  const r = a % m;
  return r < 0n ? r + m : r;
}

export function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

export function modInvBig(a: bigint, m: bigint): bigint {
  if (m <= 1n) throw new RangeError(`Modulus ${m} has no modular inverses`);
  const norm = modPos(a, m);
  if (norm === 0n) throw new RangeError('Zero has no modular inverse');
  let t = 0n;
  let newT = 1n;
  let r = m;
  let newR = norm;
  while (newR !== 0n) {
    const q = r / newR;
    const nextT = t - q * newT;
    t = newT;
    newT = nextT;
    const nextR = r - q * newR;
    r = newR;
    newR = nextR;
  }
  if (r !== 1n) {
    throw new RangeError(`Element ${a} is not invertible mod ${m} (gcd=${r})`);
  }
  return t < 0n ? t + m : t;
}

export function modPowBig(base: bigint, exp: bigint | number, m: bigint): bigint {
  let e = BigInt(exp);
  if (e < 0n) throw new RangeError('Negative exponent not supported');
  let res = m === 0n ? 1n : 1n % m;
  let b = m === 0n ? base : modPos(base, m);
  while (e > 0n) {
    if ((e & 1n) === 1n) res = m === 0n ? res * b : modPos(res * b, m);
    b = m === 0n ? b * b : modPos(b * b, m);
    e >>= 1n;
  }
  return res;
}

/** LSB-first base-p digit expansion matching Lean `Catalytic.baseDigits`. */
export function baseDigits(p: bigint | number, n: bigint | number): number[] {
  const base = BigInt(p);
  let cur = BigInt(n);
  if (base < 2n) throw new RangeError('Base must be >= 2');
  if (cur < 0n) throw new RangeError('Digit expansion requires n >= 0');
  const digits: number[] = [];
  while (cur >= base) {
    digits.push(Number(cur % base));
    cur /= base;
  }
  digits.push(Number(cur));
  return digits;
}

/** Sum of base-p digits s_p(n). */
export function digitSum(p: bigint | number, n: bigint | number): number {
  const ds = baseDigits(p, n);
  let sum = 0;
  for (let i = 0; i < ds.length; i++) sum += ds[i]!;
  return sum;
}

/** Exact Lucas binomial C(n, k) mod p for prime p (or exact integer C(n, k) when p === 0n). */
export function lucasBinomModP(n: bigint | number, k: bigint | number, p: bigint): bigint {
  let nb = BigInt(n);
  let kb = BigInt(k);
  if (kb < 0n || kb > nb) return 0n;
  if (p === 0n) {
    if (kb > nb - kb) kb = nb - kb;
    let res = 1n;
    for (let i = 1n; i <= kb; i++) {
      res = (res * (nb - kb + i)) / i;
    }
    return res;
  }
  let res = 1n;
  while (nb > 0n || kb > 0n) {
    const ni = nb % p;
    const ki = kb % p;
    if (ki > ni) return 0n;
    let num = 1n;
    let den = 1n;
    for (let i = 0n; i < ki; i++) {
      num = (num * (ni - i)) % p;
      den = (den * (i + 1n)) % p;
    }
    res = (res * num * modInvBig(den, p)) % p;
    nb /= p;
    kb /= p;
  }
  return res;
}

/**
 * Theorem T1 / T1a-T1d: Complete Base-p Digit-Sum Dichotomy for RP_{F_p}^{pass}(2, t).
 */
export function catalyticDigitSumDichotomy(
  pInput: bigint | number,
  dInput: bigint | number,
  budgetT: number,
): CatalyticDigitSumVerdict {
  const p = BigInt(pInput);
  const d = BigInt(dInput);
  if (p < 2n) throw new RangeError('Prime p must be >= 2');
  const t = Math.max(0, Math.trunc(budgetT));
  const sp = digitSum(p, d);
  const maxAllowed = Math.min(Number(p - 1n), t - 1);
  const feasible = d <= 1n ? t >= 1 : sp <= maxAllowed;

  let classification: CatalyticDigitSumVerdict['classification'] = 'T1-general-dichotomy';
  if (p === 2n && d === 3n) {
    classification = 'T1b-f2-saturation-impossible';
  } else if (sp === 1 && t >= 2) {
    classification = 'T1a-frobenius-2-access';
  } else if (BigInt(sp) >= p) {
    classification = 'T1c-universal-threshold-impossible';
  } else if (d >= 2n && d < p) {
    classification = 'T1d-char0-recovery';
  }

  return {
    prime: p,
    degree: d,
    budgetT: t,
    digitSum: sp,
    maxAllowedDigitSum: maxAllowed,
    feasible,
    classification,
  };
}

/**
 * Theorem T2: Strictly Bilinear 2-Access Frobenius Collapse over Characteristic-2 Rings (GF(2)^m).
 * Computes x^(2^k) in k + 1 registers, 4k - 2 bilinear operations, and 2 input accesses,
 * cleanly restoring all borrowed catalytic registers.
 */
export function catalyticFrobeniusCollapseChar2(
  xMask: bigint,
  k: number,
  catalyticTaus: readonly bigint[],
  fieldPoly?: bigint,
): CatalyticFrobeniusChar2Result {
  const steps = Math.max(1, Math.min(16, Math.trunc(k)));
  const regCount = steps + 1;
  const regs: bigint[] = Array.from({ length: regCount }, () => 0n);
  for (let i = 1; i < regCount; i++) {
    regs[i] = catalyticTaus[i - 1] ?? BigInt(i * 17 + 3);
  }
  const initialTaus = regs.slice(1);

  const mulChar2 = (a: bigint, b: bigint): bigint => {
    if (!fieldPoly || fieldPoly <= 1n) {
      // Bitwise componentwise GF(2)^m product (boolean ring of characteristic 2)
      return a & b;
    }
    // Polynomial multiplication over GF(2)[z] / (fieldPoly)
    let deg = 0;
    let tmp = fieldPoly;
    while (tmp > 1n) {
      tmp >>= 1n;
      deg++;
    }
    const reduce = (v: bigint): bigint => {
      let r = v;
      let bitLen = r > 0n ? r.toString(2).length : 0;
      while (bitLen > deg) {
        r ^= fieldPoly << BigInt(bitLen - 1 - deg);
        bitLen = r > 0n ? r.toString(2).length : 0;
      }
      return r;
    };
    const highBit = 1n << BigInt(deg);
    let res = 0n;
    let curA = reduce(a);
    let curB = reduce(b);
    while (curB > 0n) {
      if ((curB & 1n) === 1n) res ^= curA;
      curA <<= 1n;
      if ((curA & highBit) !== 0n) curA ^= fieldPoly;
      curB >>= 1n;
    }
    return res;
  };

  let opCount = 0;
  // Access 1: load x into R_1 (R_1 <- R_1 ^ x)
  regs[1] = regs[1]! ^ xMask;
  // Forward Frobenius cascade across R_1 .. R_k
  for (let j = 1; j < steps; j++) {
    regs[j + 1] = regs[j + 1]! ^ mulChar2(regs[j]!, regs[j]!);
    opCount += 2;
  }
  // Emit x^(2^k) + tau_k^2 into R_0
  regs[0] = regs[0]! ^ mulChar2(regs[steps]!, regs[steps]!);
  opCount += 1;
  // Uncompute R_k .. R_2
  for (let j = steps - 1; j >= 1; j--) {
    regs[j + 1] = regs[j + 1]! ^ mulChar2(regs[j]!, regs[j]!);
    opCount += 2;
  }
  // Access 2: unload x from R_1 (R_1 <- R_1 ^ x) and cancel tau_k^2 from R_0
  regs[1] = regs[1]! ^ xMask;
  for (let j = 1; j < steps; j++) {
    regs[j + 1] = regs[j + 1]! ^ mulChar2(regs[j]!, regs[j]!);
  }
  regs[0] = regs[0]! ^ mulChar2(regs[steps]!, regs[steps]!);
  opCount += 1;
  for (let j = steps - 1; j >= 1; j--) {
    regs[j + 1] = regs[j + 1]! ^ mulChar2(regs[j]!, regs[j]!);
  }

  let expected = xMask;
  for (let j = 0; j < steps; j++) {
    expected = mulChar2(expected, expected);
  }

  let restored = true;
  for (let i = 1; i < regCount; i++) {
    if (regs[i] !== initialTaus[i - 1]) restored = false;
  }

  return {
    k: steps,
    registerCount: regCount,
    bilinearOpCount: opCount,
    inputAccesses: 2,
    computedValue: regs[0]!,
    expectedValue: expected,
    catalyticRestored: restored,
  };
}

/**
 * Verbatim Lean-Certified 3-Register Passive Programs (T3a-T3g + Vinciguerra t=4).
 */
export const PROGRAMS_R3: Readonly<Record<4 | 5 | 6 | 7 | 8 | 9, CatalyticR3ProgramSpec>> = {
  4: {
    id: 'prog4_x5',
    label: 'Vinciguerra Baseline (t=4 -> x^5)',
    theorem: 'Vinciguerra (arXiv:2609.18692, Thm. 2.3)',
    t: 4,
    degree: 5,
    shearDeg: 2,
    D: 54n,
    badPrimes: [2n, 3n],
    exponent: Math.log(4) / Math.log(5),
    steps: [
      {
        terms: [
          [5, 0, 39n],
          [3, 1, -100n],
          [1, 2, 60n],
        ],
        qNext: 1n,
        alpha: 1n,
      },
      {
        terms: [
          [5, 0, -261n],
          [3, 1, -180n],
          [1, 2, -180n],
        ],
        qNext: -2n,
        alpha: 1n,
      },
      {
        terms: [
          [5, 0, 261n],
          [3, 1, 180n],
          [1, 2, 180n],
        ],
        qNext: 1n,
        alpha: 1n,
      },
      {
        terms: [
          [5, 0, -39n],
          [3, 1, 100n],
          [1, 2, -60n],
        ],
        qNext: 0n,
        alpha: -3n,
      },
    ],
  },
  5: {
    id: 'prog5_x7',
    label: 'Compact Practical Engine (t=5 -> x^7, T3a)',
    theorem: 'Lean T3a (prog5_x7)',
    t: 5,
    degree: 7,
    shearDeg: 2,
    D: 576n,
    badPrimes: [2n, 3n],
    exponent: Math.log(5) / Math.log(7),
    steps: [
      {
        terms: [
          [7, 0, -1567n],
          [5, 1, -5292n],
          [3, 2, -7245n],
          [1, 3, -3570n],
        ],
        qNext: -1n,
        alpha: 1n,
      },
      {
        terms: [
          [7, 0, -73006n],
          [5, 1, 92358n],
          [3, 2, -29610n],
          [1, 3, 9730n],
        ],
        qNext: 3n,
        alpha: 1n,
      },
      {
        terms: [
          [5, 1, -174132n],
          [1, 3, -12320n],
        ],
        qNext: -3n,
        alpha: 1n,
      },
      {
        terms: [
          [7, 0, 73006n],
          [5, 1, 92358n],
          [3, 2, 29610n],
          [1, 3, 9730n],
        ],
        qNext: 1n,
        alpha: 1n,
      },
      {
        terms: [
          [7, 0, 1567n],
          [5, 1, -5292n],
          [3, 2, 7245n],
          [1, 3, -3570n],
        ],
        qNext: 0n,
        alpha: -4n,
      },
    ],
  },
  6: {
    id: 'prog6_x9',
    label: 'Antisymmetric Engine (t=6 -> x^9, T3b)',
    theorem: 'Lean T3b (prog6_x9)',
    t: 6,
    degree: 9,
    shearDeg: 4,
    D: 382500000n,
    badPrimes: [2n, 3n, 5n, 17n],
    exponent: Math.log(6) / Math.log(9),
    steps: [
      {
        terms: [
          [9, 0, 4154985n],
          [5, 1, -9394056n],
          [1, 2, 5454540n],
        ],
        qNext: 1n,
        alpha: 1n,
      },
      {
        terms: [
          [9, 0, -72618275n],
          [5, 1, -30013200n],
          [1, 2, -12729150n],
        ],
        qNext: -4n,
        alpha: 1n,
      },
      {
        terms: [
          [9, 0, 193081500n],
          [5, 1, -8505000n],
          [1, 2, 10914750n],
        ],
        qNext: 6n,
        alpha: 1n,
      },
      {
        terms: [
          [9, 0, -193081500n],
          [5, 1, 8505000n],
          [1, 2, -10914750n],
        ],
        qNext: -4n,
        alpha: 1n,
      },
      {
        terms: [
          [9, 0, 72618275n],
          [5, 1, 30013200n],
          [1, 2, 12729150n],
        ],
        qNext: 1n,
        alpha: 1n,
      },
      {
        terms: [
          [9, 0, -4154985n],
          [5, 1, 9394056n],
          [1, 2, -5454540n],
        ],
        qNext: 0n,
        alpha: -5n,
      },
    ],
  },
  7: {
    id: 'prog7_x11',
    label: '7-Access Engine (t=7 -> x^11, T3c)',
    theorem: 'Lean T3c (prog7_x11)',
    t: 7,
    degree: 11,
    shearDeg: 5,
    D: 68724637549388656012800n,
    badPrimes: [2n, 3n, 5n, 7n, 538423n, 2512452073n],
    exponent: Math.log(7) / Math.log(11),
    steps: [
      {
        terms: [
          [11, 0, 7906012563161999776548n],
          [6, 1, 2913565459167362672640n],
          [1, 2, 359752416281925314670n],
        ],
        qNext: -6n,
        alpha: 1n,
      },
      {
        terms: [
          [11, 0, -160487039610242232432475n],
          [6, 1, 9002890386212446808700n],
          [1, 2, -575226836894382807750n],
        ],
        qNext: 29n,
        alpha: 1n,
      },
      {
        terms: [
          [11, 0, 739254464056809087842322n],
          [6, 1, 11855322660827313965220n],
          [1, 2, 491370792119074417242n],
        ],
        qNext: -55n,
        alpha: 1n,
      },
      {
        terms: [
          [11, 0, -1074623435277851316121425n],
          [6, 1, -2062222051271515088340n],
          [1, 2, -523787405092533868902n],
        ],
        qNext: 50n,
        alpha: 1n,
      },
      {
        terms: [
          [11, 0, 563164798398494126351300n],
          [6, 1, -13184058990777727982160n],
          [1, 2, 509164691003954780718n],
        ],
        qNext: -20n,
        alpha: 1n,
      },
      {
        terms: [
          [11, 0, -75339810861908276105898n],
          [6, 1, -8247961873263806201970n],
          [1, 2, -478052152922140654473n],
        ],
        qNext: 1n,
        alpha: 2n,
      },
      {
        terms: [
          [11, 0, 125010731536610689628n],
          [6, 1, -277535590894074174090n],
          [1, 2, 216778495504102818495n],
        ],
        qNext: 0n,
        alpha: -7n,
      },
    ],
  },
  8: {
    id: 'prog8_x13',
    label: 'Global Optimal Engine (t=8 -> x^13, T3d)',
    theorem: 'Lean T3d / T3f (prog8_x13)',
    t: 8,
    degree: 13,
    shearDeg: 6,
    D: 2656207148788801777680n,
    badPrimes: [2n, 3n, 5n, 7n, 137n, 1602207194491n],
    exponent: Math.log(8) / Math.log(13),
    steps: [
      {
        terms: [
          [13, 0, 48815710996788904n],
          [7, 1, -106093571331033000n],
          [1, 2, 60350317640973360n],
        ],
        qNext: 1n,
        alpha: 1n,
      },
      {
        terms: [
          [13, 0, -1658292324977727901n],
          [7, 1, -489368519245585980n],
          [1, 2, -127682705470680360n],
        ],
        qNext: -6n,
        alpha: 1n,
      },
      {
        terms: [
          [13, 0, 10834057724039418729n],
          [7, 1, -755802943366571100n],
          [1, 2, 109443420226524384n],
        ],
        qNext: 15n,
        alpha: 1n,
      },
      {
        terms: [
          [13, 0, -28066770107640654530n],
          [7, 1, -709685716297357800n],
          [1, 2, -112368956812984872n],
        ],
        qNext: -20n,
        alpha: 1n,
      },
      {
        terms: [
          [13, 0, 28066770107640654530n],
          [7, 1, 709685716297357800n],
          [1, 2, 112368956812984872n],
        ],
        qNext: 15n,
        alpha: 1n,
      },
      {
        terms: [
          [13, 0, -10834057724039418729n],
          [7, 1, 755802943366571100n],
          [1, 2, -109443420226524384n],
        ],
        qNext: -6n,
        alpha: 1n,
      },
      {
        terms: [
          [13, 0, 1658292324977727901n],
          [7, 1, 489368519245585980n],
          [1, 2, 127682705470680360n],
        ],
        qNext: 1n,
        alpha: 1n,
      },
      {
        terms: [
          [13, 0, -48815710996788904n],
          [7, 1, 106093571331033000n],
          [1, 2, -60350317640973360n],
        ],
        qNext: 0n,
        alpha: -7n,
      },
    ],
  },
  9: {
    id: 'prog9_x15',
    label: 'Post-Min Ascent Engine (t=9 -> x^15, T3g)',
    theorem: 'Lean T3g (prog9_x15)',
    t: 9,
    degree: 15,
    shearDeg: 7,
    D: 876702103804656272895371895753963647960420947968000n,
    badPrimes: [2n, 3n, 5n, 7n, 23n, 5263716917n, 22130905714103n, 638970634117961n],
    exponent: Math.log(9) / Math.log(15),
    steps: [
      {
        terms: [
          [15, 0, 47697576695807591149970091225524143671006608128n],
          [8, 1, 12828801617978706859373312286292362540907084800n],
          [1, 2, 1110886294449659745864096749366203925109120600n],
        ],
        qNext: -8n,
        alpha: 1n,
      },
      {
        terms: [
          [15, 0, -1869508609729587846176068147939982519944593238713n],
          [8, 1, 59996502939059511159195477622864433675594894400n],
          [1, 2, -1786938821946514648844378151300481931148403800n],
        ],
        qNext: 55n,
        alpha: 1n,
      },
      {
        terms: [
          [15, 0, 18929285835903525682822071783431297700189705828150n],
          [8, 1, 156868870192178246016753489647911722864476079660n],
          [1, 2, 1554796487897524506238230241861352577945418230n],
        ],
        qNext: -161n,
        alpha: 1n,
      },
      {
        terms: [
          [15, 0, -59701354430749272030885419618468843480279798575140n],
          [8, 1, 126572346189002105604280213928792980703987534280n],
          [1, 2, -1618444280603445010428031257340298209769887860n],
        ],
        qNext: 259n,
        alpha: 1n,
      },
      {
        terms: [
          [15, 0, 80464114702764739278983389227647015096532834945642n],
          [8, 1, -21050480064011964593421747180018455328448123740n],
          [1, 2, 1539451953576780013877480778907171940215731930n],
        ],
        qNext: -245n,
        alpha: 1n,
      },
      {
        terms: [
          [15, 0, -49538529867529484855836135637226966605728933525908n],
          [8, 1, -145439140733739384863055551545682276887938764400n],
          [1, 2, -1611646744675379323642096886402195841667682400n],
        ],
        qNext: 133n,
        alpha: 1n,
      },
      {
        terms: [
          [15, 0, 12439625519035786199231464105054913816402633009958n],
          [8, 1, -141436572689870378712533337515868209608737690300n],
          [1, 2, 1613128695684116497614060659740636235214780150n],
        ],
        qNext: -35n,
        alpha: 1n,
      },
      {
        terms: [
          [15, 0, -771759365416347953099835753244141156083904814775n],
          [8, 1, -47414065101749587510890697899583576459910516250n],
          [1, 2, -1482717341185777135391234005514321851922862975n],
        ],
        qNext: 1n,
        alpha: 2n,
      },
      {
        terms: [
          [15, 0, 428639024833933810563949521183005241049762658n],
          [8, 1, -926262348847253959701159344708981499930498450n],
          [1, 2, 681483756803035354711871870681933156023786125n],
        ],
        qNext: 0n,
        alpha: -9n,
      },
    ],
  },
};

/**
 * Executes a 3-register passive catalytic program `prog{t}_x{2t-3}` (Theorems T3a-T3g)
 * over Z/mZ (or Z when m === 0n), starting from dirty registers `[tau0, tau1, tau2]`.
 */
export function executeCatalyticR3Program(
  t: 4 | 5 | 6 | 7 | 8 | 9,
  xInput: bigint | number,
  tau1Input: bigint | number,
  tau2Input: bigint | number,
  modulusInput: bigint | number = 1009n,
  tau0Input: bigint | number = 0n,
): CatalyticR3ExecutionResult {
  const prog = PROGRAMS_R3[t];
  const m = BigInt(modulusInput);
  const x = m === 0n ? BigInt(xInput) : modPos(BigInt(xInput), m);
  const tau0 = m === 0n ? BigInt(tau0Input) : modPos(BigInt(tau0Input), m);
  const tau1 = m === 0n ? BigInt(tau1Input) : modPos(BigInt(tau1Input), m);
  const tau2 = m === 0n ? BigInt(tau2Input) : modPos(BigInt(tau2Input), m);
  const invD = m === 0n ? 1n : modInvBig(prog.D, m);

  let r0 = tau0;
  let r1 = tau1;
  let r2 = tau2;

  for (let s = 0; s < prog.steps.length; s++) {
    const step = prog.steps[s]!;
    // 1. Output accumulator shear at current (u=r1, v=r2): R_0 <- R_0 + D^{-1} * sum c * u^du * v^dv
    let polySum = 0n;
    for (let k = 0; k < step.terms.length; k++) {
      const [du, dv, coeff] = step.terms[k]!;
      const uPow = modPowBig(r1, du, m);
      const vPow = modPowBig(r2, dv, m);
      const term =
        m === 0n ? coeff * uPow * vPow : modPos(modPos(coeff, m) * modPos(uPow * vPow, m), m);
      polySum = m === 0n ? polySum + term : modPos(polySum + term, m);
    }
    const scaled = m === 0n ? polySum : modPos(polySum * invD, m);
    r0 = m === 0n ? r0 + scaled : modPos(r0 + scaled, m);

    // 2. Pre-shear subtract on v (R_2): v <- v - qNext * u^{shearDeg}
    if (step.qNext !== 0n) {
      const uPowPre = modPowBig(r1, prog.shearDeg, m);
      const deltaPre = m === 0n ? step.qNext * uPowPre : modPos(step.qNext * uPowPre, m);
      r2 = m === 0n ? r2 - deltaPre : modPos(r2 - deltaPre, m);
    }

    // 3. Input access on u (R_1): u <- u + alpha_s * x
    r1 = m === 0n ? r1 + step.alpha * x : modPos(r1 + step.alpha * x, m);

    // 4. Post-shear add on v (R_2): v <- v + qNext * u^{shearDeg}
    if (step.qNext !== 0n) {
      const uPowPost = modPowBig(r1, prog.shearDeg, m);
      const deltaPost = m === 0n ? step.qNext * uPowPost : modPos(step.qNext * uPowPost, m);
      r2 = m === 0n ? r2 + deltaPost : modPos(r2 + deltaPost, m);
    }
  }

  const rawDelta = m === 0n ? r0 - tau0 : modPos(r0 - tau0, m);
  const computedDeltaR0 = m === 0n ? rawDelta / prog.D : rawDelta;
  const expectedPower = modPowBig(x, prog.degree, m);
  const catalyticRestored = r1 === tau1 && r2 === tau2;

  return {
    programId: prog.id,
    t: prog.t,
    degree: prog.degree,
    x,
    modulus: m,
    expectedPower,
    computedDeltaR0,
    finalRegisters: [r0, r1, r2],
    initialCatalytic: [tau1, tau2],
    catalyticRestored,
    exactMatch: catalyticRestored && computedDeltaR0 === expectedPower,
  };
}

/**
 * Theorem T3i: Zero-Write-Wear Catalytic Streaming Frequency Moments F_D(f) = sum_i f_i^D (mod m)
 * using 4 registers [R0, R1, R2, R3] with zero auxiliary memory and bit-exact catalytic restoration.
 */
export function catalyticStreamingFrequencyMoment(
  frequencies: ReadonlyArray<bigint | number>,
  t: 4 | 5 | 6 | 7 | 8 | 9 = 5,
  modulusInput: bigint | number = 1000003n,
  catalyticTaus: readonly [bigint, bigint, bigint] = [314159n, 271828n, 161803n],
  tau0Input: bigint = 424242n,
): CatalyticStreamingMomentResult {
  const prog = PROGRAMS_R3[t];
  const m = BigInt(modulusInput);
  const tau0 = modPos(tau0Input, m);
  const tau1 = modPos(catalyticTaus[0], m);
  const tau2 = modPos(catalyticTaus[1], m);
  const tau3 = modPos(catalyticTaus[2], m);

  let r0 = tau0;
  let r1 = tau1;
  let r2 = tau2;
  const r3 = tau3;
  let expectedSum = 0n;

  for (let i = 0; i < frequencies.length; i++) {
    const fi = modPos(BigInt(frequencies[i]!), m);
    expectedSum = modPos(expectedSum + modPowBig(fi, prog.degree, m), m);
    const stepRes = executeCatalyticR3Program(t, fi, r1, r2, m, r0);
    r0 = stepRes.finalRegisters[0];
    r1 = stepRes.finalRegisters[1];
    r2 = stepRes.finalRegisters[2];
  }

  const momentValue = modPos(r0 - tau0, m);
  const catalyticRestored = r1 === tau1 && r2 === tau2 && r3 === tau3;

  return {
    degree: prog.degree,
    modulus: m,
    streamLength: frequencies.length,
    momentValue,
    expectedMomentValue: expectedSum,
    finalRegisters: [r0, r1, r2, r3],
    initialCatalytic: [tau1, tau2, tau3],
    catalyticRestored,
    exactMatch: catalyticRestored && momentValue === expectedSum,
  };
}

/**
 * Theorem T4: Balanced Zero-Workspace Bilinear Multilinear Product x_0 * ... * x_{d-1} (d = 2^k)
 * in log_2(d) + 2 registers and (7d^2 - 4)/3 strictly pairwise-distinct bilinear instructions.
 */
export function catalyticBalancedMultilinearProduct(
  inputs: ReadonlyArray<bigint | number>,
  catalyticTaus: ReadonlyArray<bigint | number> = [],
  modulusInput: bigint | number = 0n,
): CatalyticMultilinearProductResult {
  const d = inputs.length;
  if (d < 2 || (d & (d - 1)) !== 0) {
    throw new RangeError(`Theorem T4 requires d = 2^k >= 2 inputs, got d=${d}`);
  }
  const k = Math.round(Math.log2(d));
  const regCount = k + 2;
  const m = BigInt(modulusInput);
  const norm = (v: bigint): bigint => (m === 0n ? v : modPos(v, m));
  const xs = inputs.map((v) => norm(BigInt(v)));

  const regs: bigint[] = Array.from({ length: regCount }, () => 0n);
  const initialTaus: bigint[] = Array.from({ length: regCount }, () => 0n);
  for (let i = 0; i < regCount; i++) {
    const tau = norm(BigInt(catalyticTaus[i] ?? (i + 1) * 101));
    regs[i] = tau;
    initialTaus[i] = tau;
  }

  let opCount = 0;
  const addBilin = (dst: number, a: number, b: number, sign: 1n | -1n): void => {
    if (dst === a || dst === b || a === b) {
      throw new Error(`T4 distinct-operand violation: dst=${dst}, a=${a}, b=${b}`);
    }
    regs[dst] = norm(regs[dst]! + sign * regs[a]! * regs[b]!);
    opCount++;
  };
  const addInput = (dst: number, inputIdx: number, sign: 1n | -1n): void => {
    regs[dst] = norm(regs[dst]! + sign * xs[inputIdx]!);
    opCount++;
  };

  // Exact Theorem T4 balanced 4-call bilinear commutator tree over registers [0..k+1]:
  //   target += s * workA * workB
  //   workA  += A   (borrowing workB and spare)
  //   target -= s * workA * workB
  //   workB  += B   (borrowing workA and spare)
  //   target += s * workA * workB
  //   workA  -= A   (restoring workA)
  //   target -= s * workA * workB
  //   workB  -= B   (restoring workB)
  // Net effect: target += s * A * B with every cross-term cancelled and all borrowed
  // registers restored bit-for-bit. Exact op recurrence T(1) = 8, T(k) = 4*T(k-1) + 4 = (7d^2 - 4)/3.
  const injectCommutator = (
    level: number,
    offset: number,
    target: number,
    workA: number,
    workB: number,
    spareReg: number,
    sign: 1n | -1n,
  ): void => {
    const negSign: 1n | -1n = sign === 1n ? -1n : 1n;
    if (level === 1) {
      addBilin(target, workA, workB, sign);
      addInput(workA, offset, 1n);
      addBilin(target, workA, workB, negSign);
      addInput(workB, offset + 1, 1n);
      addBilin(target, workA, workB, sign);
      addInput(workA, offset, -1n);
      addBilin(target, workA, workB, negSign);
      addInput(workB, offset + 1, -1n);
      return;
    }
    const halfLevel = level - 1;
    const halfLen = 1 << halfLevel;
    addBilin(target, workA, workB, sign);
    injectCommutator(halfLevel, offset, workA, workB, spareReg, spareReg + 1, 1n);
    addBilin(target, workA, workB, negSign);
    injectCommutator(halfLevel, offset + halfLen, workB, workA, spareReg, spareReg + 1, 1n);
    addBilin(target, workA, workB, sign);
    injectCommutator(halfLevel, offset, workA, workB, spareReg, spareReg + 1, -1n);
    addBilin(target, workA, workB, negSign);
    injectCommutator(halfLevel, offset + halfLen, workB, workA, spareReg, spareReg + 1, -1n);
  };

  injectCommutator(k, 0, 0, 1, 2, 3, 1n);

  let expectedProduct = 1n;
  for (let i = 0; i < xs.length; i++) {
    expectedProduct = norm(expectedProduct * xs[i]!);
  }
  const computedDeltaR0 = norm(regs[0]! - initialTaus[0]!);
  let catalyticRestored = true;
  for (let i = 1; i < regCount; i++) {
    if (regs[i] !== initialTaus[i]) catalyticRestored = false;
  }

  return {
    d,
    k,
    registerCount: regCount,
    primitiveOpCount: opCount,
    expectedOpCount: (7 * d * d - 4) / 3,
    computedDeltaR0,
    expectedProduct,
    catalyticRestored,
    exactMatch: catalyticRestored && computedDeltaR0 === expectedProduct,
  };
}

/**
 * Catalytic In-Place Memory Workspace (`CatalyticXorArena`).
 *
 * Borrows an existing live `Uint32Array` buffer `tau` in-place via reversible XOR injection
 * (`tau[i] ^= work[i]`), computes the folded digest/moment invariants in Zig 0.17.0 WebAssembly
 * (`cqm_catalytic_xor_arena_fold`), and uncomputes `work[i]` so `tau` is restored bit-for-bit
 * with zero heap allocation.
 */
export class CatalyticXorArena {
  /**
   * Reversibly fold `work` into `tau` in-place, measure the folded catalytic invariant via
   * Zig 0.17.0 WASM, and restore `tau` bit-for-bit.
   */
  static foldAndRestoreInPlace(
    tau: Uint32Array,
    work: Uint32Array,
  ): {
    readonly preHash: bigint;
    readonly foldedHash: bigint;
    readonly postHash: bigint;
    readonly restored: boolean;
  } {
    return zigCatalyticXorArenaFold(tau, work);
  }

  /**
   * Run the Zig 0.17.0 WASM 4-register passive catalytic streaming frequency moment F_7(f) mod p
   * (`prog5_x7` / Theorem T3a & T3i) over a quantized integer stream with dirty catalytic memory.
   */
  static streamMomentF7Wasm(
    frequencies: Int32Array,
    modulus = 1000003n,
    taus: readonly [bigint, bigint, bigint, bigint] = [424242n, 314159n, 271828n, 161803n],
  ): {
    readonly momentModP: bigint;
    readonly r1Restored: boolean;
    readonly r2Restored: boolean;
    readonly r3Restored: boolean;
    readonly allCatalyticRestored: boolean;
  } {
    return zigCatalyticProg5X7Stream(frequencies, modulus, taus);
  }
}
