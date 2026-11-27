#!/usr/bin/env bun
/**
 * Runnable Example — Catalytic Register Programs & Zig 0.17.0 WebAssembly Kernels
 *
 * Demonstrates:
 *  1. Exact 3-register passive Pascal-row shear loops (`prog5_x7` T3a, `prog8_x13` T3d)
 *     computing x^(2t-3) mod p while restoring dirty catalytic registers bit-for-bit.
 *  2. 4-register zero-clean-workspace streaming frequency moment F_7(f) mod p in Zig WASM.
 *  3. Reversible in-place XOR borrow-and-restore verification (`CatalyticXorArena`).
 *  4. Zig 0.17.0 WebAssembly runtime receipt (`getZigKernelReceipt`).
 *
 * Run: `bun examples/catalytic-and-wasm.ts`
 */
import {
  CatalyticXorArena,
  catalyticStreamingFrequencyMoment,
  executeCatalyticR3Program,
} from '../src/math/catalytic-register';
import { getZigKernelReceipt } from '../src/math/zig-bridge';

const receipt = getZigKernelReceipt();
console.log(
  `[zig-wasm] compiler=${receipt.compilerVersion} bytes=${receipt.wasmByteLength} kernels=${receipt.exports.length} ready=${receipt.ready}`,
);

const p = 1_000_003n;
const r5 = executeCatalyticR3Program(5, 17n, 314159n, 271828n, p, 999n);
const r8 = executeCatalyticR3Program(8, 17n, 314159n, 271828n, p, 999n);
console.log(
  `[T3a prog5_x7] 17^7 mod ${p} = ${r5.computedDeltaR0} (exact=${r5.exactMatch}, restored=${r5.catalyticRestored})`,
);
console.log(
  `[T3d prog8_x13] 17^13 mod ${p} = ${r8.computedDeltaR0} (exact=${r8.exactMatch}, restored=${r8.catalyticRestored})`,
);

const stream = [2, 3, 5, 7, 11];
const tsMoment = catalyticStreamingFrequencyMoment(stream, 5, p);
const wasmMoment = CatalyticXorArena.streamMomentF7Wasm(new Int32Array(stream), p);
console.log(
  `[T3i F_7 stream] ts=${tsMoment.momentValue} wasm=${wasmMoment.momentModP} match=${tsMoment.momentValue === wasmMoment.momentModP} restored=${wasmMoment.allCatalyticRestored}`,
);

const live = new Uint32Array([0x12345678, 0x9abcdef0, 0xdeadbeef, 0xcafebabe]);
const work = new Uint32Array([0xa5a5a5a5, 0x5a5a5a5a, 0x0f0f0f0f, 0xf0f0f0f0]);
const fold = CatalyticXorArena.foldAndRestoreInPlace(live, work);
console.log(
  `[CatalyticXorArena] pre=${fold.preHash.toString(16)} folded=${fold.foldedHash.toString(16)} post=${fold.postHash.toString(16)} restored=${fold.restored}`,
);

if (
  !receipt.ready ||
  !r5.exactMatch ||
  !r5.catalyticRestored ||
  !r8.exactMatch ||
  !r8.catalyticRestored ||
  tsMoment.momentValue !== wasmMoment.momentModP ||
  !wasmMoment.allCatalyticRestored ||
  !fold.restored
) {
  process.exit(1);
}
