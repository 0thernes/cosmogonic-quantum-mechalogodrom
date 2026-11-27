/**
 * Zig 0.17.0 WebAssembly Kernel Bridge (`zig/src/root.zig` -> `cqm_kernels.wasm`)
 *
 * Provides high-throughput, zero-GC-allocation systems & math kernels compiled
 * from Zig 0.17.0 (`wasm32-freestanding`, `ReleaseFast`, `simd128+bulk_memory`) for
 * 26 exported simulation, quantum-geometry, catalytic-register, and Tsotchke kernels.
 */

import {
  CQM_ZIG_COMPILER_VERSION,
  CQM_ZIG_WASM_BYTE_LENGTH,
  CQM_ZIG_WASM_SHA256,
  decodeZigWasmBytes,
} from './zig-wasm-binary';

export type PqSignatureSchemeId = 0 | 1 | 2;
export type MoonlabAnnealScheduleId = 0 | 1 | 2;

export interface ZigWasmExports {
  memory: WebAssembly.Memory;
  cqm_gray_scott_step: (
    uPtr: number,
    vPtr: number,
    uOutPtr: number,
    vOutPtr: number,
    width: number,
    height: number,
    du: number,
    dv: number,
    feed: number,
    kill: number,
    dt: number,
  ) => number;
  cqm_gray_scott_step_rgba_f32: (
    uPtr: number,
    vPtr: number,
    uScratchPtr: number,
    vScratchPtr: number,
    rgbaOutPtr: number,
    width: number,
    height: number,
    steps: number,
    du: number,
    dv: number,
    feed: number,
    kill: number,
    dt: number,
    outStatsPtr: number,
  ) => number;
  cqm_tdse_step: (
    rePtr: number,
    imPtr: number,
    potPtr: number,
    scratchRePtr: number,
    scratchImPtr: number,
    n: number,
    dt: number,
    dx: number,
  ) => number;
  cqm_qgt_fubini_study: (
    psiRePtr: number,
    psiImPtr: number,
    dpsiRePtr: number,
    dpsiImPtr: number,
    dim: number,
  ) => number;
  cqm_qgtl_full_tensor_2d: (
    psiRePtr: number,
    psiImPtr: number,
    dmuRePtr: number,
    dmuImPtr: number,
    dnuRePtr: number,
    dnuImPtr: number,
    dim: number,
    eps: number,
    outMetricsPtr: number,
  ) => number;
  cqm_moonlab_ising_anneal: (
    nQubits: number,
    jCouplingsPtr: number,
    hFieldsPtr: number,
    steps: number,
    totalTime: number,
    scheduleKind: number,
    outMagnetizationsPtr: number,
    outMetricsPtr: number,
  ) => number;
  cqm_qrng_quantum_chaos_step: (
    statePtr: number,
    jitterEntropy: bigint,
    outSamplesPtr: number,
    count: number,
  ) => bigint;
  cqm_eshkol_taylor_diff: (
    x: number,
    y: number,
    z: number,
    omega: number,
    coupling: number,
    outMetricsPtr: number,
  ) => number;
  cqm_entity_brain_batch_forward: (
    weightsPtr: number,
    inputsPtr: number,
    hiddenPtr: number,
    outputsPtr: number,
    count: number,
  ) => number;
  cqm_glyph_hebbian_step: (
    hebbianPtr: number,
    hiddenPtr: number,
    dim: number,
    lr: number,
    decay: number,
  ) => number;
  cqm_rosette_fnv1a64: (bytesPtr: number, len: number) => bigint;
  cqm_pq_wire_bytes: (validators: number, schemeId: number, batchSize: number) => bigint;
  cqm_georefine_verify_frame: (
    ax: number,
    ay: number,
    bx: number,
    by: number,
    cx: number,
    cy: number,
  ) => number;
  cqm_eshkol_dbsp_delta_gemm: (
    aPtr: number,
    bPtr: number,
    daPtr: number,
    dbPtr: number,
    cInOutPtr: number,
    outMetricsPtr: number,
    dim: number,
  ) => number;
  cqm_eshkol_cyclotomic8_mul: (
    aPtr: number,
    bPtr: number,
    outProdPtr: number,
    outMetricsPtr: number,
  ) => bigint;
  cqm_moonlab_qwz_chern_fhs: (mass: number, gridN: number, outMetricsPtr: number) => number;
  cqm_libirrep_bdg_skyrmion_mzm: (
    gridL: number,
    chargeQ: number,
    mu: number,
    jSd: number,
    delta0: number,
    outMetricsPtr: number,
  ) => number;
  cqm_sbnn_minsr_step: (
    gradsPtr: number,
    energiesPtr: number,
    nSamples: number,
    nParams: number,
    diagShift: number,
    learningRate: number,
    outDeltaPtr: number,
    outMetricsPtr: number,
  ) => number;
  cqm_catalytic_prog5_x7_stream: (
    freqsPtr: number,
    count: number,
    modulus: bigint,
    tausPtr: number,
    outMetricsPtr: number,
  ) => bigint;
  cqm_catalytic_xor_arena_fold: (
    tauPtr: number,
    workPtr: number,
    len: number,
    outMetricsPtr: number,
  ) => bigint;
  cqm_instanced_matrix_vitals_pack: (
    inTransformsPtr: number,
    inVitalsRawPtr: number,
    outMatricesPtr: number,
    outVitalsPtr: number,
    count: number,
  ) => number;
  cqm_catalytic_pass3_shear: (
    t: number,
    x: bigint,
    p: bigint,
    oInit: bigint,
    uInit: bigint,
    vInit: bigint,
    outRegsPtr: number,
  ) => bigint;
  cqm_catalytic_xor_arena_step: (
    catalystPtr: number,
    byteLen: number,
    inputX: bigint,
    kRounds: number,
    outMetricsPtr: number,
  ) => bigint;
  cqm_social_scan_range: (
    fromIdx: number,
    toIdx: number,
    dim: number,
    radius: number,
    cell: number,
    origin: number,
    budget: number,
    pxPtr: number,
    pyPtr: number,
    pzPtr: number,
    groupPtr: number,
    typePtr: number,
    energyPtr: number,
    alivePtr: number,
    hostilePtr: number,
    shelterPtr: number,
    cellStartPtr: number,
    cellItemsPtr: number,
    outNearPtr: number,
    outNearD2Ptr: number,
    outKinPtr: number,
    outKinD2Ptr: number,
    outSameTypePtr: number,
    outSameTypeD2Ptr: number,
    outFedKinPtr: number,
    outFedKinEnergyPtr: number,
    outCountPtr: number,
    outKinCountPtr: number,
    outThreatXPtr: number,
    outThreatZPtr: number,
    outThreatCountPtr: number,
  ) => number;
  cqm_gray_scott_9pt_react_rgba_f32: (
    uPtr: number,
    vPtr: number,
    uScratchPtr: number,
    vScratchPtr: number,
    rgbaOutPtr: number,
    width: number,
    height: number,
    steps: number,
    du: number,
    dv: number,
    feed: number,
    kill: number,
    react: number,
    dt: number,
    outStatsPtr: number,
  ) => number;
  cqm_connectome_step: (
    n: number,
    flatDim: number,
    flatHalf: number,
    cellSize: number,
    linkRadius: number,
    linkReach2: number,
    maxLinks: number,
    actStep: number,
    actMax: number,
    mutateAct: number,
    drawWeb: number,
    pxPtr: number,
    pyPtr: number,
    pzPtr: number,
    nwPtr: number,
    actPrevPtr: number,
    ecoIdPtr: number,
    commHuePtr: number,
    cellOffsetPtr: number,
    cellLenPtr: number,
    cellItemsPtr: number,
    outActDeltaPtr: number,
    outPairsPtr: number,
    outLinkDataPtr: number,
    outCountsPtr: number,
  ) => number;
}

export interface ZigCatalyticProg5X7Report {
  readonly momentModP: bigint;
  readonly r1Restored: boolean;
  readonly r2Restored: boolean;
  readonly r3Restored: boolean;
  readonly allCatalyticRestored: boolean;
}

export interface ZigCatalyticXorArenaReport {
  readonly preHash: bigint;
  readonly foldedHash: bigint;
  readonly postHash: bigint;
  readonly restored: boolean;
}

export interface ZigLibirrepBdgSkyrmionReport {
  mzmCount: number;
  topologicalCharge: number;
  minBulkGap: number;
  domainWallLocalization: number;
  topologicalProtected: boolean;
}

export interface ZigSbnnMinsrReport {
  delta: Float64Array;
  meanEnergy: number;
  energyVariance: number;
  updateNorm: number;
  traceT: number;
}

export interface ZigEshkolDbspDeltaReport {
  frobeniusNormC: number;
  linearTermNorm: number;
  crossTermNorm: number;
  exactnessResidual: number;
}

export interface ZigEshkolCyclotomic8Report {
  product: BigInt64Array;
  re: number;
  im: number;
  absSqReal: number;
  exactFieldNorm: bigint;
}

export interface ZigMoonlabQwzChernReport {
  chernNumber: number;
  quantizedChern: number;
  minBandGap: number;
  maxBandGap: number;
  meanAbsPlaquetteFlux: number;
  topologicalPhase: 'chern-plus' | 'chern-minus' | 'trivial';
}

export interface ZigQgtlTensor2DReport {
  gMuMu: number;
  gNuNu: number;
  gMuNu: number;
  berryCurvature: number;
  detG: number;
  traceG: number;
  oEps2Suppression: number;
  bogomolnyRatio: number;
}

export interface ZigMoonlabAnnealReport {
  nQubits: number;
  groundEnergy: number;
  expectedEnergy: number;
  groundOverlap: number;
  purityNorm: number;
  magnetizations: Float64Array;
}

export interface ZigEshkolTaylorReport {
  taylorTower: readonly [number, number, number, number, number];
  d0: number;
  d1: number;
  d2: number;
  d3: number;
  d4: number;
  divergence: number;
  curlMagnitude: number;
  actionProxy: number;
}

export interface ZigKernelReceipt {
  compilerVersion: string;
  wasmByteLength: number;
  wasmSha256: string;
  exports: readonly string[];
  ready: boolean;
}

const ZIG_EXPORT_NAMES = [
  'cqm_gray_scott_step',
  'cqm_gray_scott_step_rgba_f32',
  'cqm_tdse_step',
  'cqm_qgt_fubini_study',
  'cqm_qgtl_full_tensor_2d',
  'cqm_moonlab_ising_anneal',
  'cqm_qrng_quantum_chaos_step',
  'cqm_eshkol_taylor_diff',
  'cqm_entity_brain_batch_forward',
  'cqm_glyph_hebbian_step',
  'cqm_rosette_fnv1a64',
  'cqm_pq_wire_bytes',
  'cqm_georefine_verify_frame',
  'cqm_eshkol_dbsp_delta_gemm',
  'cqm_eshkol_cyclotomic8_mul',
  'cqm_moonlab_qwz_chern_fhs',
  'cqm_libirrep_bdg_skyrmion_mzm',
  'cqm_sbnn_minsr_step',
  'cqm_catalytic_prog5_x7_stream',
  'cqm_catalytic_xor_arena_fold',
  'cqm_instanced_matrix_vitals_pack',
  'cqm_catalytic_pass3_shear',
  'cqm_catalytic_xor_arena_step',
  'cqm_social_scan_range',
  'cqm_gray_scott_9pt_react_rgba_f32',
  'cqm_connectome_step',
] as const;

class ZigKernelBridge {
  readonly exports: ZigWasmExports;
  /** Strictly above LLVM/Zig initial linear memory (stack + .data/.rodata) so scratch I/O never collides with WASM stack frames. */
  readonly scratchBase: number;
  private f64View: Float64Array;
  private f32View: Float32Array;
  private u64View: BigUint64Array;
  private i64View: BigInt64Array;
  private i32View: Int32Array;
  private u32View: Uint32Array;
  private u8View: Uint8Array;

  constructor() {
    const bytes = decodeZigWasmBytes();
    const mod = new WebAssembly.Module(bytes);
    const instance = new WebAssembly.Instance(mod, {});
    this.exports = instance.exports as unknown as ZigWasmExports;
    const buf = this.exports.memory.buffer;
    this.scratchBase = Math.max(131072, (buf.byteLength + 63) & ~63);
    this.f64View = new Float64Array(buf);
    this.f32View = new Float32Array(buf);
    this.u64View = new BigUint64Array(buf);
    this.i64View = new BigInt64Array(buf);
    this.i32View = new Int32Array(buf);
    this.u32View = new Uint32Array(buf);
    this.u8View = new Uint8Array(buf);
  }

  private refreshViews(): void {
    const buf = this.exports.memory.buffer;
    this.f64View = new Float64Array(buf);
    this.f32View = new Float32Array(buf);
    this.u64View = new BigUint64Array(buf);
    this.i64View = new BigInt64Array(buf);
    this.i32View = new Int32Array(buf);
    this.u32View = new Uint32Array(buf);
    this.u8View = new Uint8Array(buf);
  }

  private ensureCapacity(requiredBytes: number): void {
    if (!Number.isFinite(requiredBytes) || requiredBytes < 0) {
      throw new RangeError(`Invalid WASM scratch size: ${requiredBytes}`);
    }
    const alignedRequired = (Math.ceil(requiredBytes) + 7) & ~7;
    const totalNeeded = this.scratchBase + alignedRequired;
    const currentBytes = this.exports.memory.buffer.byteLength;
    if (totalNeeded > currentBytes) {
      const missingPages = Math.ceil((totalNeeded - currentBytes) / 65536);
      this.exports.memory.grow(missingPages);
      this.refreshViews();
    } else if (this.f64View.buffer !== this.exports.memory.buffer) {
      this.refreshViews();
    }
  }

  grayScottStep(
    u: Float64Array,
    v: Float64Array,
    uOut: Float64Array,
    vOut: Float64Array,
    width: number,
    height: number,
    du = 0.16,
    dv = 0.08,
    feed = 0.035,
    kill = 0.06,
    dt = 1.0,
  ): number {
    const cells = width * height;
    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width <= 0 ||
      height <= 0 ||
      cells <= 0 ||
      u.length < cells ||
      v.length < cells ||
      uOut.length < cells ||
      vOut.length < cells
    )
      return 0;
    const bytesPerGrid = cells * 8;
    this.ensureCapacity(bytesPerGrid * 4);

    const uPtr = this.scratchBase;
    const vPtr = uPtr + bytesPerGrid;
    const uOutPtr = vPtr + bytesPerGrid;
    const vOutPtr = uOutPtr + bytesPerGrid;

    this.f64View.set(u.subarray(0, cells), uPtr >> 3);
    this.f64View.set(v.subarray(0, cells), vPtr >> 3);

    const meanV = this.exports.cqm_gray_scott_step(
      uPtr,
      vPtr,
      uOutPtr,
      vOutPtr,
      width >>> 0,
      height >>> 0,
      du,
      dv,
      feed,
      kill,
      dt,
    );

    uOut.set(this.f64View.subarray(uOutPtr >> 3, (uOutPtr >> 3) + cells));
    vOut.set(this.f64View.subarray(vOutPtr >> 3, (vOutPtr >> 3) + cells));
    return meanV;
  }

  grayScottStepRgbaF32(
    u: Float32Array,
    v: Float32Array,
    pixels: Uint8Array,
    width: number,
    height: number,
    steps = 2,
    du = 0.16,
    dv = 0.08,
    feed = 0.037,
    kill = 0.06,
    dt = 1.0,
  ): { meanV: number; peakV: number } {
    const cells = width * height;
    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width <= 0 ||
      height <= 0 ||
      cells <= 0 ||
      u.length < cells ||
      v.length < cells ||
      pixels.length < cells * 4
    ) {
      return { meanV: 0, peakV: 0 };
    }
    const bytesPerGrid = cells * 4;
    const rgbaBytes = cells * 4;
    const statsBytes = 16;
    this.ensureCapacity(bytesPerGrid * 4 + rgbaBytes + statsBytes);

    const uPtr = this.scratchBase;
    const vPtr = uPtr + bytesPerGrid;
    const uScratchPtr = vPtr + bytesPerGrid;
    const vScratchPtr = uScratchPtr + bytesPerGrid;
    const rgbaOutPtr = vScratchPtr + bytesPerGrid;
    const statsPtr = rgbaOutPtr + rgbaBytes;

    this.f32View.set(u.subarray(0, cells), uPtr >> 2);
    this.f32View.set(v.subarray(0, cells), vPtr >> 2);

    this.exports.cqm_gray_scott_step_rgba_f32(
      uPtr,
      vPtr,
      uScratchPtr,
      vScratchPtr,
      rgbaOutPtr,
      width >>> 0,
      height >>> 0,
      Math.max(1, steps) >>> 0,
      du,
      dv,
      feed,
      kill,
      dt,
      statsPtr,
    );

    u.set(this.f32View.subarray(uPtr >> 2, (uPtr >> 2) + cells));
    v.set(this.f32View.subarray(vPtr >> 2, (vPtr >> 2) + cells));
    pixels.set(this.u8View.subarray(rgbaOutPtr, rgbaOutPtr + rgbaBytes));

    const meanV = this.f32View[statsPtr >> 2] ?? 0;
    const peakV = this.f32View[(statsPtr >> 2) + 1] ?? 0;
    return { meanV, peakV };
  }

  tdseStep(
    re: Float64Array,
    im: Float64Array,
    potential: Float64Array,
    dt = 0.01,
    dx = 1.0,
  ): number {
    const n = Math.min(re.length, im.length, potential.length);
    if (n < 3) return 0;
    const bytesPerVec = n * 8;
    this.ensureCapacity(bytesPerVec * 5);

    const rePtr = this.scratchBase;
    const imPtr = rePtr + bytesPerVec;
    const potPtr = imPtr + bytesPerVec;
    const scratchRePtr = potPtr + bytesPerVec;
    const scratchImPtr = scratchRePtr + bytesPerVec;

    this.f64View.set(re.subarray(0, n), rePtr >> 3);
    this.f64View.set(im.subarray(0, n), imPtr >> 3);
    this.f64View.set(potential.subarray(0, n), potPtr >> 3);

    const normSq = this.exports.cqm_tdse_step(
      rePtr,
      imPtr,
      potPtr,
      scratchRePtr,
      scratchImPtr,
      n >>> 0,
      dt,
      dx,
    );

    re.set(this.f64View.subarray(rePtr >> 3, (rePtr >> 3) + n));
    im.set(this.f64View.subarray(imPtr >> 3, (imPtr >> 3) + n));
    return normSq;
  }

  qgtFubiniStudy(
    psiRe: Float64Array,
    psiIm: Float64Array,
    dpsiRe: Float64Array,
    dpsiIm: Float64Array,
  ): number {
    const dim = Math.min(psiRe.length, psiIm.length, dpsiRe.length, dpsiIm.length);
    if (dim <= 0) return 0;
    const bytesPerVec = dim * 8;
    this.ensureCapacity(bytesPerVec * 4);

    const prPtr = this.scratchBase;
    const piPtr = prPtr + bytesPerVec;
    const drPtr = piPtr + bytesPerVec;
    const diPtr = drPtr + bytesPerVec;

    this.f64View.set(psiRe.subarray(0, dim), prPtr >> 3);
    this.f64View.set(psiIm.subarray(0, dim), piPtr >> 3);
    this.f64View.set(dpsiRe.subarray(0, dim), drPtr >> 3);
    this.f64View.set(dpsiIm.subarray(0, dim), diPtr >> 3);

    return this.exports.cqm_qgt_fubini_study(prPtr, piPtr, drPtr, diPtr, dim >>> 0);
  }

  qgtlFullTensor2D(
    psiRe: Float64Array,
    psiIm: Float64Array,
    dmuRe: Float64Array,
    dmuIm: Float64Array,
    dnuRe: Float64Array,
    dnuIm: Float64Array,
    eps = 0.05,
  ): ZigQgtlTensor2DReport {
    const dim = Math.min(
      psiRe.length,
      psiIm.length,
      dmuRe.length,
      dmuIm.length,
      dnuRe.length,
      dnuIm.length,
    );
    if (dim <= 0) {
      return {
        gMuMu: 0,
        gNuNu: 0,
        gMuNu: 0,
        berryCurvature: 0,
        detG: 0,
        traceG: 0,
        oEps2Suppression: 0,
        bogomolnyRatio: 0,
      };
    }
    const bytesPerVec = dim * 8;
    const metricsBytes = 8 * 8;
    this.ensureCapacity(bytesPerVec * 6 + metricsBytes);

    const prPtr = this.scratchBase;
    const piPtr = prPtr + bytesPerVec;
    const mrPtr = piPtr + bytesPerVec;
    const miPtr = mrPtr + bytesPerVec;
    const nrPtr = miPtr + bytesPerVec;
    const niPtr = nrPtr + bytesPerVec;
    const outPtr = niPtr + bytesPerVec;

    this.f64View.set(psiRe.subarray(0, dim), prPtr >> 3);
    this.f64View.set(psiIm.subarray(0, dim), piPtr >> 3);
    this.f64View.set(dmuRe.subarray(0, dim), mrPtr >> 3);
    this.f64View.set(dmuIm.subarray(0, dim), miPtr >> 3);
    this.f64View.set(dnuRe.subarray(0, dim), nrPtr >> 3);
    this.f64View.set(dnuIm.subarray(0, dim), niPtr >> 3);

    this.exports.cqm_qgtl_full_tensor_2d(
      prPtr,
      piPtr,
      mrPtr,
      miPtr,
      nrPtr,
      niPtr,
      dim >>> 0,
      eps,
      outPtr,
    );

    const base = outPtr >> 3;
    return {
      gMuMu: this.f64View[base] ?? 0,
      gNuNu: this.f64View[base + 1] ?? 0,
      gMuNu: this.f64View[base + 2] ?? 0,
      berryCurvature: this.f64View[base + 3] ?? 0,
      detG: this.f64View[base + 4] ?? 0,
      traceG: this.f64View[base + 5] ?? 0,
      oEps2Suppression: this.f64View[base + 6] ?? 0,
      bogomolnyRatio: this.f64View[base + 7] ?? 0,
    };
  }

  moonlabIsingAnneal(
    nQubits: number,
    jCouplings: Float64Array,
    hFields: Float64Array,
    steps = 32,
    totalTime = 4.0,
    scheduleKind: MoonlabAnnealScheduleId = 2,
  ): ZigMoonlabAnnealReport {
    const nQ = Number.isFinite(nQubits) ? Math.max(1, Math.min(6, Math.floor(nQubits))) : 1;
    const stepCount = Number.isFinite(steps) ? Math.max(1, Math.floor(steps)) : 32;
    const jBytes = nQ * nQ * 8;
    const hBytes = nQ * 8;
    const magBytes = nQ * 8;
    const metricsBytes = 4 * 8;
    this.ensureCapacity(jBytes + hBytes + magBytes + metricsBytes);

    const jPtr = this.scratchBase;
    const hPtr = jPtr + jBytes;
    const magPtr = hPtr + hBytes;
    const metricsPtr = magPtr + magBytes;

    this.f64View.fill(0, jPtr >> 3, (jPtr + jBytes) >> 3);
    this.f64View.fill(0, hPtr >> 3, (hPtr + hBytes) >> 3);
    this.f64View.set(jCouplings.subarray(0, Math.min(jCouplings.length, nQ * nQ)), jPtr >> 3);
    this.f64View.set(hFields.subarray(0, Math.min(hFields.length, nQ)), hPtr >> 3);

    this.exports.cqm_moonlab_ising_anneal(
      nQ >>> 0,
      jPtr,
      hPtr,
      stepCount >>> 0,
      Number.isFinite(totalTime) ? totalTime : 4.0,
      scheduleKind >>> 0,
      magPtr,
      metricsPtr,
    );

    const magnetizations = new Float64Array(nQ);
    magnetizations.set(this.f64View.subarray(magPtr >> 3, (magPtr >> 3) + nQ));
    const mBase = metricsPtr >> 3;
    return {
      nQubits: nQ,
      groundEnergy: this.f64View[mBase] ?? 0,
      expectedEnergy: this.f64View[mBase + 1] ?? 0,
      groundOverlap: this.f64View[mBase + 2] ?? 0,
      purityNorm: this.f64View[mBase + 3] ?? 1,
      magnetizations,
    };
  }

  qrngQuantumChaosStep(
    stateWords: BigUint64Array,
    outSamples: Float64Array,
    jitterEntropy = 0n,
  ): bigint {
    const count = outSamples.length;
    if (count <= 0) return 0n;
    const stateBytes = 32;
    const sampleBytes = count * 8;
    this.ensureCapacity(stateBytes + sampleBytes);

    const statePtr = this.scratchBase;
    const samplesPtr = statePtr + stateBytes;

    const stateBase = statePtr >> 3;
    if (stateWords.length < 4) {
      this.u64View.fill(0n, stateBase, stateBase + 4);
    }
    this.u64View.set(stateWords.subarray(0, Math.min(4, stateWords.length)), stateBase);
    const word = this.exports.cqm_qrng_quantum_chaos_step(
      statePtr,
      BigInt.asUintN(64, jitterEntropy),
      samplesPtr,
      count >>> 0,
    );
    stateWords.set(
      this.u64View.subarray(statePtr >> 3, (statePtr >> 3) + Math.min(4, stateWords.length)),
    );
    outSamples.set(this.f64View.subarray(samplesPtr >> 3, (samplesPtr >> 3) + count));
    return BigInt.asUintN(64, word);
  }

  eshkolTaylorDiff(
    x: number,
    y: number,
    z: number,
    omega = 1.618033988749895,
    coupling = 0.25,
  ): ZigEshkolTaylorReport {
    this.ensureCapacity(64);
    const outPtr = this.scratchBase;
    this.exports.cqm_eshkol_taylor_diff(x, y, z, omega, coupling, outPtr);
    const base = outPtr >> 3;
    const d0 = this.f64View[base] ?? 0;
    const d1 = this.f64View[base + 1] ?? 0;
    const d2 = this.f64View[base + 2] ?? 0;
    const d3 = this.f64View[base + 3] ?? 0;
    const d4 = this.f64View[base + 4] ?? 0;
    return {
      taylorTower: [d0, d1, d2, d3, d4],
      d0,
      d1,
      d2,
      d3,
      d4,
      divergence: this.f64View[base + 5] ?? 0,
      curlMagnitude: this.f64View[base + 6] ?? 0,
      actionProxy: this.f64View[base + 7] ?? 0,
    };
  }

  entityBrainBatchForward(
    weights: Float32Array,
    inputs: Float32Array,
    hidden: Float32Array,
    outputs: Float32Array,
    count: number,
  ): number {
    if (!Number.isInteger(count) || count <= 0) return 0;
    const wFloats = count * 70;
    const inFloats = count * 6;
    const outFloats = count * 4;
    if (
      weights.length < wFloats ||
      inputs.length < inFloats ||
      hidden.length < inFloats ||
      outputs.length < outFloats
    ) {
      return 0;
    }
    const wBytes = wFloats * 4;
    const inBytes = inFloats * 4;
    const hidBytes = inFloats * 4;
    const outBytes = outFloats * 4;
    this.ensureCapacity(wBytes + inBytes + hidBytes + outBytes);

    const wPtr = this.scratchBase;
    const inPtr = wPtr + wBytes;
    const hidPtr = inPtr + inBytes;
    const outPtr = hidPtr + hidBytes;

    this.f32View.set(weights.subarray(0, wFloats), wPtr >> 2);
    this.f32View.set(inputs.subarray(0, inFloats), inPtr >> 2);
    this.f32View.set(hidden.subarray(0, inFloats), hidPtr >> 2);

    const processed = this.exports.cqm_entity_brain_batch_forward(
      wPtr,
      inPtr,
      hidPtr,
      outPtr,
      count >>> 0,
    );

    hidden.set(this.f32View.subarray(hidPtr >> 2, (hidPtr >> 2) + inFloats));
    outputs.set(this.f32View.subarray(outPtr >> 2, (outPtr >> 2) + outFloats));
    return processed;
  }

  glyphHebbianStep(
    hebbian: Float32Array,
    hidden: Float32Array,
    dim = 32,
    lr = 0.005,
    decay = 0.002,
  ): number {
    const matLen = dim * dim;
    if (!Number.isInteger(dim) || dim <= 0 || hebbian.length < matLen || hidden.length < dim)
      return 0;
    const matBytes = matLen * 4;
    const hidBytes = dim * 4;
    this.ensureCapacity(matBytes + hidBytes);

    const matPtr = this.scratchBase;
    const hidPtr = matPtr + matBytes;

    this.f32View.set(hebbian.subarray(0, matLen), matPtr >> 2);
    this.f32View.set(hidden.subarray(0, dim), hidPtr >> 2);

    const meanAbs = this.exports.cqm_glyph_hebbian_step(matPtr, hidPtr, dim >>> 0, lr, decay);
    hebbian.set(this.f32View.subarray(matPtr >> 2, (matPtr >> 2) + matLen));
    return meanAbs;
  }

  rosetteFnv1a64(payload: Uint8Array | string): bigint {
    const bytes = typeof payload === 'string' ? new TextEncoder().encode(payload) : payload;
    this.ensureCapacity(bytes.byteLength);
    const ptr = this.scratchBase;
    this.u8View.set(bytes, ptr);
    const signed = this.exports.cqm_rosette_fnv1a64(ptr, bytes.byteLength >>> 0);
    return BigInt.asUintN(64, signed);
  }

  pqWireBytes(validators: number, schemeId: PqSignatureSchemeId = 0, batchSize = 1): number {
    const raw = this.exports.cqm_pq_wire_bytes(
      Math.max(0, Math.floor(validators)) >>> 0,
      schemeId >>> 0,
      Math.max(1, Math.floor(batchSize)) >>> 0,
    );
    return Number(BigInt.asUintN(64, raw));
  }

  geoRefineVerifyFrame(
    ax: number,
    ay: number,
    bx: number,
    by: number,
    cx: number,
    cy: number,
  ): { determinant: number; orientation: 'ccw' | 'cw' | 'collinear'; certified: boolean } {
    const det = this.exports.cqm_georefine_verify_frame(ax, ay, bx, by, cx, cy);
    const eps = 1e-12;
    const orientation = det > eps ? 'ccw' : det < -eps ? 'cw' : 'collinear';
    return {
      determinant: det,
      orientation,
      certified: orientation !== 'collinear' && Number.isFinite(det),
    };
  }

  eshkolDbspDeltaGemm(
    a: Float64Array,
    b: Float64Array,
    da: Float64Array,
    db: Float64Array,
    cInOut: Float64Array,
    dim: number,
  ): ZigEshkolDbspDeltaReport {
    if (!Number.isFinite(dim) || dim < 1) {
      return { frobeniusNormC: 0, linearTermNorm: 0, crossTermNorm: 0, exactnessResidual: 0 };
    }
    const d = Math.max(1, Math.min(16, Math.floor(dim)));
    const cells = d * d;
    if (
      a.length < cells ||
      b.length < cells ||
      da.length < cells ||
      db.length < cells ||
      cInOut.length < cells
    ) {
      return { frobeniusNormC: 0, linearTermNorm: 0, crossTermNorm: 0, exactnessResidual: 0 };
    }
    const matBytes = cells * 8;
    const metricsBytes = 32;
    this.ensureCapacity(matBytes * 5 + metricsBytes);

    const aPtr = this.scratchBase;
    const bPtr = aPtr + matBytes;
    const daPtr = bPtr + matBytes;
    const dbPtr = daPtr + matBytes;
    const cPtr = dbPtr + matBytes;
    const metricsPtr = cPtr + matBytes;

    this.f64View.set(a.subarray(0, cells), aPtr >> 3);
    this.f64View.set(b.subarray(0, cells), bPtr >> 3);
    this.f64View.set(da.subarray(0, cells), daPtr >> 3);
    this.f64View.set(db.subarray(0, cells), dbPtr >> 3);
    this.f64View.set(cInOut.subarray(0, cells), cPtr >> 3);

    this.exports.cqm_eshkol_dbsp_delta_gemm(aPtr, bPtr, daPtr, dbPtr, cPtr, metricsPtr, d >>> 0);

    a.set(this.f64View.subarray(aPtr >> 3, (aPtr >> 3) + cells));
    b.set(this.f64View.subarray(bPtr >> 3, (bPtr >> 3) + cells));
    cInOut.set(this.f64View.subarray(cPtr >> 3, (cPtr >> 3) + cells));

    const mBase = metricsPtr >> 3;
    return {
      frobeniusNormC: this.f64View[mBase] ?? 0,
      linearTermNorm: this.f64View[mBase + 1] ?? 0,
      crossTermNorm: this.f64View[mBase + 2] ?? 0,
      exactnessResidual: this.f64View[mBase + 3] ?? 0,
    };
  }

  eshkolCyclotomic8Mul(
    a: BigInt64Array | readonly [bigint, bigint, bigint, bigint],
    b: BigInt64Array | readonly [bigint, bigint, bigint, bigint],
  ): ZigEshkolCyclotomic8Report {
    this.ensureCapacity(32 * 4);
    const aPtr = this.scratchBase;
    const bPtr = aPtr + 32;
    const prodPtr = bPtr + 32;
    const metricsPtr = prodPtr + 32;

    const aBase = aPtr >> 3;
    const bBase = bPtr >> 3;
    for (let i = 0; i < 4; i++) {
      this.i64View[aBase + i] = a[i] ?? 0n;
      this.i64View[bBase + i] = b[i] ?? 0n;
    }

    const norm = this.exports.cqm_eshkol_cyclotomic8_mul(aPtr, bPtr, prodPtr, metricsPtr);
    const product = new BigInt64Array(4);
    product.set(this.i64View.subarray(prodPtr >> 3, (prodPtr >> 3) + 4));
    const mBase = metricsPtr >> 3;

    return {
      product,
      re: this.f64View[mBase] ?? 0,
      im: this.f64View[mBase + 1] ?? 0,
      absSqReal: this.f64View[mBase + 2] ?? 0,
      exactFieldNorm: norm,
    };
  }

  moonlabQwzChernFhs(mass: number, gridN = 12): ZigMoonlabQwzChernReport {
    this.ensureCapacity(32);
    const metricsPtr = this.scratchBase;
    const gn = Number.isFinite(gridN) ? Math.max(6, Math.min(32, Math.floor(gridN))) : 12;
    const chern = this.exports.cqm_moonlab_qwz_chern_fhs(mass, gn >>> 0, metricsPtr);
    const mBase = metricsPtr >> 3;
    const quantizedChern = Math.round(chern) || 0;
    const topologicalPhase =
      quantizedChern > 0 ? 'chern-plus' : quantizedChern < 0 ? 'chern-minus' : 'trivial';
    return {
      chernNumber: chern,
      quantizedChern,
      minBandGap: this.f64View[mBase + 1] ?? 0,
      maxBandGap: this.f64View[mBase + 2] ?? 0,
      meanAbsPlaquetteFlux: this.f64View[mBase + 3] ?? 0,
      topologicalPhase,
    };
  }

  libirrepBdgSkyrmionMzm(
    gridL = 12,
    chargeQ = 1,
    mu = -3.0,
    jSd = 4.0,
    delta0 = 1.0,
  ): ZigLibirrepBdgSkyrmionReport {
    this.ensureCapacity(32);
    const metricsPtr = this.scratchBase;
    const gl = Number.isFinite(gridL) ? Math.max(6, Math.min(20, Math.floor(gridL))) : 12;
    const qVal = Number.isFinite(chargeQ) ? Math.max(-4, Math.min(4, Math.trunc(chargeQ))) : 1;
    const mzmCount = this.exports.cqm_libirrep_bdg_skyrmion_mzm(
      gl >>> 0,
      qVal | 0,
      mu,
      jSd,
      delta0,
      metricsPtr,
    );
    const mBase = metricsPtr >> 3;
    return {
      mzmCount,
      topologicalCharge: this.f64View[mBase + 1] ?? 0,
      minBulkGap: this.f64View[mBase + 2] ?? 0,
      domainWallLocalization: this.f64View[mBase + 3] ?? 0,
      topologicalProtected: mzmCount > 0,
    };
  }

  sbnnMinsrStep(
    grads: Float64Array,
    energies: Float64Array,
    nSamples: number,
    nParams: number,
    diagShift = 1e-2,
    learningRate = 0.05,
  ): ZigSbnnMinsrReport {
    if (!Number.isFinite(nSamples) || !Number.isFinite(nParams) || nSamples < 2 || nParams < 1) {
      return {
        delta: new Float64Array(0),
        meanEnergy: 0,
        energyVariance: 0,
        updateNorm: 0,
        traceT: 0,
      };
    }
    const ns = Math.max(2, Math.min(8, Math.floor(nSamples)));
    const np = Math.max(1, Math.min(32, Math.floor(nParams)));
    const delta = new Float64Array(np);
    if (grads.length < ns * np || energies.length < ns) {
      return { delta, meanEnergy: 0, energyVariance: 0, updateNorm: 0, traceT: 0 };
    }
    const gradsBytes = ns * np * 8;
    const energiesBytes = ns * 8;
    const deltaBytes = np * 8;
    const metricsBytes = 32;
    this.ensureCapacity(gradsBytes + energiesBytes + deltaBytes + metricsBytes);

    const gradsPtr = this.scratchBase;
    const energiesPtr = gradsPtr + gradsBytes;
    const deltaPtr = energiesPtr + energiesBytes;
    const metricsPtr = deltaPtr + deltaBytes;

    this.f64View.set(grads.subarray(0, ns * np), gradsPtr >> 3);
    this.f64View.set(energies.subarray(0, ns), energiesPtr >> 3);

    const updateNorm = this.exports.cqm_sbnn_minsr_step(
      gradsPtr,
      energiesPtr,
      ns >>> 0,
      np >>> 0,
      diagShift,
      learningRate,
      deltaPtr,
      metricsPtr,
    );

    delta.set(this.f64View.subarray(deltaPtr >> 3, (deltaPtr >> 3) + np));
    const mBase = metricsPtr >> 3;
    return {
      delta,
      meanEnergy: this.f64View[mBase] ?? 0,
      energyVariance: this.f64View[mBase + 1] ?? 0,
      updateNorm,
      traceT: this.f64View[mBase + 3] ?? 0,
    };
  }

  catalyticProg5X7Stream(
    frequencies: Int32Array,
    modulus = 1000003n,
    taus: readonly [bigint, bigint, bigint, bigint] = [424242n, 314159n, 271828n, 161803n],
  ): ZigCatalyticProg5X7Report {
    const count = frequencies.length;
    if (count === 0) {
      return {
        momentModP: 0n,
        r1Restored: true,
        r2Restored: true,
        r3Restored: true,
        allCatalyticRestored: true,
      };
    }
    const freqsBytes = (count * 4 + 7) & ~7;
    const tausBytes = 32;
    const metricsBytes = 32;
    this.ensureCapacity(freqsBytes + tausBytes + metricsBytes);

    const freqsPtr = this.scratchBase;
    const tausPtr = freqsPtr + freqsBytes;
    const metricsPtr = tausPtr + tausBytes;

    this.i32View.set(frequencies, freqsPtr >> 2);
    const tBase = tausPtr >> 3;
    this.i64View[tBase] = taus[0];
    this.i64View[tBase + 1] = taus[1];
    this.i64View[tBase + 2] = taus[2];
    this.i64View[tBase + 3] = taus[3];

    const momentModP = this.exports.cqm_catalytic_prog5_x7_stream(
      freqsPtr,
      count >>> 0,
      modulus,
      tausPtr,
      metricsPtr,
    );

    const mBase = metricsPtr >> 3;
    const r1Restored = this.i64View[mBase + 1] === 1n;
    const r2Restored = this.i64View[mBase + 2] === 1n;
    const r3Restored = this.i64View[mBase + 3] === 1n;
    return {
      momentModP,
      r1Restored,
      r2Restored,
      r3Restored,
      allCatalyticRestored: r1Restored && r2Restored && r3Restored,
    };
  }

  catalyticXorArenaFold(tau: Uint32Array, work: Uint32Array): ZigCatalyticXorArenaReport {
    const len = Math.min(tau.length, work.length);
    if (len === 0) {
      return {
        preHash: 0xcbf29ce484222325n,
        foldedHash: 0xcbf29ce484222325n,
        postHash: 0xcbf29ce484222325n,
        restored: true,
      };
    }
    const bufBytes = (len * 4 + 7) & ~7;
    const metricsBytes = 32;
    this.ensureCapacity(bufBytes * 2 + metricsBytes);

    const tauPtr = this.scratchBase;
    const workPtr = tauPtr + bufBytes;
    const metricsPtr = workPtr + bufBytes;

    this.u32View.set(tau.subarray(0, len), tauPtr >> 2);
    this.u32View.set(work.subarray(0, len), workPtr >> 2);

    this.exports.cqm_catalytic_xor_arena_fold(tauPtr, workPtr, len >>> 0, metricsPtr);

    // Copy the uncomputed tau slice back into the caller's live buffer to prove in-place fidelity
    tau.set(this.u32View.subarray(tauPtr >> 2, (tauPtr >> 2) + len), 0);

    const mBase = metricsPtr >> 3;
    const preHash = this.u64View[mBase] ?? 0n;
    const foldedHash = this.u64View[mBase + 1] ?? 0n;
    const postHash = this.u64View[mBase + 2] ?? 0n;
    const restored = this.u64View[mBase + 3] === 1n && preHash === postHash;
    return { preHash, foldedHash, postHash, restored };
  }

  instancedMatrixVitalsPack(
    inTransforms: Float32Array,
    inVitalsRaw: Float32Array,
    outMatrices: Float32Array,
    outVitals: Float32Array,
    count: number,
  ): number {
    const n = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
    if (
      n === 0 ||
      inTransforms.length < n * 10 ||
      inVitalsRaw.length < n * 5 ||
      outMatrices.length < n * 16 ||
      outVitals.length < n * 4
    ) {
      return 0;
    }
    const trBytes = n * 10 * 4;
    const vrBytes = n * 5 * 4;
    const matBytes = n * 16 * 4;
    const vitBytes = n * 4 * 4;
    this.ensureCapacity(trBytes + vrBytes + matBytes + vitBytes);

    const trPtr = this.scratchBase;
    const vrPtr = trPtr + trBytes;
    const matPtr = vrPtr + vrBytes;
    const vitPtr = matPtr + matBytes;

    this.f32View.set(inTransforms.subarray(0, n * 10), trPtr >> 2);
    this.f32View.set(inVitalsRaw.subarray(0, n * 5), vrPtr >> 2);

    const written = this.exports.cqm_instanced_matrix_vitals_pack(
      trPtr,
      vrPtr,
      matPtr,
      vitPtr,
      n >>> 0,
    );

    outMatrices.set(this.f32View.subarray(matPtr >> 2, (matPtr >> 2) + n * 16), 0);
    outVitals.set(this.f32View.subarray(vitPtr >> 2, (vitPtr >> 2) + n * 4), 0);
    return written;
  }

  grayScott9PtReactRgbaF32(
    u: Float32Array,
    v: Float32Array,
    pixels: Uint8Array,
    width: number,
    height: number,
    steps = 1,
    du = 1.0,
    dv = 0.5,
    feed = 0.0545,
    kill = 0.062,
    react = 1.0,
    dt = 1.0,
  ): { meanV: number; peakV: number } {
    const cells = width * height;
    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width <= 0 ||
      height <= 0 ||
      cells <= 0 ||
      u.length < cells ||
      v.length < cells ||
      pixels.length < cells * 4
    ) {
      return { meanV: 0, peakV: 0 };
    }
    const bytesPerGrid = cells * 4;
    const rgbaBytes = cells * 4;
    const statsBytes = 16;
    this.ensureCapacity(bytesPerGrid * 4 + rgbaBytes + statsBytes);

    const uPtr = this.scratchBase;
    const vPtr = uPtr + bytesPerGrid;
    const uScratchPtr = vPtr + bytesPerGrid;
    const vScratchPtr = uScratchPtr + bytesPerGrid;
    const rgbaOutPtr = vScratchPtr + bytesPerGrid;
    const statsPtr = rgbaOutPtr + rgbaBytes;

    this.f32View.set(u.subarray(0, cells), uPtr >> 2);
    this.f32View.set(v.subarray(0, cells), vPtr >> 2);

    this.exports.cqm_gray_scott_9pt_react_rgba_f32(
      uPtr,
      vPtr,
      uScratchPtr,
      vScratchPtr,
      rgbaOutPtr,
      width >>> 0,
      height >>> 0,
      Math.max(1, steps) >>> 0,
      du,
      dv,
      feed,
      kill,
      react,
      dt,
      statsPtr,
    );

    u.set(this.f32View.subarray(uPtr >> 2, (uPtr >> 2) + cells));
    v.set(this.f32View.subarray(vPtr >> 2, (vPtr >> 2) + cells));
    pixels.set(this.u8View.subarray(rgbaOutPtr, rgbaOutPtr + rgbaBytes));

    const meanV = this.f32View[statsPtr >> 2] ?? 0;
    const peakV = this.f32View[(statsPtr >> 2) + 1] ?? 0;
    return { meanV, peakV };
  }

  socialScanRange(
    from: number,
    to: number,
    n: number,
    dim: number,
    radius: number,
    cell: number,
    origin: number,
    budget: number,
    px: Float32Array,
    py: Float32Array,
    pz: Float32Array,
    group: Int32Array,
    type: Int32Array,
    energy: Float32Array,
    alive: Uint8Array,
    hostile: Uint8Array,
    shelter: Uint8Array,
    cellStart: Int32Array,
    cellItems: Int32Array,
    outNear: Int32Array,
    outNearD2: Float32Array,
    outKin: Int32Array,
    outKinD2: Float32Array,
    outSameType: Int32Array,
    outSameTypeD2: Float32Array,
    outFedKin: Int32Array,
    outFedKinEnergy: Float32Array,
    outCount: Int32Array,
    outKinCount: Int32Array,
    outThreatX: Float32Array,
    outThreatZ: Float32Array,
    outThreatCount: Int32Array,
    outOffset = from,
  ): boolean {
    const count = to - from;
    if (
      !Number.isInteger(from) ||
      !Number.isInteger(to) ||
      !Number.isInteger(n) ||
      !Number.isInteger(dim) ||
      !Number.isFinite(cell) ||
      count <= 0 ||
      from < 0 ||
      to > n ||
      n <= 0 ||
      dim <= 0 ||
      cell <= 0
    )
      return false;
    const align8 = (b: number): number => (b + 7) & ~7;
    const n4 = align8(n * 4);
    const n1 = align8(n);
    const csBytes = align8((dim * dim + 1) * 4);
    const c4 = align8(count * 4);
    const c12 = align8(count * 12);

    let cursor = this.scratchBase;
    const alloc = (bytes: number): number => {
      const p = cursor;
      cursor += bytes;
      return p;
    };
    const pxPtr = alloc(n4);
    const pyPtr = alloc(n4);
    const pzPtr = alloc(n4);
    const groupPtr = alloc(n4);
    const typePtr = alloc(n4);
    const energyPtr = alloc(n4);
    const alivePtr = alloc(n1);
    const hostilePtr = alloc(n1);
    const shelterPtr = alloc(n1);
    const cellStartPtr = alloc(csBytes);
    const cellItemsPtr = alloc(n4);
    const outNearPtr = alloc(c12);
    const outNearD2Ptr = alloc(c12);
    const outKinPtr = alloc(c4);
    const outKinD2Ptr = alloc(c4);
    const outSameTypePtr = alloc(c4);
    const outSameTypeD2Ptr = alloc(c4);
    const outFedKinPtr = alloc(c4);
    const outFedKinEnergyPtr = alloc(c4);
    const outCountPtr = alloc(c4);
    const outKinCountPtr = alloc(c4);
    const outThreatXPtr = alloc(c4);
    const outThreatZPtr = alloc(c4);
    const outThreatCountPtr = alloc(c4);

    this.ensureCapacity(cursor - this.scratchBase);

    this.f32View.set(px.subarray(0, n), pxPtr >> 2);
    this.f32View.set(py.subarray(0, n), pyPtr >> 2);
    this.f32View.set(pz.subarray(0, n), pzPtr >> 2);
    this.i32View.set(group.subarray(0, n), groupPtr >> 2);
    this.i32View.set(type.subarray(0, n), typePtr >> 2);
    this.f32View.set(energy.subarray(0, n), energyPtr >> 2);
    this.u8View.set(alive.subarray(0, n), alivePtr);
    this.u8View.set(hostile.subarray(0, n), hostilePtr);
    this.u8View.set(shelter.subarray(0, n), shelterPtr);
    this.i32View.set(cellStart.subarray(0, dim * dim + 1), cellStartPtr >> 2);
    this.i32View.set(cellItems.subarray(0, n), cellItemsPtr >> 2);

    const processed = this.exports.cqm_social_scan_range(
      from >>> 0,
      to >>> 0,
      dim >>> 0,
      radius,
      cell,
      origin,
      budget >>> 0,
      pxPtr,
      pyPtr,
      pzPtr,
      groupPtr,
      typePtr,
      energyPtr,
      alivePtr,
      hostilePtr,
      shelterPtr,
      cellStartPtr,
      cellItemsPtr,
      outNearPtr,
      outNearD2Ptr,
      outKinPtr,
      outKinD2Ptr,
      outSameTypePtr,
      outSameTypeD2Ptr,
      outFedKinPtr,
      outFedKinEnergyPtr,
      outCountPtr,
      outKinCountPtr,
      outThreatXPtr,
      outThreatZPtr,
      outThreatCountPtr,
    );
    if (processed !== count) return false;

    const nearBase = outOffset * 3;
    outNear.set(this.i32View.subarray(outNearPtr >> 2, (outNearPtr >> 2) + count * 3), nearBase);
    outNearD2.set(
      this.f32View.subarray(outNearD2Ptr >> 2, (outNearD2Ptr >> 2) + count * 3),
      nearBase,
    );
    outKin.set(this.i32View.subarray(outKinPtr >> 2, (outKinPtr >> 2) + count), outOffset);
    outKinD2.set(this.f32View.subarray(outKinD2Ptr >> 2, (outKinD2Ptr >> 2) + count), outOffset);
    outSameType.set(
      this.i32View.subarray(outSameTypePtr >> 2, (outSameTypePtr >> 2) + count),
      outOffset,
    );
    outSameTypeD2.set(
      this.f32View.subarray(outSameTypeD2Ptr >> 2, (outSameTypeD2Ptr >> 2) + count),
      outOffset,
    );
    outFedKin.set(this.i32View.subarray(outFedKinPtr >> 2, (outFedKinPtr >> 2) + count), outOffset);
    outFedKinEnergy.set(
      this.f32View.subarray(outFedKinEnergyPtr >> 2, (outFedKinEnergyPtr >> 2) + count),
      outOffset,
    );
    outCount.set(this.i32View.subarray(outCountPtr >> 2, (outCountPtr >> 2) + count), outOffset);
    outKinCount.set(
      this.i32View.subarray(outKinCountPtr >> 2, (outKinCountPtr >> 2) + count),
      outOffset,
    );
    outThreatX.set(
      this.f32View.subarray(outThreatXPtr >> 2, (outThreatXPtr >> 2) + count),
      outOffset,
    );
    outThreatZ.set(
      this.f32View.subarray(outThreatZPtr >> 2, (outThreatZPtr >> 2) + count),
      outOffset,
    );
    outThreatCount.set(
      this.i32View.subarray(outThreatCountPtr >> 2, (outThreatCountPtr >> 2) + count),
      outOffset,
    );
    return true;
  }

  connectomeStep(
    n: number,
    flatDim: number,
    flatHalf: number,
    cellSize: number,
    linkRadius: number,
    linkReach2: number,
    maxLinks: number,
    actStep: number,
    actMax: number,
    mutateAct: boolean,
    drawWeb: boolean,
    px: Float64Array,
    py: Float64Array,
    pz: Float64Array,
    nw: Float64Array,
    actPrev: Float64Array,
    ecoId: Float64Array,
    commHue: Float32Array,
    cellOffset: Int32Array,
    cellLen: Int32Array,
    cellItems: Int32Array,
    outActDelta: Float32Array,
    outPairs: Uint32Array,
    outLinkData: Float32Array,
  ): { linkCount: number; pairCount: number } {
    if (
      !Number.isInteger(n) ||
      !Number.isInteger(flatDim) ||
      !Number.isInteger(maxLinks) ||
      !Number.isFinite(cellSize) ||
      n <= 0 ||
      flatDim <= 0 ||
      cellSize <= 0 ||
      maxLinks <= 0
    )
      return { linkCount: 0, pairCount: 0 };
    const align8 = (b: number): number => (b + 7) & ~7;
    const n8 = align8(n * 8);
    const n4 = align8(n * 4);
    const gridCells = flatDim * flatDim;
    const g4 = align8(gridCells * 4);
    const pairsBytes = align8(maxLinks * 2 * 4);
    const linkDataBytes = drawWeb ? align8(maxLinks * 11 * 4) : 64;

    let cursor = this.scratchBase;
    const alloc = (bytes: number): number => {
      const p = cursor;
      cursor += bytes;
      return p;
    };
    const pxPtr = alloc(n8);
    const pyPtr = alloc(n8);
    const pzPtr = alloc(n8);
    const nwPtr = alloc(n8);
    const actPrevPtr = alloc(n8);
    const ecoIdPtr = alloc(n8);
    const outActDeltaPtr = alloc(n4);
    const commHuePtr = alloc(n4);
    const cellOffsetPtr = alloc(g4);
    const cellLenPtr = alloc(g4);
    const cellItemsPtr = alloc(n4);
    const outPairsPtr = alloc(pairsBytes);
    const outLinkDataPtr = alloc(linkDataBytes);
    const outCountsPtr = alloc(16);

    this.ensureCapacity(cursor - this.scratchBase);

    this.f64View.set(px.subarray(0, n), pxPtr >> 3);
    this.f64View.set(py.subarray(0, n), pyPtr >> 3);
    this.f64View.set(pz.subarray(0, n), pzPtr >> 3);
    this.f64View.set(nw.subarray(0, n), nwPtr >> 3);
    this.f64View.set(actPrev.subarray(0, n), actPrevPtr >> 3);
    this.f64View.set(ecoId.subarray(0, n), ecoIdPtr >> 3);
    this.f32View.set(commHue.subarray(0, n), commHuePtr >> 2);
    this.i32View.set(cellOffset.subarray(0, gridCells), cellOffsetPtr >> 2);
    this.i32View.set(cellLen.subarray(0, gridCells), cellLenPtr >> 2);
    this.i32View.set(cellItems.subarray(0, n), cellItemsPtr >> 2);

    this.exports.cqm_connectome_step(
      n >>> 0,
      flatDim >>> 0,
      flatHalf | 0,
      cellSize,
      linkRadius,
      linkReach2,
      maxLinks >>> 0,
      actStep,
      actMax,
      mutateAct ? 1 : 0,
      drawWeb ? 1 : 0,
      pxPtr,
      pyPtr,
      pzPtr,
      nwPtr,
      actPrevPtr,
      ecoIdPtr,
      commHuePtr,
      cellOffsetPtr,
      cellLenPtr,
      cellItemsPtr,
      outActDeltaPtr,
      outPairsPtr,
      outLinkDataPtr,
      outCountsPtr,
    );

    const linkCount = this.u32View[outCountsPtr >> 2] ?? 0;
    const pairCount = this.u32View[(outCountsPtr >> 2) + 1] ?? 0;
    if (mutateAct) {
      outActDelta.set(this.f32View.subarray(outActDeltaPtr >> 2, (outActDeltaPtr >> 2) + n), 0);
    }
    if (pairCount > 0) {
      outPairs.set(this.u32View.subarray(outPairsPtr >> 2, (outPairsPtr >> 2) + pairCount * 2), 0);
    }
    if (drawWeb && linkCount > 0) {
      outLinkData.set(
        this.f32View.subarray(outLinkDataPtr >> 2, (outLinkDataPtr >> 2) + linkCount * 11),
        0,
      );
    }
    return { linkCount, pairCount };
  }
}

let _singleton: ZigKernelBridge | null = null;

export function getZigKernelBridge(): ZigKernelBridge {
  if (!_singleton) {
    _singleton = new ZigKernelBridge();
  }
  return _singleton;
}

export function zigGrayScottStep(
  u: Float64Array,
  v: Float64Array,
  uOut: Float64Array,
  vOut: Float64Array,
  width: number,
  height: number,
  du = 0.16,
  dv = 0.08,
  feed = 0.035,
  kill = 0.06,
  dt = 1.0,
): number {
  return getZigKernelBridge().grayScottStep(
    u,
    v,
    uOut,
    vOut,
    width,
    height,
    du,
    dv,
    feed,
    kill,
    dt,
  );
}

export function zigGrayScottStepRgbaF32(
  u: Float32Array,
  v: Float32Array,
  pixels: Uint8Array,
  width: number,
  height: number,
  steps = 2,
  du = 0.16,
  dv = 0.08,
  feed = 0.037,
  kill = 0.06,
  dt = 1.0,
): { meanV: number; peakV: number } {
  return getZigKernelBridge().grayScottStepRgbaF32(
    u,
    v,
    pixels,
    width,
    height,
    steps,
    du,
    dv,
    feed,
    kill,
    dt,
  );
}

export function zigTdseStep(
  re: Float64Array,
  im: Float64Array,
  potential: Float64Array,
  dt = 0.01,
  dx = 1.0,
): number {
  return getZigKernelBridge().tdseStep(re, im, potential, dt, dx);
}

export function zigQgtFubiniStudy(
  psiRe: Float64Array,
  psiIm: Float64Array,
  dpsiRe: Float64Array,
  dpsiIm: Float64Array,
): number {
  return getZigKernelBridge().qgtFubiniStudy(psiRe, psiIm, dpsiRe, dpsiIm);
}

export function zigQgtlFullTensor2D(
  psiRe: Float64Array,
  psiIm: Float64Array,
  dmuRe: Float64Array,
  dmuIm: Float64Array,
  dnuRe: Float64Array,
  dnuIm: Float64Array,
  eps = 0.05,
): ZigQgtlTensor2DReport {
  return getZigKernelBridge().qgtlFullTensor2D(psiRe, psiIm, dmuRe, dmuIm, dnuRe, dnuIm, eps);
}

export function zigMoonlabIsingAnneal(
  nQubits: number,
  jCouplings: Float64Array,
  hFields: Float64Array,
  steps = 32,
  totalTime = 4.0,
  scheduleKind: MoonlabAnnealScheduleId = 2,
): ZigMoonlabAnnealReport {
  return getZigKernelBridge().moonlabIsingAnneal(
    nQubits,
    jCouplings,
    hFields,
    steps,
    totalTime,
    scheduleKind,
  );
}

export function zigQrngQuantumChaosStep(
  stateWords: BigUint64Array,
  outSamples: Float64Array,
  jitterEntropy = 0n,
): bigint {
  return getZigKernelBridge().qrngQuantumChaosStep(stateWords, outSamples, jitterEntropy);
}

export function zigEshkolTaylorDiff(
  x: number,
  y: number,
  z: number,
  omega = 1.618033988749895,
  coupling = 0.25,
): ZigEshkolTaylorReport {
  return getZigKernelBridge().eshkolTaylorDiff(x, y, z, omega, coupling);
}

export function zigEntityBrainBatchForward(
  weights: Float32Array,
  inputs: Float32Array,
  hidden: Float32Array,
  outputs: Float32Array,
  count: number,
): number {
  return getZigKernelBridge().entityBrainBatchForward(weights, inputs, hidden, outputs, count);
}

export function zigGlyphHebbianStep(
  hebbian: Float32Array,
  hidden: Float32Array,
  dim = 32,
  lr = 0.005,
  decay = 0.002,
): number {
  return getZigKernelBridge().glyphHebbianStep(hebbian, hidden, dim, lr, decay);
}

export function zigRosetteFnv1a64(payload: Uint8Array | string): bigint {
  return getZigKernelBridge().rosetteFnv1a64(payload);
}

export function zigPqWireBytes(
  validators: number,
  schemeId: PqSignatureSchemeId = 0,
  batchSize = 1,
): number {
  return getZigKernelBridge().pqWireBytes(validators, schemeId, batchSize);
}

export function zigGeoRefineVerifyFrame(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
): { determinant: number; orientation: 'ccw' | 'cw' | 'collinear'; certified: boolean } {
  return getZigKernelBridge().geoRefineVerifyFrame(ax, ay, bx, by, cx, cy);
}

export function zigEshkolDbspDeltaGemm(
  a: Float64Array,
  b: Float64Array,
  da: Float64Array,
  db: Float64Array,
  cInOut: Float64Array,
  dim: number,
): ZigEshkolDbspDeltaReport {
  return getZigKernelBridge().eshkolDbspDeltaGemm(a, b, da, db, cInOut, dim);
}

export function zigEshkolCyclotomic8Mul(
  a: BigInt64Array | readonly [bigint, bigint, bigint, bigint],
  b: BigInt64Array | readonly [bigint, bigint, bigint, bigint],
): ZigEshkolCyclotomic8Report {
  return getZigKernelBridge().eshkolCyclotomic8Mul(a, b);
}

export function zigMoonlabQwzChernFhs(mass: number, gridN = 12): ZigMoonlabQwzChernReport {
  return getZigKernelBridge().moonlabQwzChernFhs(mass, gridN);
}

export function zigLibirrepBdgSkyrmionMzm(
  gridL = 12,
  chargeQ = 1,
  mu = -3.0,
  jSd = 4.0,
  delta0 = 1.0,
): ZigLibirrepBdgSkyrmionReport {
  return getZigKernelBridge().libirrepBdgSkyrmionMzm(gridL, chargeQ, mu, jSd, delta0);
}

export function zigSbnnMinsrStep(
  grads: Float64Array,
  energies: Float64Array,
  nSamples: number,
  nParams: number,
  diagShift = 1e-2,
  learningRate = 0.05,
): ZigSbnnMinsrReport {
  return getZigKernelBridge().sbnnMinsrStep(
    grads,
    energies,
    nSamples,
    nParams,
    diagShift,
    learningRate,
  );
}

export function zigCatalyticProg5X7Stream(
  frequencies: Int32Array,
  modulus = 1000003n,
  taus: readonly [bigint, bigint, bigint, bigint] = [424242n, 314159n, 271828n, 161803n],
): ZigCatalyticProg5X7Report {
  return getZigKernelBridge().catalyticProg5X7Stream(frequencies, modulus, taus);
}

export function zigCatalyticXorArenaFold(
  tau: Uint32Array,
  work: Uint32Array,
): ZigCatalyticXorArenaReport {
  return getZigKernelBridge().catalyticXorArenaFold(tau, work);
}

export function zigInstancedMatrixVitalsPack(
  inTransforms: Float32Array,
  inVitalsRaw: Float32Array,
  outMatrices: Float32Array,
  outVitals: Float32Array,
  count: number,
): number {
  return getZigKernelBridge().instancedMatrixVitalsPack(
    inTransforms,
    inVitalsRaw,
    outMatrices,
    outVitals,
    count,
  );
}

export function zigGrayScott9PtReactRgbaF32(
  u: Float32Array,
  v: Float32Array,
  pixels: Uint8Array,
  width: number,
  height: number,
  steps = 1,
  du = 1.0,
  dv = 0.5,
  feed = 0.0545,
  kill = 0.062,
  react = 1.0,
  dt = 1.0,
): { meanV: number; peakV: number } {
  return getZigKernelBridge().grayScott9PtReactRgbaF32(
    u,
    v,
    pixels,
    width,
    height,
    steps,
    du,
    dv,
    feed,
    kill,
    react,
    dt,
  );
}

export function zigSocialScanRange(
  from: number,
  to: number,
  n: number,
  dim: number,
  radius: number,
  cell: number,
  origin: number,
  budget: number,
  px: Float32Array,
  py: Float32Array,
  pz: Float32Array,
  group: Int32Array,
  type: Int32Array,
  energy: Float32Array,
  alive: Uint8Array,
  hostile: Uint8Array,
  shelter: Uint8Array,
  cellStart: Int32Array,
  cellItems: Int32Array,
  outNear: Int32Array,
  outNearD2: Float32Array,
  outKin: Int32Array,
  outKinD2: Float32Array,
  outSameType: Int32Array,
  outSameTypeD2: Float32Array,
  outFedKin: Int32Array,
  outFedKinEnergy: Float32Array,
  outCount: Int32Array,
  outKinCount: Int32Array,
  outThreatX: Float32Array,
  outThreatZ: Float32Array,
  outThreatCount: Int32Array,
  outOffset = from,
): boolean {
  return getZigKernelBridge().socialScanRange(
    from,
    to,
    n,
    dim,
    radius,
    cell,
    origin,
    budget,
    px,
    py,
    pz,
    group,
    type,
    energy,
    alive,
    hostile,
    shelter,
    cellStart,
    cellItems,
    outNear,
    outNearD2,
    outKin,
    outKinD2,
    outSameType,
    outSameTypeD2,
    outFedKin,
    outFedKinEnergy,
    outCount,
    outKinCount,
    outThreatX,
    outThreatZ,
    outThreatCount,
    outOffset,
  );
}

export function zigConnectomeStep(
  n: number,
  flatDim: number,
  flatHalf: number,
  cellSize: number,
  linkRadius: number,
  linkReach2: number,
  maxLinks: number,
  actStep: number,
  actMax: number,
  mutateAct: boolean,
  drawWeb: boolean,
  px: Float64Array,
  py: Float64Array,
  pz: Float64Array,
  nw: Float64Array,
  actPrev: Float64Array,
  ecoId: Float64Array,
  commHue: Float32Array,
  cellOffset: Int32Array,
  cellLen: Int32Array,
  cellItems: Int32Array,
  outActDelta: Float32Array,
  outPairs: Uint32Array,
  outLinkData: Float32Array,
): { linkCount: number; pairCount: number } {
  return getZigKernelBridge().connectomeStep(
    n,
    flatDim,
    flatHalf,
    cellSize,
    linkRadius,
    linkReach2,
    maxLinks,
    actStep,
    actMax,
    mutateAct,
    drawWeb,
    px,
    py,
    pz,
    nw,
    actPrev,
    ecoId,
    commHue,
    cellOffset,
    cellLen,
    cellItems,
    outActDelta,
    outPairs,
    outLinkData,
  );
}

export function getZigKernelReceipt(): ZigKernelReceipt {
  const bridge = getZigKernelBridge();
  const ready = ZIG_EXPORT_NAMES.every(
    (name) => typeof (bridge.exports as unknown as Record<string, unknown>)[name] === 'function',
  );
  return {
    compilerVersion: CQM_ZIG_COMPILER_VERSION,
    wasmByteLength: CQM_ZIG_WASM_BYTE_LENGTH,
    wasmSha256: CQM_ZIG_WASM_SHA256,
    exports: [...ZIG_EXPORT_NAMES],
    ready,
  };
}
