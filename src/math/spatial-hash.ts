/**
 * Uniform-grid spatial hash over the XZ plane — flat direct-addressed fast table + overflow map.
 *
 * Covers cell coordinates `kx, kz ∈ [-64, 63]` (`128 × 128 = 16,384` cells, i.e., `±512u` at
 * `cellSize = 8` or `±1024u` at `cellSize = 16`) via an O(1) flat array with zero Map hashing and
 * zero heap allocation on rebuild (`clear()` recycles only the `usedFlatCount` occupied slots).
 * Coordinates outside `[-64, 63]` transparently spill into an overflow `Map<number, T[]>`, so
 * arbitrary coordinates remain supported with bit-identical `dx -> dz -> item` traversal order.
 *
 * Non-finite coordinates (`NaN` / `±Infinity`) are rejected cleanly on insert/query so corrupt
 * `NaN` buckets or infinite search rings can never occur.
 *
 * Known Bug 5 fix: `query()` fills one shared instance buffer — see its doc for the lifetime rule.
 */

interface CellQueryRecord<T> {
  readonly cx: number;
  readonly cz: number;
  readonly cr: number;
  readonly cells: T[][];
  generation: number;
}

type CellQueryBucket<T> = CellQueryRecord<T> | CellQueryRecord<T>[];

const FLAT_BITS = 7;
const FLAT_DIM = 1 << FLAT_BITS; // 128
const FLAT_HALF = FLAT_DIM >> 1; // 64 (cell coords -64..63)
const FLAT_LEN = FLAT_DIM * FLAT_DIM; // 16384
const EMPTY_CELLS: readonly (readonly never[])[] = Object.freeze([]);

export class SpatialHash<T extends { position: { x: number; z: number } }> {
  /** Cell side length in world units (legacy `CS`). */
  private readonly cellSize: number;
  /** Precomputed reciprocal `1 / cellSize` for faster coordinate binning. */
  private readonly invCellSize: number;
  /** Direct-addressed cell table for `kx, kz ∈ [-64, 63]`. */
  private readonly flatCells: (T[] | undefined)[];
  /** Flat indices currently occupied in `flatCells` (enables O(occupied) clear). */
  private readonly usedFlatIdx = new Int32Array(FLAT_LEN);
  private usedFlatCount = 0;
  /** Overflow cells outside `[-64, 63]` keyed by `kx * 10007 + kz`. */
  private readonly overflowCells = new Map<number, T[]>();
  /** Overflow cell arrays currently in `overflowCells`. */
  private readonly usedOverflow: T[][] = [];
  /** Pool of empty cell arrays (legacy `pool`) — reused across clear() cycles. */
  private readonly pool: T[][] = [];
  /** Shared query result buffer (Known Bug 5 fix). Contents valid only until the next query(). */
  private readonly result: T[] = [];
  /** Generation-cached live-cell views for `queryCells()`. */
  private readonly cellQueries = new Map<number, CellQueryBucket<T>>();
  /** Records populated in the current generation, so clear() invalidates only live borrowed views. */
  private readonly usedCellQueries: CellQueryRecord<T>[] = [];
  private cellQueryGeneration = 1;
  private itemCount = 0;

  /** Memoization state for back-to-back identical `query()` / `queryNearFirst()` calls. */
  private memoMode = 0;
  private resultCell = new Int32Array(64);
  private readonly subResult: T[] = [];
  private memoCx = 0;
  private memoCz = 0;
  private memoCr = 0;
  private memoBudget = 0;
  private memoSalt = 0;

  constructor(cellSize = 8) {
    this.cellSize = cellSize;
    this.invCellSize = 1 / cellSize;
    this.flatCells = Array.from<T[] | undefined>({ length: FLAT_LEN }).fill(undefined);
  }

  /** Cell side length in world units. */
  get cellWidth(): number {
    return this.cellSize;
  }

  /** Total items inserted since the last `clear()`. */
  get count(): number {
    return this.itemCount;
  }

  /** Whether any item spilled outside the flat `[-64, 63]` cell window. */
  get hasOverflow(): boolean {
    return this.usedOverflow.length > 0;
  }

  /** Flat grid side length (`128`) and half-offset (`64`) for fast-path consumers. */
  get flatGridDim(): number {
    return FLAT_DIM;
  }

  get flatGridHalf(): number {
    return FLAT_HALF;
  }

  /** Read a cell directly from the flat table (`0 <= gx, gz < 128`). */
  getFlatCell(gx: number, gz: number): readonly T[] | undefined {
    return this.flatCells[(gx << FLAT_BITS) | gz];
  }

  /** Read a cell directly by precomputed flat index (`(gx << 7) | gz`). */
  getFlatCellByIndex(idx: number): readonly T[] | undefined {
    return this.flatCells[idx];
  }

  /** Read occupied flat indices `[0..occupiedFlatCount)` for O(occupied) iteration. */
  get occupiedFlatCount(): number {
    return this.usedFlatCount;
  }

  get occupiedFlatIndices(): Int32Array {
    return this.usedFlatIdx;
  }

  /** O(1) cell lookup: direct array hit inside `[-64, 63]`, overflow Map outside. */
  private getCell(kx: number, kz: number): T[] | undefined {
    const gx = kx + FLAT_HALF;
    const gz = kz + FLAT_HALF;
    if (gx >= 0 && gx < FLAT_DIM && gz >= 0 && gz < FLAT_DIM) {
      return this.flatCells[(gx << FLAT_BITS) | gz];
    }
    return this.usedOverflow.length > 0 ? this.overflowCells.get(kx * 10007 + kz) : undefined;
  }

  /**
   * Empty every cell, recycling cell arrays into the pool. O(c) where c = live cells;
   * allocation-free.
   */
  clear(): void {
    const flat = this.flatCells;
    const usedIdx = this.usedFlatIdx;
    const pool = this.pool;
    for (let i = 0; i < this.usedFlatCount; i++) {
      const idx = usedIdx[i]!;
      const cell = flat[idx];
      if (cell !== undefined) {
        cell.length = 0;
        pool.push(cell);
        flat[idx] = undefined;
      }
    }
    this.usedFlatCount = 0;
    if (this.usedOverflow.length > 0) {
      for (let cell = this.usedOverflow.pop(); cell !== undefined; cell = this.usedOverflow.pop()) {
        cell.length = 0;
        pool.push(cell);
      }
      this.overflowCells.clear();
    }
    this.itemCount = 0;
    this.result.length = 0;
    this.memoMode = 0;
    for (
      let record = this.usedCellQueries.pop();
      record !== undefined;
      record = this.usedCellQueries.pop()
    ) {
      record.cells.length = 0;
      record.generation = 0;
    }
    this.cellQueryGeneration++;
    if (!Number.isSafeInteger(this.cellQueryGeneration)) {
      for (const bucket of this.cellQueries.values()) {
        if (Array.isArray(bucket)) {
          for (const record of bucket) record.generation = 0;
        } else {
          bucket.generation = 0;
        }
      }
      this.cellQueryGeneration = 1;
    }
  }

  /**
   * Insert an item under its current XZ position. O(1) amortized; allocation-free once the pool
   * is warm. Ignores items with non-finite coordinates.
   */
  insert(item: T): void {
    const px = item.position.x;
    const pz = item.position.z;
    if (!Number.isFinite(px) || !Number.isFinite(pz)) return;
    this.memoMode = 0;
    this.itemCount++;
    const inv = this.invCellSize;
    const kx = Math.floor(px * inv);
    const kz = Math.floor(pz * inv);
    const gx = kx + FLAT_HALF;
    const gz = kz + FLAT_HALF;
    if (gx >= 0 && gx < FLAT_DIM && gz >= 0 && gz < FLAT_DIM) {
      const idx = (gx << FLAT_BITS) | gz;
      let cell = this.flatCells[idx];
      if (cell === undefined) {
        cell = this.pool.pop() ?? [];
        this.flatCells[idx] = cell;
        this.usedFlatIdx[this.usedFlatCount++] = idx;
      }
      cell.push(item);
      return;
    }
    const key = kx * 10007 + kz;
    let cell = this.overflowCells.get(key);
    if (cell === undefined) {
      cell = this.pool.pop() ?? [];
      this.overflowCells.set(key, cell);
      this.usedOverflow.push(cell);
    }
    cell.push(item);
  }

  /**
   * Collect every item in the grid cells overlapping the square of half-width `radius` centred
   * on (x, z) — exact `dx -> dz -> item` traversal order. Shared buffer valid until next query().
   */
  query(x: number, z: number, radius: number): readonly T[] {
    const out = this.result;
    if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(radius) || radius < 0) {
      out.length = 0;
      this.memoMode = 0;
      return out;
    }
    const inv = this.invCellSize;
    const cr = Math.ceil(radius * inv);
    const cx = Math.floor(x * inv);
    const cz = Math.floor(z * inv);
    if (this.memoMode === 1 && this.memoCx === cx && this.memoCz === cz && this.memoCr >= cr) {
      if (this.memoCr === cr) return out;
      const sub = this.subResult;
      sub.length = 0;
      const tags = this.resultCell;
      for (let i = 0; i < out.length; i++) {
        const tag = tags[i]!;
        const dx = (tag >> 8) - 128;
        const dz = (tag & 255) - 128;
        if (dx >= -cr && dx <= cr && dz >= -cr && dz <= cr) sub.push(out[i]!);
      }
      return sub;
    }
    out.length = 0;
    const tagged = cr <= 127;
    this.memoMode = tagged ? 1 : 0;
    this.memoCx = cx;
    this.memoCz = cz;
    this.memoCr = cr;
    let tags = this.resultCell;
    const flat = this.flatCells;
    const hasOverflow = this.usedOverflow.length > 0;
    const minGx = cx - cr + FLAT_HALF;
    const maxGx = cx + cr + FLAT_HALF;
    const minGz = cz - cr + FLAT_HALF;
    const maxGz = cz + cr + FLAT_HALF;

    if (minGx >= 0 && maxGx < FLAT_DIM && minGz >= 0 && maxGz < FLAT_DIM) {
      for (let dx = -cr; dx <= cr; dx++) {
        const rowBase = (cx + dx + FLAT_HALF) << FLAT_BITS;
        for (let dz = -cr; dz <= cr; dz++) {
          const cell = flat[rowBase | (cz + dz + FLAT_HALF)];
          if (cell !== undefined) {
            const tag = ((dx + 128) << 8) | (dz + 128);
            for (let i = 0; i < cell.length; i++) {
              if (tagged) {
                if (out.length >= tags.length) {
                  const grown = new Int32Array(Math.max(64, tags.length * 2));
                  grown.set(tags);
                  tags = this.resultCell = grown;
                }
                tags[out.length] = tag;
              }
              out.push(cell[i]!);
            }
          }
        }
      }
      return out;
    }

    for (let dx = -cr; dx <= cr; dx++) {
      const kx = cx + dx;
      const gx = kx + FLAT_HALF;
      const xIn = gx >= 0 && gx < FLAT_DIM;
      const rowBase = gx << FLAT_BITS;
      for (let dz = -cr; dz <= cr; dz++) {
        const kz = cz + dz;
        const gz = kz + FLAT_HALF;
        const cell =
          xIn && gz >= 0 && gz < FLAT_DIM
            ? flat[rowBase | gz]
            : hasOverflow
              ? this.overflowCells.get(kx * 10007 + kz)
              : undefined;
        if (cell !== undefined) {
          const tag = ((dx + 128) << 8) | (dz + 128);
          for (let i = 0; i < cell.length; i++) {
            if (tagged) {
              if (out.length >= tags.length) {
                const grown = new Int32Array(Math.max(64, tags.length * 2));
                grown.set(tags);
                tags = this.resultCell = grown;
              }
              tags[out.length] = tag;
            }
            out.push(cell[i]!);
          }
        }
      }
    }
    return out;
  }

  /**
   * Bounded, nearest-cells-first variant of {@link query}: visits centre cell then outward square
   * rings in exact fixed order, stopping once `budget` items are collected. Allocation-free.
   */
  queryNearFirst(x: number, z: number, radius: number, budget: number, salt = 0): readonly T[] {
    const out = this.result;
    if (
      !Number.isFinite(x) ||
      !Number.isFinite(z) ||
      !Number.isFinite(radius) ||
      radius < 0 ||
      !Number.isFinite(budget) ||
      budget <= 0
    ) {
      out.length = 0;
      this.memoMode = 0;
      return out;
    }
    const inv = this.invCellSize;
    const cr = Math.ceil(radius * inv);
    const cx = Math.floor(x * inv);
    const cz = Math.floor(z * inv);
    const s = salt >>> 0;
    if (
      this.memoMode === 2 &&
      this.memoCx === cx &&
      this.memoCz === cz &&
      this.memoCr === cr &&
      this.memoBudget === budget &&
      this.memoSalt === s
    )
      return out;
    this.memoMode = 2;
    this.memoCx = cx;
    this.memoCz = cz;
    this.memoCr = cr;
    this.memoBudget = budget;
    this.memoSalt = s;
    out.length = 0;
    const gx0 = cx + FLAT_HALF;
    const gz0 = cz + FLAT_HALF;
    if (gx0 - cr >= 0 && gx0 + cr < FLAT_DIM && gz0 - cr >= 0 && gz0 + cr < FLAT_DIM) {
      if (this.takeFlatCell(gx0, gz0, budget, s)) return out;
      for (let k = 1; k <= cr; k++) {
        const zLo = gz0 - k;
        const zHi = gz0 + k;
        for (let d = -k; d <= k; d++) {
          const gx = gx0 + d;
          if (this.takeFlatCell(gx, zLo, budget, s) || this.takeFlatCell(gx, zHi, budget, s))
            return out;
        }
        const xLo = gx0 - k;
        const xHi = gx0 + k;
        for (let d = -k + 1; d <= k - 1; d++) {
          const gz = gz0 + d;
          if (this.takeFlatCell(xLo, gz, budget, s) || this.takeFlatCell(xHi, gz, budget, s))
            return out;
        }
      }
      return out;
    }
    if (this.takeCell(cx, cz, budget, s)) return out;
    for (let k = 1; k <= cr; k++) {
      for (let d = -k; d <= k; d++) {
        if (this.takeCell(cx + d, cz - k, budget, s) || this.takeCell(cx + d, cz + k, budget, s))
          return out;
      }
      for (let d = -k + 1; d <= k - 1; d++) {
        if (this.takeCell(cx - k, cz + d, budget, s) || this.takeCell(cx + k, cz + d, budget, s))
          return out;
      }
    }
    return out;
  }

  /** Fast direct-indexed cell take when the entire query square lies within `0..127`. */
  private takeFlatCell(gx: number, gz: number, budget: number, salt: number): boolean {
    const cell = this.flatCells[(gx << FLAT_BITS) | gz];
    const out = this.result;
    if (cell !== undefined) {
      const n = cell.length;
      if (n > 0) {
        const room = budget - out.length;
        const count = n < room ? n : room;
        let i = salt % n;
        for (let c = 0; c < count; c++) {
          out.push(cell[i]!);
          i = i + 1 === n ? 0 : i + 1;
        }
      }
    }
    return out.length >= budget;
  }

  /** Append a cell's items (from `salt mod length`, wrapping) until the buffer holds `budget`. */
  private takeCell(kx: number, kz: number, budget: number, salt: number): boolean {
    const cell = this.getCell(kx, kz);
    const out = this.result;
    if (cell !== undefined && cell.length > 0) {
      const n = cell.length;
      const room = budget - out.length;
      const count = n < room ? n : room;
      let i = salt % n;
      for (let c = 0; c < count; c++) {
        out.push(cell[i]!);
        i = i + 1 === n ? 0 : i + 1;
      }
    }
    return out.length >= budget;
  }

  /**
   * Return the non-empty live cells overlapping the same query square and in the exact same
   * `dx -> dz -> item` traversal order as {@link query}.
   */
  queryCells(x: number, z: number, radius: number): readonly (readonly T[])[] {
    if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(radius) || radius < 0) {
      return EMPTY_CELLS;
    }
    const inv = this.invCellSize;
    const cr = Math.ceil(radius * inv);
    const cx = Math.floor(x * inv);
    const cz = Math.floor(z * inv);
    const key = (cx * 10007 + cz) * 257 + cr;
    const bucket = this.cellQueries.get(key);
    let record: CellQueryRecord<T> | undefined;
    if (bucket !== undefined) {
      if (Array.isArray(bucket)) {
        for (let i = 0; i < bucket.length; i++) {
          const candidate = bucket[i];
          if (candidate && candidate.cx === cx && candidate.cz === cz && candidate.cr === cr) {
            record = candidate;
            break;
          }
        }
      } else if (bucket.cx === cx && bucket.cz === cz && bucket.cr === cr) {
        record = bucket;
      }
    }
    if (record === undefined) {
      record = { cx, cz, cr, cells: [], generation: 0 };
      if (bucket === undefined) this.cellQueries.set(key, record);
      else if (Array.isArray(bucket)) bucket.push(record);
      else this.cellQueries.set(key, [bucket, record]);
    }
    if (record.generation === this.cellQueryGeneration) return record.cells;
    const out = record.cells;
    out.length = 0;
    const flat = this.flatCells;
    const minGx = cx - cr + FLAT_HALF;
    const maxGx = cx + cr + FLAT_HALF;
    const minGz = cz - cr + FLAT_HALF;
    const maxGz = cz + cr + FLAT_HALF;
    if (minGx >= 0 && maxGx < FLAT_DIM && minGz >= 0 && maxGz < FLAT_DIM) {
      for (let dx = -cr; dx <= cr; dx++) {
        const rowBase = (cx + dx + FLAT_HALF) << FLAT_BITS;
        for (let dz = -cr; dz <= cr; dz++) {
          const cell = flat[rowBase | (cz + dz + FLAT_HALF)];
          if (cell !== undefined) out.push(cell);
        }
      }
    } else {
      const hasOverflow = this.usedOverflow.length > 0;
      for (let dx = -cr; dx <= cr; dx++) {
        const kx = cx + dx;
        const gx = kx + FLAT_HALF;
        const xIn = gx >= 0 && gx < FLAT_DIM;
        const rowBase = gx << FLAT_BITS;
        for (let dz = -cr; dz <= cr; dz++) {
          const kz = cz + dz;
          const gz = kz + FLAT_HALF;
          const cell =
            xIn && gz >= 0 && gz < FLAT_DIM
              ? flat[rowBase | gz]
              : hasOverflow
                ? this.overflowCells.get(kx * 10007 + kz)
                : undefined;
          if (cell !== undefined) out.push(cell);
        }
      }
    }
    record.generation = this.cellQueryGeneration;
    this.usedCellQueries.push(record);
    return out;
  }
}
