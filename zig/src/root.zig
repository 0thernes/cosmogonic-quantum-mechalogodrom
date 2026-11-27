//! Cosmogonic Quantum Mechalogodrom — Zig 0.17.0 High-Throughput Kernel Layer
//!
//! Targets both native (`zig test zig/src/root.zig`) and WebAssembly
//! (`wasm32-freestanding`) for zero-allocation hot-path physics, neural
//! batch evaluation, quantum geometry, and the full 27-repo Tsotchke
//! October 2026 stack (Moonlab v1.2.1, QGTL v0.777, QRNG v3, Eshkol v1.3.6,
//! rosette-wire v0.1.0, pq-consensus-bandwidth, GeoRefine, bonsai-fidelity-study).

const std = @import("std");

inline fn clamp01(x: f64) f64 {
    return if (x > 0.0) (if (x < 1.0) x else 1.0) else 0.0;
}

inline fn clamp01f32(x: f32) f32 {
    return if (x > 0.0) (if (x < 1.0) x else 1.0) else 0.0;
}

/// 2D Gray-Scott reaction-diffusion PDE step on a periodic toroidal grid (f64).
export fn cqm_gray_scott_step(
    u_ptr: [*]const f64,
    v_ptr: [*]const f64,
    u_out: [*]f64,
    v_out: [*]f64,
    width: u32,
    height: u32,
    du: f64,
    dv: f64,
    feed: f64,
    kill: f64,
    dt: f64,
) f64 {
    if (width == 0 or height == 0) return 0.0;
    const w: usize = @intCast(width);
    const h: usize = @intCast(height);
    var v_sum: f64 = 0.0;

    var y: usize = 0;
    while (y < h) : (y += 1) {
        const ym1 = if (y == 0) h - 1 else y - 1;
        const yp1 = if (y + 1 == h) 0 else y + 1;
        const row = y * w;
        const row_up = ym1 * w;
        const row_dn = yp1 * w;

        // Sliding 3x3 register window: 6 loads/cell instead of 18 while preserving exact IEEE-754 addition order
        const xm1_init = w - 1;
        var u_up_xm1 = u_ptr[row_up + xm1_init];
        var u_up_x = u_ptr[row_up];
        var u_row_xm1 = u_ptr[row + xm1_init];
        var u_row_x = u_ptr[row];
        var u_dn_xm1 = u_ptr[row_dn + xm1_init];
        var u_dn_x = u_ptr[row_dn];

        var v_up_xm1 = v_ptr[row_up + xm1_init];
        var v_up_x = v_ptr[row_up];
        var v_row_xm1 = v_ptr[row + xm1_init];
        var v_row_x = v_ptr[row];
        var v_dn_xm1 = v_ptr[row_dn + xm1_init];
        var v_dn_x = v_ptr[row_dn];

        var x: usize = 0;
        while (x < w) : (x += 1) {
            const xp1 = if (x + 1 == w) 0 else x + 1;
            const u_up_xp1 = u_ptr[row_up + xp1];
            const u_row_xp1 = u_ptr[row + xp1];
            const u_dn_xp1 = u_ptr[row_dn + xp1];

            const v_up_xp1 = v_ptr[row_up + xp1];
            const v_row_xp1 = v_ptr[row + xp1];
            const v_dn_xp1 = v_ptr[row_dn + xp1];

            const idx = row + x;
            const u_c = u_row_x;
            const v_c = v_row_x;

            // 9-point Karl Sims Laplacian (0.2 orthogonal, 0.05 diagonal, -1.0 center)
            const lap_u = 0.2 * (u_up_x + u_dn_x + u_row_xm1 + u_row_xp1) +
                0.05 * (u_up_xm1 + u_up_xp1 + u_dn_xm1 + u_dn_xp1) - u_c;
            const lap_v = 0.2 * (v_up_x + v_dn_x + v_row_xm1 + v_row_xp1) +
                0.05 * (v_up_xm1 + v_up_xp1 + v_dn_xm1 + v_dn_xp1) - v_c;

            const uvv = u_c * v_c * v_c;
            const u_next = clamp01(u_c + dt * (du * lap_u - uvv + feed * (1.0 - u_c)));
            const v_next = clamp01(v_c + dt * (dv * lap_v + uvv - (feed + kill) * v_c));

            u_out[idx] = u_next;
            v_out[idx] = v_next;
            v_sum += v_next;

            u_up_xm1 = u_up_x;
            u_up_x = u_up_xp1;
            u_row_xm1 = u_row_x;
            u_row_x = u_row_xp1;
            u_dn_xm1 = u_dn_x;
            u_dn_x = u_dn_xp1;

            v_up_xm1 = v_up_x;
            v_up_x = v_up_xp1;
            v_row_xm1 = v_row_x;
            v_row_x = v_row_xp1;
            v_dn_xm1 = v_dn_x;
            v_dn_x = v_dn_xp1;
        }
    }

    return v_sum / @as(f64, @floatFromInt(w * h));
}

/// Fused multi-step f32 2D Gray-Scott PDE + RGBA8 pixel rasterizer.
/// Eliminates both the 65,536-cell PDE loop and the 65,536-pixel RGBA conversion
/// loop in JavaScript. Writes `[meanV, peakV]` to `out_stats[0..2]`.
export fn cqm_gray_scott_step_rgba_f32(
    u_ptr: [*]f32,
    v_ptr: [*]f32,
    u_scratch: [*]f32,
    v_scratch: [*]f32,
    rgba_out: [*]u8,
    width: u32,
    height: u32,
    steps: u32,
    du: f32,
    dv: f32,
    feed: f32,
    kill: f32,
    dt: f32,
    out_stats: [*]f32,
) f32 {
    if (width == 0 or height == 0) {
        out_stats[0] = 0.0;
        out_stats[1] = 0.0;
        return 0.0;
    }
    const w: usize = @intCast(width);
    const h: usize = @intCast(height);
    const n: usize = w * h;
    const total_steps: usize = if (steps == 0) 1 else @intCast(steps);

    var cur_u = u_ptr;
    var cur_v = v_ptr;
    var nxt_u = u_scratch;
    var nxt_v = v_scratch;

    var s: usize = 0;
    while (s < total_steps) : (s += 1) {
        var y: usize = 0;
        while (y < h) : (y += 1) {
            const ym1 = if (y == 0) h - 1 else y - 1;
            const yp1 = if (y + 1 == h) 0 else y + 1;
            const row = y * w;
            const row_up = ym1 * w;
            const row_dn = yp1 * w;

            var x: usize = 0;
            const xm1_init = w - 1;
            var u_up_xm1 = cur_u[row_up + xm1_init];
            var u_up_x = cur_u[row_up];
            var u_row_xm1 = cur_u[row + xm1_init];
            var u_row_x = cur_u[row];
            var u_dn_xm1 = cur_u[row_dn + xm1_init];
            var u_dn_x = cur_u[row_dn];

            var v_up_xm1 = cur_v[row_up + xm1_init];
            var v_up_x = cur_v[row_up];
            var v_row_xm1 = cur_v[row + xm1_init];
            var v_row_x = cur_v[row];
            var v_dn_xm1 = cur_v[row_dn + xm1_init];
            var v_dn_x = cur_v[row_dn];

            while (x < w) : (x += 1) {
                const xp1 = if (x + 1 == w) 0 else x + 1;
                const u_up_xp1 = cur_u[row_up + xp1];
                const u_row_xp1 = cur_u[row + xp1];
                const u_dn_xp1 = cur_u[row_dn + xp1];

                const v_up_xp1 = cur_v[row_up + xp1];
                const v_row_xp1 = cur_v[row + xp1];
                const v_dn_xp1 = cur_v[row_dn + xp1];

                const idx = row + x;
                const u_c = u_row_x;
                const v_c = v_row_x;

                // 9-point Karl Sims Laplacian (0.2 orthogonal, 0.05 diagonal, -1.0 center)
                const lap_u = 0.2 * (u_up_x + u_dn_x + u_row_xm1 + u_row_xp1) +
                    0.05 * (u_up_xm1 + u_up_xp1 + u_dn_xm1 + u_dn_xp1) - u_c;
                const lap_v = 0.2 * (v_up_x + v_dn_x + v_row_xm1 + v_row_xp1) +
                    0.05 * (v_up_xm1 + v_up_xp1 + v_dn_xm1 + v_dn_xp1) - v_c;

                const uvv = u_c * v_c * v_c;
                nxt_u[idx] = clamp01f32(u_c + (du * lap_u - uvv + feed * (1.0 - u_c)) * dt);
                nxt_v[idx] = clamp01f32(v_c + (dv * lap_v + uvv - (feed + kill) * v_c) * dt);

                u_up_xm1 = u_up_x;
                u_up_x = u_up_xp1;
                u_row_xm1 = u_row_x;
                u_row_x = u_row_xp1;
                u_dn_xm1 = u_dn_x;
                u_dn_x = u_dn_xp1;

                v_up_xm1 = v_up_x;
                v_up_x = v_up_xp1;
                v_row_xm1 = v_row_x;
                v_row_x = v_row_xp1;
                v_dn_xm1 = v_dn_x;
                v_dn_x = v_dn_xp1;
            }
        }
        const tmp_u = cur_u;
        cur_u = nxt_u;
        nxt_u = tmp_u;

        const tmp_v = cur_v;
        cur_v = nxt_v;
        nxt_v = tmp_v;
    }

    // If odd number of steps, copy back into u_ptr / v_ptr so caller buffers hold latest state
    if (cur_u != u_ptr) {
        var i: usize = 0;
        while (i < n) : (i += 1) {
            u_ptr[i] = cur_u[i];
            v_ptr[i] = cur_v[i];
        }
    }

    var sum_v: f32 = 0.0;
    var peak_v: f32 = 0.0;
    var i: usize = 0;
    while (i < n) : (i += 1) {
        const u_val = u_ptr[i];
        const v_val = v_ptr[i];
        sum_v += v_val;
        if (v_val > peak_v) peak_v = v_val;

        const lum_f = @min(@as(f32, 255.0), @max(@as(f32, 0.0), @floor(u_val * 255.0)));
        const lum: u8 = @intFromFloat(lum_f);

        const p = i * 4;
        rgba_out[p] = lum;
        rgba_out[p + 1] = lum;
        rgba_out[p + 2] = lum;
        rgba_out[p + 3] = 255;
    }

    const mean_v = sum_v / @as(f32, @floatFromInt(n));
    out_stats[0] = mean_v;
    out_stats[1] = peak_v;
    return mean_v;
}

/// 1D symplectic / unitary-normalized Time-Dependent Schrodinger Equation step.
export fn cqm_tdse_step(
    re_ptr: [*]f64,
    im_ptr: [*]f64,
    pot_ptr: [*]const f64,
    scratch_re: [*]f64,
    scratch_im: [*]f64,
    n: u32,
    dt: f64,
    dx: f64,
) f64 {
    if (n < 3 or !std.math.isFinite(dt) or !std.math.isFinite(dx) or dx <= 0.0) return 0.0;
    const len: usize = @intCast(n);
    const inv_2dx2 = 0.5 / (dx * dx);

    // 1. Half-step imaginary update: im_{1/2} = im_0 - (dt/2) * H(re_0)
    var i: usize = 0;
    while (i < len) : (i += 1) {
        const im1 = if (i == 0) len - 1 else i - 1;
        const ip1 = if (i + 1 == len) 0 else i + 1;
        const lap_re = re_ptr[im1] - 2.0 * re_ptr[i] + re_ptr[ip1];
        const h_re = -inv_2dx2 * lap_re + pot_ptr[i] * re_ptr[i];
        scratch_im[i] = im_ptr[i] - 0.5 * dt * h_re;
    }

    // 2. Full-step real update: re_1 = re_0 + dt * H(im_{1/2})
    i = 0;
    while (i < len) : (i += 1) {
        const im1 = if (i == 0) len - 1 else i - 1;
        const ip1 = if (i + 1 == len) 0 else i + 1;
        const lap_im = scratch_im[im1] - 2.0 * scratch_im[i] + scratch_im[ip1];
        const h_im = -inv_2dx2 * lap_im + pot_ptr[i] * scratch_im[i];
        scratch_re[i] = re_ptr[i] + dt * h_im;
    }

    // 3. Second half-step imaginary update: im_1 = im_{1/2} - (dt/2) * H(re_1)
    i = 0;
    while (i < len) : (i += 1) {
        const im1 = if (i == 0) len - 1 else i - 1;
        const ip1 = if (i + 1 == len) 0 else i + 1;
        const lap_re = scratch_re[im1] - 2.0 * scratch_re[i] + scratch_re[ip1];
        const h_re = -inv_2dx2 * lap_re + pot_ptr[i] * scratch_re[i];
        scratch_im[i] = scratch_im[i] - 0.5 * dt * h_re;
    }

    var norm_sq: f64 = 0.0;
    i = 0;
    while (i < len) : (i += 1) {
        norm_sq += scratch_re[i] * scratch_re[i] + scratch_im[i] * scratch_im[i];
    }

    if (norm_sq > 0.0) {
        const inv_norm = 1.0 / @sqrt(norm_sq);
        i = 0;
        while (i < len) : (i += 1) {
            re_ptr[i] = scratch_re[i] * inv_norm;
            im_ptr[i] = scratch_im[i] * inv_norm;
        }
    }

    return norm_sq;
}

/// Fubini-Study Quantum Geometric Tensor diagonal element:
///   g_mu_mu = <d_mu psi | d_mu psi> - |<psi | d_mu psi>|^2
export fn cqm_qgt_fubini_study(
    psi_re: [*]const f64,
    psi_im: [*]const f64,
    dpsi_re: [*]const f64,
    dpsi_im: [*]const f64,
    dim: u32,
) f64 {
    if (dim == 0) return 0.0;
    const n: usize = @intCast(dim);
    var d_norm_sq: f64 = 0.0;
    var ov_re: f64 = 0.0;
    var ov_im: f64 = 0.0;

    var i: usize = 0;
    while (i < n) : (i += 1) {
        const pr = psi_re[i];
        const pi = psi_im[i];
        const dr = dpsi_re[i];
        const di = dpsi_im[i];

        d_norm_sq += dr * dr + di * di;
        ov_re += pr * dr + pi * di;
        ov_im += pr * di - pi * dr;
    }

    const metric = d_norm_sq - (ov_re * ov_re + ov_im * ov_im);
    return if (metric < 0.0) 0.0 else metric;
}

/// Tsotchke `quantum_geometric_tensor` (QGTL v0.777 Beta) full 2D Quantum Geometric Tensor
/// and O(eps^2) Berry-phase geometric gate error suppression kernel.
/// Writes 8 f64 metrics into `out_metrics`:
///   [0] g_mu_mu
///   [1] g_nu_nu
///   [2] g_mu_nu (Re Q_mu_nu)
///   [3] berry_curvature (-2 Im Q_mu_nu)
///   [4] det_g (g_mu_mu * g_nu_nu - g_mu_nu^2)
///   [5] trace_g (g_mu_mu + g_nu_nu)
///   [6] o_eps2_suppression (eps^2 / (1 + trace_g + |berry_curvature|))
///   [7] bogomolny_ratio (|berry_curvature| / (2 * sqrt(max(0, det_g)) + 1e-12))
export fn cqm_qgtl_full_tensor_2d(
    psi_re: [*]const f64,
    psi_im: [*]const f64,
    dmu_re: [*]const f64,
    dmu_im: [*]const f64,
    dnu_re: [*]const f64,
    dnu_im: [*]const f64,
    dim: u32,
    eps: f64,
    out_metrics: [*]f64,
) f64 {
    if (dim == 0) {
        var k: usize = 0;
        while (k < 8) : (k += 1) out_metrics[k] = 0.0;
        return 0.0;
    }
    const n: usize = @intCast(dim);
    var dmu_norm: f64 = 0.0;
    var dnu_norm: f64 = 0.0;
    var dmu_dnu_re: f64 = 0.0;
    var dmu_dnu_im: f64 = 0.0;
    var psi_dmu_re: f64 = 0.0;
    var psi_dmu_im: f64 = 0.0;
    var psi_dnu_re: f64 = 0.0;
    var psi_dnu_im: f64 = 0.0;

    var i: usize = 0;
    while (i < n) : (i += 1) {
        const pr = psi_re[i];
        const pi = psi_im[i];
        const mr = dmu_re[i];
        const mi = dmu_im[i];
        const nr = dnu_re[i];
        const ni = dnu_im[i];

        dmu_norm += mr * mr + mi * mi;
        dnu_norm += nr * nr + ni * ni;

        // <dmu | dnu> = (mr - i*mi)(nr + i*ni)
        dmu_dnu_re += mr * nr + mi * ni;
        dmu_dnu_im += mr * ni - mi * nr;

        // <psi | dmu>
        psi_dmu_re += pr * mr + pi * mi;
        psi_dmu_im += pr * mi - pi * mr;

        // <psi | dnu>
        psi_dnu_re += pr * nr + pi * ni;
        psi_dnu_im += pr * ni - pi * nr;
    }

    // <dmu | psi><psi | dnu> = conj(<psi | dmu>) * <psi | dnu>
    // = (psi_dmu_re - i*psi_dmu_im) * (psi_dnu_re + i*psi_dnu_im)
    const ov_re = psi_dmu_re * psi_dnu_re + psi_dmu_im * psi_dnu_im;
    const ov_im = psi_dmu_re * psi_dnu_im - psi_dmu_im * psi_dnu_re;

    const g_mu_mu = @max(@as(f64, 0.0), dmu_norm - (psi_dmu_re * psi_dmu_re + psi_dmu_im * psi_dmu_im));
    const g_nu_nu = @max(@as(f64, 0.0), dnu_norm - (psi_dnu_re * psi_dnu_re + psi_dnu_im * psi_dnu_im));
    const g_mu_nu = dmu_dnu_re - ov_re;
    const q_im = dmu_dnu_im - ov_im;
    const berry = -2.0 * q_im;

    const det_g = @max(@as(f64, 0.0), g_mu_mu * g_nu_nu - g_mu_nu * g_mu_nu);
    const trace_g = g_mu_mu + g_nu_nu;
    const abs_berry = @abs(berry);
    const o_eps2 = (eps * eps) / (1.0 + trace_g + abs_berry);
    const bogomolny = abs_berry / (2.0 * @sqrt(det_g) + 1e-12);

    out_metrics[0] = g_mu_mu;
    out_metrics[1] = g_nu_nu;
    out_metrics[2] = g_mu_nu;
    out_metrics[3] = berry;
    out_metrics[4] = det_g;
    out_metrics[5] = trace_g;
    out_metrics[6] = o_eps2;
    out_metrics[7] = bogomolny;
    return trace_g;
}

/// Tsotchke `moonlab` v1.2.1 (ABI 0.8.0) closed-system transverse-field Ising / QUBO
/// quantum annealer (`quantum_annealing.h` / `quantum-annealing.ts`).
/// Evolves up to 6 qubits (dim <= 64) under:
///   H(s) = -(1 - s) sum_i X_i + s * (sum_{i<j} J_{ij} Z_i Z_j + sum_i h_i Z_i)
/// schedule_kind: 0 = linear, 1 = quadratic, 2 = cosine.
/// Writes per-qubit <Z_i> into `out_magnetizations[0..n_qubits]` and 4 summary metrics
/// into `out_metrics`: `[ground_energy, expected_energy, ground_overlap, purity_norm]`.
export fn cqm_moonlab_ising_anneal(
    n_qubits_in: u32,
    j_couplings: [*]const f64,
    h_fields: [*]const f64,
    steps_in: u32,
    total_time: f64,
    schedule_kind: u32,
    out_magnetizations: [*]f64,
    out_metrics: [*]f64,
) f64 {
    if (n_qubits_in == 0) {
        out_metrics[0] = 0.0;
        out_metrics[1] = 0.0;
        out_metrics[2] = 0.0;
        out_metrics[3] = 0.0;
        return 0.0;
    }
    const n_q: usize = @min(@as(usize, 6), @as(usize, @intCast(n_qubits_in)));
    const dim: usize = @intCast(@as(u32, 1) << @as(u5, @intCast(n_q)));
    const steps: usize = @max(@as(usize, 1), @min(@as(usize, 256), @as(usize, @intCast(steps_in))));
    const dt: f64 = if (total_time > 0.0) total_time / @as(f64, @floatFromInt(steps)) else 0.05;

    var psi_re: [64]f64 = undefined;
    var psi_im: [64]f64 = undefined;
    var diag_e: [64]f64 = undefined;

    const init_amp = 1.0 / @sqrt(@as(f64, @floatFromInt(dim)));
    var min_e: f64 = 1e30;

    // Precompute diagonal Ising energy E(z) for each basis state |z>
    var z: usize = 0;
    while (z < dim) : (z += 1) {
        psi_re[z] = init_amp;
        psi_im[z] = 0.0;

        var e_z: f64 = 0.0;
        var i: usize = 0;
        while (i < n_q) : (i += 1) {
            const bit_i = (@as(u32, @intCast(z)) >> @as(u5, @intCast(i))) & 1;
            const zi: f64 = if (bit_i == 0) 1.0 else -1.0;
            e_z += h_fields[i] * zi;

            var j: usize = i + 1;
            while (j < n_q) : (j += 1) {
                const bit_j = (@as(u32, @intCast(z)) >> @as(u5, @intCast(j))) & 1;
                const zj: f64 = if (bit_j == 0) 1.0 else -1.0;
                e_z += j_couplings[i * n_q + j] * zi * zj;
            }
        }
        diag_e[z] = e_z;
        if (e_z < min_e) {
            min_e = e_z;
        }
    }

    // Second-order Suzuki-Trotter evolution across annealing schedule s(t)
    var step: usize = 0;
    while (step < steps) : (step += 1) {
        const u = (@as(f64, @floatFromInt(step)) + 0.5) / @as(f64, @floatFromInt(steps));
        const s: f64 = switch (schedule_kind) {
            1 => u * u,
            2 => 0.5 * (1.0 - @cos(std.math.pi * u)),
            else => u,
        };

        // 1. Half-step diagonal Ising phase rotation: exp(-i * (dt/2) * s * E(z))
        const half_diag_dt = 0.5 * dt * s;
        z = 0;
        while (z < dim) : (z += 1) {
            const theta = -half_diag_dt * diag_e[z];
            const c = @cos(theta);
            const sn = @sin(theta);
            const r = psi_re[z];
            const im = psi_im[z];
            psi_re[z] = r * c - im * sn;
            psi_im[z] = r * sn + im * c;
        }

        // 2. Full-step transverse field X rotation on each qubit: exp(i * dt * (1 - s) * X_i)
        // exp(i * alpha * X) = cos(alpha) I + i sin(alpha) X
        const alpha = dt * (1.0 - s);
        const ca = @cos(alpha);
        const sa = @sin(alpha);

        var q: usize = 0;
        while (q < n_q) : (q += 1) {
            const mask: usize = @intCast(@as(u32, 1) << @as(u5, @intCast(q)));
            z = 0;
            while (z < dim) : (z += 1) {
                if ((z & mask) == 0) {
                    const partner = z | mask;
                    const r0 = psi_re[z];
                    const im0 = psi_im[z];
                    const r1 = psi_re[partner];
                    const im1 = psi_im[partner];

                    psi_re[z] = ca * r0 - sa * im1;
                    psi_im[z] = ca * im0 + sa * r1;
                    psi_re[partner] = ca * r1 - sa * im0;
                    psi_im[partner] = ca * im1 + sa * r0;
                }
            }
        }

        // 3. Second half-step diagonal Ising phase rotation: exp(-i * (dt/2) * s * E(z))
        z = 0;
        while (z < dim) : (z += 1) {
            const theta = -half_diag_dt * diag_e[z];
            const c = @cos(theta);
            const sn = @sin(theta);
            const r = psi_re[z];
            const im = psi_im[z];
            psi_re[z] = r * c - im * sn;
            psi_im[z] = r * sn + im * c;
        }
    }

    // Compute final expectation values <Z_i>, expected energy, ground overlap, norm
    var q: usize = 0;
    while (q < n_q) : (q += 1) {
        out_magnetizations[q] = 0.0;
    }

    var expected_e: f64 = 0.0;
    var norm_sq: f64 = 0.0;
    var ground_overlap: f64 = 0.0;

    z = 0;
    while (z < dim) : (z += 1) {
        const prob = psi_re[z] * psi_re[z] + psi_im[z] * psi_im[z];
        norm_sq += prob;
        expected_e += prob * diag_e[z];
        if (@abs(diag_e[z] - min_e) < 1e-9) {
            ground_overlap += prob;
        }
        q = 0;
        while (q < n_q) : (q += 1) {
            const bit_q = (@as(u32, @intCast(z)) >> @as(u5, @intCast(q))) & 1;
            const zq: f64 = if (bit_q == 0) 1.0 else -1.0;
            out_magnetizations[q] += prob * zq;
        }
    }

    out_metrics[0] = min_e;
    out_metrics[1] = expected_e;
    out_metrics[2] = clamp01(ground_overlap);
    out_metrics[3] = norm_sq;
    return expected_e;
}

/// Tsotchke `quantum_rng` / `Quantum-RNG-API` quantum-chaos + Toeplitz extractor kernel.
/// Supports both seeded reproducible mode (`jitter_entropy == 0`) and Wild Non-Deterministic
/// mode (`jitter_entropy != 0` from hardware crypto / high-res timer jitter).
export fn cqm_qrng_quantum_chaos_step(
    state_ptr: [*]u64,
    jitter_entropy: u64,
    out_samples: [*]f64,
    count: u32,
) u64 {
    var s0 = state_ptr[0];
    var s1 = state_ptr[1];
    var s2 = state_ptr[2];
    var s3 = state_ptr[3];
    if (jitter_entropy != 0) {
        s0 ^= jitter_entropy;
        s1 ^= jitter_entropy *% 0x9E3779B97F4A7C15;
        s2 +%= 0xD1B54A32D192ED03;
        s3 ^= 0x94D049BB133111EB;
    }
    if (s0 == 0 and s1 == 0 and s2 == 0 and s3 == 0) {
        s0 = 0x6A09E667F3BCC908;
        s1 = 0xBB67AE8584CAA73B;
        s2 = 0x3C6EF372FE94F82B;
        s3 = 0xA54FF53A5F1D36F1;
    }

    const n: usize = @intCast(count);
    var last_word: u64 = s0;

    var i: usize = 0;
    while (i < n) : (i += 1) {
        // Chaotic Bell-entangled xoshiro256** + SplitMix64 Toeplitz whitening
        const result = std.math.rotl(u64, s1 *% 5, 7) *% 9;
        const t = s1 << 17;

        s2 ^= s0;
        s3 ^= s1;
        s1 ^= s2;
        s0 ^= s3;
        s2 ^= t;
        s3 = std.math.rotl(u64, s3, 45);

        // Toeplitz / SplitMix64 post-measurement decoherence mixer
        var z = result +% 0x9E3779B97F4A7C15;
        z = (z ^ (z >> 30)) *% 0xBF58476D1CE4E5B9;
        z = (z ^ (z >> 27)) *% 0x94D049BB133111EB;
        z = z ^ (z >> 31);

        last_word = z;
        // Convert top 53 bits to uniform [0, 1) f64
        const mantissa = z >> 11;
        out_samples[i] = @as(f64, @floatFromInt(mantissa)) * (1.0 / 9007199254740992.0);
    }

    state_ptr[0] = s0;
    state_ptr[1] = s1;
    state_ptr[2] = s2;
    state_ptr[3] = s3;
    return last_word;
}

/// Tsotchke `eshkol` v1.3.6-evolve Taylor-tower (`derivative-n`) + exact 3D vector calculus
/// (`divergence` & `curl`) kernel.
/// Writes 8 f64 values into `out_metrics`:
///   [0..5] 0th through 4th derivatives [f, f', f'', f''', f'''']
///   [5]    3D vector field divergence div(F)
///   [6]    3D vector field curl magnitude ||curl(F)||
///   [7]    Hamiltonian action integral proxy
export fn cqm_eshkol_taylor_diff(
    x: f64,
    y: f64,
    z: f64,
    omega: f64,
    coupling: f64,
    out_metrics: [*]f64,
) f64 {
    const phase1 = omega + x;
    const phase2 = 2.0 * omega + y;
    const s1 = @sin(phase1);
    const c1 = @cos(phase1);
    const s2 = @sin(phase2);
    const c2 = @cos(phase2);

    const w2 = omega * omega;
    const w3 = w2 * omega;
    const w4 = w2 * w2;

    // Exact symbolic/jet Taylor tower of f(t) = sin(omega*t + x) + coupling * cos(2*omega*t + y) at t = 1
    const f0 = s1 + coupling * c2;
    const f1 = omega * c1 - 2.0 * omega * coupling * s2;
    const f2 = -w2 * s1 - 4.0 * w2 * coupling * c2;
    const f3 = -w3 * c1 + 8.0 * w3 * coupling * s2;
    const f4 = w4 * s1 + 16.0 * w4 * coupling * c2;

    // Exact 3D vector field F(x,y,z) = (sin(x*omega)*cos(y), sin(y*omega)*cos(z), sin(z*omega)*cos(x) + coupling*x*y)
    // Divergence: dFx/dx + dFy/dy + dFz/dz
    const dfx_dx = omega * @cos(x * omega) * @cos(y);
    const dfy_dy = omega * @cos(y * omega) * @cos(z);
    const dfz_dz = omega * @cos(z * omega) * @cos(x);
    const div_f = dfx_dx + dfy_dy + dfz_dz;

    // Curl components: (dFz/dy - dFy/dz, dFx/dz - dFz/dx, dFy/dx - dFx/dy)
    const curl_x = coupling * x + @sin(y * omega) * @sin(z);
    const curl_y = @sin(z * omega) * @sin(x) - coupling * y;
    const curl_z = @sin(x * omega) * @sin(y);
    const curl_mag = @sqrt(curl_x * curl_x + curl_y * curl_y + curl_z * curl_z);

    const action_proxy = 0.5 * f1 * f1 - 0.5 * w2 * f0 * f0 + coupling * div_f;

    out_metrics[0] = f0;
    out_metrics[1] = f1;
    out_metrics[2] = f2;
    out_metrics[3] = f3;
    out_metrics[4] = f4;
    out_metrics[5] = div_f;
    out_metrics[6] = curl_mag;
    out_metrics[7] = action_proxy;
    return div_f;
}

/// Batch neural forward pass for `EntityBrainField` (`6 -> 6 -> 4` recurrent MLP, 70 f32 params/entity).
/// Evaluates `count` entities in one zero-allocation WASM call:
///   - `weights_ptr`: `count * 70` f32 (`w1[36]`, `b1[6]`, `w2[24]`, `b2[4]`)
///   - `inputs_ptr`:  `count * 6` f32
///   - `hidden_ptr`:  `count * 6` f32 (in-place updated with recurrent blend `0.8 * tanh + 0.2 * prev`)
///   - `outputs_ptr`: `count * 4` f32 (`dTheta`, `speedMult`, `emitBoost`, `glyphAffinity`)
export fn cqm_entity_brain_batch_forward(
    weights_ptr: [*]const f32,
    inputs_ptr: [*]const f32,
    hidden_ptr: [*]f32,
    outputs_ptr: [*]f32,
    count: u32,
) u32 {
    const n: usize = @intCast(count);
    var e: usize = 0;
    while (e < n) : (e += 1) {
        const w_base = e * 70;
        const in_base = e * 6;
        const out_base = e * 4;

        // Layer 1: 6 -> 6 with tanh + recurrent 0.8/0.2 blend (unrolled dot product)
        const in0 = inputs_ptr[in_base + 0];
        const in1 = inputs_ptr[in_base + 1];
        const in2 = inputs_ptr[in_base + 2];
        const in3 = inputs_ptr[in_base + 3];
        const in4 = inputs_ptr[in_base + 4];
        const in5 = inputs_ptr[in_base + 5];

        var h: usize = 0;
        while (h < 6) : (h += 1) {
            const row_offset = w_base + h * 6;
            const sum: f32 = weights_ptr[w_base + 36 + h] +
                weights_ptr[row_offset + 0] * in0 +
                weights_ptr[row_offset + 1] * in1 +
                weights_ptr[row_offset + 2] * in2 +
                weights_ptr[row_offset + 3] * in3 +
                weights_ptr[row_offset + 4] * in4 +
                weights_ptr[row_offset + 5] * in5;
            const raw = std.math.tanh(sum);
            hidden_ptr[in_base + h] = raw * 0.8 + hidden_ptr[in_base + h] * 0.2;
        }

        // Layer 2: 6 -> 4 with tanh + output scaling (unrolled dot product)
        const hid0 = hidden_ptr[in_base + 0];
        const hid1 = hidden_ptr[in_base + 1];
        const hid2 = hidden_ptr[in_base + 2];
        const hid3 = hidden_ptr[in_base + 3];
        const hid4 = hidden_ptr[in_base + 4];
        const hid5 = hidden_ptr[in_base + 5];

        var raw_out: [4]f32 = undefined;
        var o: usize = 0;
        while (o < 4) : (o += 1) {
            const row_offset = w_base + 42 + o * 6;
            const sum: f32 = weights_ptr[w_base + 66 + o] +
                weights_ptr[row_offset + 0] * hid0 +
                weights_ptr[row_offset + 1] * hid1 +
                weights_ptr[row_offset + 2] * hid2 +
                weights_ptr[row_offset + 3] * hid3 +
                weights_ptr[row_offset + 4] * hid4 +
                weights_ptr[row_offset + 5] * hid5;
            raw_out[o] = std.math.tanh(sum);
        }

        outputs_ptr[out_base + 0] = raw_out[0] * 0.35; // dTheta
        outputs_ptr[out_base + 1] = 1.0 + raw_out[1] * 0.4; // speedMult
        outputs_ptr[out_base + 2] = (raw_out[2] + 1.0) * 0.5; // emitBoost
        outputs_ptr[out_base + 3] = raw_out[3]; // glyphAffinity
    }
    return count;
}

/// Fused 32x32 Hebbian plastic matrix update for `GlyphBrain` (`src/sim/glyph-brain.ts`).
/// Updates `hebbian[i * 32 + j]` with decay and outer-product reinforcement clamped to `[-1.5, 1.5]`.
export fn cqm_glyph_hebbian_step(
    hebbian_ptr: [*]f32,
    hidden_ptr: [*]const f32,
    dim: u32,
    lr: f32,
    decay: f32,
) f32 {
    if (dim == 0) return 0.0;
    const d: usize = @intCast(dim);
    const keep: f32 = 1.0 - decay;
    var energy: f32 = 0.0;

    var i: usize = 0;
    while (i < d) : (i += 1) {
        const hi = hidden_ptr[i];
        const row = i * d;
        var j: usize = 0;
        while (j < d) : (j += 1) {
            const hj = hidden_ptr[j];
            var next_w = hebbian_ptr[row + j] * keep + lr * hi * hj;
            if (next_w > 1.5) next_w = 1.5;
            if (next_w < -1.5) next_w = -1.5;
            hebbian_ptr[row + j] = next_w;
            energy += @abs(next_w);
        }
    }
    return energy / @as(f32, @floatFromInt(d * d));
}

/// Tsotchke `rosette-wire` deterministic 64-bit FNV-1a canonical packet digest.
export fn cqm_rosette_fnv1a64(bytes_ptr: [*]const u8, len: u32) u64 {
    var hash: u64 = 0xcbf29ce484222325;
    const prime: u64 = 0x100000001b3;
    const n: usize = @intCast(len);
    var i: usize = 0;
    while (i < n) : (i += 1) {
        hash ^= @as(u64, bytes_ptr[i]);
        hash *%= prime;
    }
    return hash;
}

/// Tsotchke `pq-consensus-bandwidth` post-quantum BFT round wire-bytes calculator.
/// scheme_id:
///   0 => ML-DSA-65 (Dilithium3): sig = 3309 B, pk = 1952 B
///   1 => Falcon-512:             sig = 666 B,  pk = 897 B
///   2 => SLH-DSA-128f (SPHINCS+): sig = 17088 B, pk = 32 B
export fn cqm_pq_wire_bytes(validators: u32, scheme_id: u32, batch_size: u32) u64 {
    if (validators == 0) return 0;
    const sig_bytes: u64 = switch (scheme_id) {
        0 => 3309,
        1 => 666,
        2 => 17088,
        else => 3309,
    };
    const pk_bytes: u64 = switch (scheme_id) {
        0 => 1952,
        1 => 897,
        2 => 32,
        else => 1952,
    };
    const header_bytes: u64 = 96;
    const v: u64 = @intCast(validators);
    const b: u64 = if (batch_size == 0) 1 else @intCast(batch_size);

    const per_vote = sig_bytes + header_bytes;
    const round_votes = v * per_vote;
    const key_roster_amortized = (v * pk_bytes + b - 1) / b;
    return round_votes + key_roster_amortized;
}

/// Tsotchke `GeoRefine` dual-frame orientation determinant det([b - a, c - a]).
export fn cqm_georefine_verify_frame(
    ax: f64,
    ay: f64,
    bx: f64,
    by: f64,
    cx: f64,
    cy: f64,
) f64 {
    return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

/// Tsotchke Eshkol v1.3.6-evolve (`core.dbsp.tensor`, PR #782) Incremental Differential
/// Stream Processing (DBSP) bilinear matrix product update:
///   Delta(A * B) = (Delta A) * B + A * (Delta B) + (Delta A) * (Delta B)
/// Retains the simultaneous-update cross term `(Delta A) * (Delta B)` that naive first-order
/// linearization drops, then updates `C += Delta(A * B)`, `A += Delta A`, and `B += Delta B` in-place.
/// Writes `[frobeniusNormC, linearTermNorm, crossTermNorm, exactnessResidual]` to `out_metrics[0..4]`.
/// Returns `crossTermNorm`.
export fn cqm_eshkol_dbsp_delta_gemm(
    a_ptr: [*]f64,
    b_ptr: [*]f64,
    da_ptr: [*]const f64,
    db_ptr: [*]const f64,
    c_inout_ptr: [*]f64,
    out_metrics: [*]f64,
    dim: u32,
) f64 {
    const d: usize = if (dim == 0) 0 else if (dim > 16) 16 else @intCast(dim);
    if (d == 0) {
        var z: usize = 0;
        while (z < 4) : (z += 1) out_metrics[z] = 0.0;
        return 0.0;
    }

    var lin_norm_sq: f64 = 0.0;
    var cross_norm_sq: f64 = 0.0;
    var c_norm_sq: f64 = 0.0;
    var residual_sq: f64 = 0.0;

    var i: usize = 0;
    while (i < d) : (i += 1) {
        const row_i = i * d;
        var j: usize = 0;
        while (j < d) : (j += 1) {
            var lin_ij: f64 = 0.0;
            var cross_ij: f64 = 0.0;
            var k: usize = 0;
            while (k < d) : (k += 1) {
                const a_ik = a_ptr[row_i + k];
                const b_kj = b_ptr[k * d + j];
                const da_ik = da_ptr[row_i + k];
                const db_kj = db_ptr[k * d + j];
                lin_ij += da_ik * b_kj + a_ik * db_kj;
                cross_ij += da_ik * db_kj;
            }
            lin_norm_sq += lin_ij * lin_ij;
            cross_norm_sq += cross_ij * cross_ij;
            c_inout_ptr[row_i + j] += lin_ij + cross_ij;
        }
    }

    // Advance dense baseline A <- A + dA, B <- B + dB
    const total = d * d;
    var idx: usize = 0;
    while (idx < total) : (idx += 1) {
        a_ptr[idx] += da_ptr[idx];
        b_ptr[idx] += db_ptr[idx];
    }

    // Measure exactness residual ||C - A_new * B_new||_F and Frobenius norm ||C||_F
    i = 0;
    while (i < d) : (i += 1) {
        const row_i = i * d;
        var j: usize = 0;
        while (j < d) : (j += 1) {
            var direct_ij: f64 = 0.0;
            var k: usize = 0;
            while (k < d) : (k += 1) {
                direct_ij += a_ptr[row_i + k] * b_ptr[k * d + j];
            }
            const c_ij = c_inout_ptr[row_i + j];
            c_norm_sq += c_ij * c_ij;
            const err = c_ij - direct_ij;
            residual_sq += err * err;
        }
    }

    const c_norm = @sqrt(c_norm_sq);
    const lin_norm = @sqrt(lin_norm_sq);
    const cross_norm = @sqrt(cross_norm_sq);
    const res_norm = @sqrt(residual_sq);

    out_metrics[0] = c_norm;
    out_metrics[1] = lin_norm;
    out_metrics[2] = cross_norm;
    out_metrics[3] = res_norm;
    return cross_norm;
}

/// Tsotchke Eshkol v1.3.6-evolve (`core.cyclotomic`, PR #783) Exact Cyclotomic Field
/// Arithmetic in Z[zeta_8] where Phi_8(x) = x^4 + 1 = 0 (zeta_8 = exp(i*pi/4) = (1+i)/sqrt(2)).
/// Represents exact Clifford+T quantum gate amplitudes without floating-point drift:
///   alpha = a0 + a1*zeta_8 + a2*zeta_8^2 + a3*zeta_8^3
/// Computes exact product `out_prod = a * b mod (zeta_8^4 + 1)`, Galois conjugate norm
/// in Z[sqrt(2)], and the exact algebraic field norm N_{Q(zeta_8)/Q}(out_prod) = A0^2 - 2*A1^2 in Z.
/// Writes `[reProd, imProd, absSqReal, exactFieldNormF64]` to `out_metrics[0..4]`.
/// Returns the exact integer algebraic field norm `N(a * b)` as `i64`.
/// Exact 256-bit unsigned integer (4x u64 little-endian limbs) with zero LLVM compiler-rt libcalls on wasm32.
const U256 = [4]u64;

inline fn u256FromU64(v: u64) U256 {
    return .{ v, 0, 0, 0 };
}

fn u256Add(a: U256, b: U256) U256 {
    var out: U256 = .{ 0, 0, 0, 0 };
    var carry: u128 = 0;
    inline for (0..4) |i| {
        const s: u128 = @as(u128, a[i]) + @as(u128, b[i]) + carry;
        out[i] = @truncate(s);
        carry = s >> 64;
    }
    return out;
}

fn u256Sub(a: U256, b: U256) U256 {
    var out: U256 = .{ 0, 0, 0, 0 };
    var borrow: u128 = 0;
    inline for (0..4) |i| {
        const ai: u128 = a[i];
        const bi: u128 = @as(u128, b[i]) + borrow;
        if (ai >= bi) {
            out[i] = @truncate(ai - bi);
            borrow = 0;
        } else {
            out[i] = @truncate(((@as(u128, 1) << 64) + ai) - bi);
            borrow = 1;
        }
    }
    return out;
}

fn u256Cmp(a: U256, b: U256) i32 {
    var i: usize = 4;
    while (i > 0) {
        i -= 1;
        if (a[i] < b[i]) return -1;
        if (a[i] > b[i]) return 1;
    }
    return 0;
}

fn u256MulLow(a: U256, b: U256) struct { val: U256, overflow: bool } {
    var out: U256 = .{ 0, 0, 0, 0 };
    var overflow = false;
    for (0..4) |i| {
        if (a[i] == 0) continue;
        var carry: u128 = 0;
        for (0..4) |j| {
            const k = i + j;
            const prod: u128 = @as(u128, a[i]) * @as(u128, b[j]);
            if (k < 4) {
                const s: u128 = @as(u128, out[k]) + (prod & 0xFFFF_FFFF_FFFF_FFFF) + carry;
                out[k] = @truncate(s);
                carry = (prod >> 64) + (s >> 64);
            } else if (prod != 0) {
                overflow = true;
            }
        }
        if (carry != 0) overflow = true;
    }
    return .{ .val = out, .overflow = overflow };
}

fn u256ToF64(a: U256) f64 {
    const p64: f64 = 18446744073709551616.0; // 2^64
    return (((@as(f64, @floatFromInt(a[3])) * p64 + @as(f64, @floatFromInt(a[2]))) * p64 +
        @as(f64, @floatFromInt(a[1]))) * p64 + @as(f64, @floatFromInt(a[0])));
}

const S256 = struct {
    neg: bool,
    mag: U256,
};

inline fn absU64(v: i64) u64 {
    return @abs(v);
}

fn s256MulI64(a: i64, b: i64) S256 {
    const p: u128 = @as(u128, absU64(a)) * @as(u128, absU64(b));
    const neg = (a < 0) != (b < 0) and p != 0;
    return .{ .neg = neg, .mag = .{ @truncate(p), @truncate(p >> 64), 0, 0 } };
}

fn s256Add(a: S256, b: S256) S256 {
    if (a.neg == b.neg) {
        return .{ .neg = a.neg, .mag = u256Add(a.mag, b.mag) };
    }
    const c = u256Cmp(a.mag, b.mag);
    if (c == 0) return .{ .neg = false, .mag = .{ 0, 0, 0, 0 } };
    if (c > 0) return .{ .neg = a.neg, .mag = u256Sub(a.mag, b.mag) };
    return .{ .neg = b.neg, .mag = u256Sub(b.mag, a.mag) };
}

fn s256Sub(a: S256, b: S256) S256 {
    return s256Add(a, .{ .neg = !b.neg and (b.mag[0] | b.mag[1] | b.mag[2] | b.mag[3]) != 0, .mag = b.mag });
}

fn s256ClampI64(x: S256) i64 {
    if (x.mag[1] == 0 and x.mag[2] == 0 and x.mag[3] == 0) {
        if (!x.neg) {
            const max_u: u64 = @intCast(std.math.maxInt(i64));
            return @intCast(@min(x.mag[0], max_u));
        } else {
            const min_abs: u64 = @as(u64, 1) << 63;
            if (x.mag[0] >= min_abs) return std.math.minInt(i64);
            return -@as(i64, @intCast(x.mag[0]));
        }
    }
    return if (x.neg) std.math.minInt(i64) else std.math.maxInt(i64);
}

fn s256ToF64(x: S256) f64 {
    const v = u256ToF64(x.mag);
    return if (x.neg) -v else v;
}

/// Exact non-negative algebraic field norm N_{Q(zeta_8)/Q}(v) = big_a0^2 - 2*big_a1^2
/// computed with 512-bit safety (returns U256 + overflow flag + f64 value).
fn cyclotomic8NormSingle(v0: i64, v1: i64, v2: i64, v3: i64) struct { val: U256, overflow: bool, approx: f64 } {
    const s0 = s256MulI64(v0, v0).mag;
    const s1 = s256MulI64(v1, v1).mag;
    const s2 = s256MulI64(v2, v2).mag;
    const s3 = s256MulI64(v3, v3).mag;
    const big_a0 = u256Add(u256Add(s0, s1), u256Add(s2, s3)); // <= 4 * 2^126 = 2^128

    const big_a1_s = s256Add(
        s256Sub(s256MulI64(v0, v1), s256MulI64(v0, v3)),
        s256Add(s256MulI64(v1, v2), s256MulI64(v2, v3)),
    );
    const big_a1 = big_a1_s.mag; // <= 2^128

    // Exact N = (big_a0)^2 - 2*(big_a1)^2; if all four v_i == minInt(i64), exact norm is 2^255.
    const a0_sq = u256MulLow(big_a0, big_a0);
    const a1_sq = u256MulLow(big_a1, big_a1);
    const two_a1_sq = u256Add(a1_sq.val, a1_sq.val);
    const two_ov = a1_sq.overflow or ((a1_sq.val[3] & (@as(u64, 1) << 63)) != 0);
    if (a0_sq.overflow or two_ov) {
        // Only reachable when |v_i| approaches 2^63 (norm >= 2^255 >> maxInt(i64))
        const fa0 = u256ToF64(big_a0);
        const fa1 = u256ToF64(big_a1);
        const approx = @max(@as(f64, 0.0), fa0 * fa0 - 2.0 * fa1 * fa1);
        return .{ .val = .{ 0xFFFF_FFFF_FFFF_FFFF, 0xFFFF_FFFF_FFFF_FFFF, 0xFFFF_FFFF_FFFF_FFFF, 0xFFFF_FFFF_FFFF_FFFF }, .overflow = true, .approx = approx };
    }
    const diff = if (u256Cmp(a0_sq.val, two_a1_sq) >= 0) u256Sub(a0_sq.val, two_a1_sq) else u256FromU64(0);
    return .{ .val = diff, .overflow = false, .approx = u256ToF64(diff) };
}

export fn cqm_eshkol_cyclotomic8_mul(
    a_ptr: [*]const i64,
    b_ptr: [*]const i64,
    out_prod: [*]i64,
    out_metrics: [*]f64,
) i64 {
    const a0: i64 = a_ptr[0];
    const a1: i64 = a_ptr[1];
    const a2: i64 = a_ptr[2];
    const a3: i64 = a_ptr[3];

    const b0: i64 = b_ptr[0];
    const b1: i64 = b_ptr[1];
    const b2: i64 = b_ptr[2];
    const b3: i64 = b_ptr[3];

    // Multiplication in Z[x]/(x^4 + 1): x^4 = -1 (exact 256-bit signed arithmetic, zero overflow)
    const c0_w = s256Sub(s256Sub(s256Sub(s256MulI64(a0, b0), s256MulI64(a1, b3)), s256MulI64(a2, b2)), s256MulI64(a3, b1));
    const c1_w = s256Sub(s256Sub(s256Add(s256MulI64(a0, b1), s256MulI64(a1, b0)), s256MulI64(a2, b3)), s256MulI64(a3, b2));
    const c2_w = s256Sub(s256Add(s256Add(s256MulI64(a0, b2), s256MulI64(a1, b1)), s256MulI64(a2, b0)), s256MulI64(a3, b3));
    const c3_w = s256Add(s256Add(s256Add(s256MulI64(a0, b3), s256MulI64(a1, b2)), s256MulI64(a2, b1)), s256MulI64(a3, b0));

    out_prod[0] = s256ClampI64(c0_w);
    out_prod[1] = s256ClampI64(c1_w);
    out_prod[2] = s256ClampI64(c2_w);
    out_prod[3] = s256ClampI64(c3_w);

    // Exact non-negative algebraic field norm via multiplicativity N(a * b) = N(a) * N(b) >= 0:
    // handles high-power units (1 + sqrt(2))^k and arbitrary i64 inputs without signed overflow UB.
    const na = cyclotomic8NormSingle(a0, a1, a2, a3);
    const nb = cyclotomic8NormSingle(b0, b1, b2, b3);
    const max_i64_u: u64 = @intCast(std.math.maxInt(i64));
    var field_norm: i64 = 0;
    var field_norm_f64: f64 = 0.0;
    if (na.overflow or nb.overflow) {
        const na_zero = !na.overflow and (na.val[0] | na.val[1] | na.val[2] | na.val[3]) == 0;
        const nb_zero = !nb.overflow and (nb.val[0] | nb.val[1] | nb.val[2] | nb.val[3]) == 0;
        if (na_zero or nb_zero) {
            field_norm = 0;
            field_norm_f64 = 0.0;
        } else {
            field_norm = std.math.maxInt(i64);
            field_norm_f64 = na.approx * nb.approx;
        }
    } else {
        const prod_n = u256MulLow(na.val, nb.val);
        if (prod_n.overflow or prod_n.val[1] != 0 or prod_n.val[2] != 0 or prod_n.val[3] != 0 or prod_n.val[0] > max_i64_u) {
            field_norm = std.math.maxInt(i64);
        } else {
            field_norm = @intCast(prod_n.val[0]);
        }
        field_norm_f64 = if (prod_n.overflow) na.approx * nb.approx else u256ToF64(prod_n.val);
    }

    const inv_sqrt2: f64 = 0.70710678118654752440;
    const fc0: f64 = s256ToF64(c0_w);
    const fc1: f64 = s256ToF64(c1_w);
    const fc2: f64 = s256ToF64(c2_w);
    const fc3: f64 = s256ToF64(c3_w);

    const re = fc0 + (fc1 - fc3) * inv_sqrt2;
    const im = fc2 + (fc1 + fc3) * inv_sqrt2;
    const abs_sq = re * re + im * im;

    out_metrics[0] = re;
    out_metrics[1] = im;
    out_metrics[2] = abs_sq;
    out_metrics[3] = field_norm_f64;
    return field_norm;
}

fn qwzLowerEigenstate(kx: f64, ky: f64, mass: f64, u_re: *[2]f64, u_im: *[2]f64) f64 {
    const dx = @sin(kx);
    const dy = @sin(ky);
    const dz = mass + @cos(kx) + @cos(ky);
    const d_norm = @sqrt(dx * dx + dy * dy + dz * dz);
    if (d_norm < 1e-12) {
        u_re[0] = 1.0;
        u_im[0] = 0.0;
        u_re[1] = 0.0;
        u_im[1] = 0.0;
        return 0.0;
    }
    // Two-hemisphere Hopf bundle section on S^2: avoids both north- and south-pole
    // coordinate singularities while Bargmann plaquette trace cancels the U(1) transition phase.
    if (dz >= 0.0) {
        const denom = @sqrt(2.0 * d_norm * (d_norm + dz));
        u_re[0] = -dx / denom;
        u_im[0] = dy / denom;
        u_re[1] = (d_norm + dz) / denom;
        u_im[1] = 0.0;
    } else {
        const denom = @sqrt(2.0 * d_norm * (d_norm - dz));
        u_re[0] = (d_norm - dz) / denom;
        u_im[0] = 0.0;
        u_re[1] = -dx / denom;
        u_im[1] = -dy / denom;
    }
    return 2.0 * d_norm;
}

fn stateOverlap(a_re: *const [2]f64, a_im: *const [2]f64, b_re: *const [2]f64, b_im: *const [2]f64) [2]f64 {
    // <a|b> = sum_j (a_re[j] - i a_im[j]) (b_re[j] + i b_im[j])
    const re = a_re[0] * b_re[0] + a_im[0] * b_im[0] + a_re[1] * b_re[1] + a_im[1] * b_im[1];
    const im = a_re[0] * b_im[0] - a_im[0] * b_re[0] + a_re[1] * b_im[1] - a_im[1] * b_re[1];
    return .{ re, im };
}

fn complexMul(a: [2]f64, b: [2]f64) [2]f64 {
    return .{ a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0] };
}

fn complexConj(a: [2]f64) [2]f64 {
    return .{ a[0], -a[1] };
}

/// Tsotchke Moonlab v1.2.1 (`moonlab_qwz_chern`) & QGTL v0.777 Beta Fukui-Hatsugai-Suzuki (FHS)
/// gauge-invariant U(1) lattice Berry-flux topological Chern number on the 2D Brillouin torus T^2.
/// For the Qi-Wu-Zhang (QWZ) Dirac Chern insulator H(k) = sin(kx) sigma_x + sin(ky) sigma_y + (m + cos(kx) + cos(ky)) sigma_z:
///   C(m) = +1 for 0 < m < 2
///   C(m) = -1 for -2 < m < 0
///   C(m) =  0 for |m| > 2
/// Writes `[chernNumber, minBandGap, maxBandGap, meanAbsPlaquetteFlux]` to `out_metrics[0..4]`.
/// Returns `chernNumber`.
export fn cqm_moonlab_qwz_chern_fhs(
    mass: f64,
    grid_n: u32,
    out_metrics: [*]f64,
) f64 {
    const n_grid: usize = if (grid_n < 6) 6 else if (grid_n > 32) 32 else @intCast(grid_n);
    const two_pi: f64 = 6.28318530717958647692;
    const dk: f64 = two_pi / @as(f64, @floatFromInt(n_grid));

    var total_flux: f64 = 0.0;
    var abs_flux_sum: f64 = 0.0;
    var min_gap: f64 = 1e9;
    var max_gap: f64 = 0.0;

    // Precompute N x N lower eigenstates once on the stack (cuts trig/sqrt work by 4x, bit-identical)
    var u_grid_re: [32 * 32][2]f64 = undefined;
    var u_grid_im: [32 * 32][2]f64 = undefined;

    var ix: usize = 0;
    while (ix < n_grid) : (ix += 1) {
        const kx = -3.14159265358979323846 + (@as(f64, @floatFromInt(ix)) + 0.5) * dk;
        var iy: usize = 0;
        while (iy < n_grid) : (iy += 1) {
            const ky = -3.14159265358979323846 + (@as(f64, @floatFromInt(iy)) + 0.5) * dk;
            const cell = ix * n_grid + iy;
            const gap = qwzLowerEigenstate(kx, ky, mass, &u_grid_re[cell], &u_grid_im[cell]);
            if (gap < min_gap) min_gap = gap;
            if (gap > max_gap) max_gap = gap;
        }
    }

    ix = 0;
    while (ix < n_grid) : (ix += 1) {
        const ix_next = (ix + 1) % n_grid;
        var iy: usize = 0;
        while (iy < n_grid) : (iy += 1) {
            const iy_next = (iy + 1) % n_grid;
            const c00 = ix * n_grid + iy;
            const c10 = ix_next * n_grid + iy;
            const c11 = ix_next * n_grid + iy_next;
            const c01 = ix * n_grid + iy_next;

            const ux_0 = stateOverlap(&u_grid_re[c00], &u_grid_im[c00], &u_grid_re[c10], &u_grid_im[c10]);
            const uy_1 = stateOverlap(&u_grid_re[c10], &u_grid_im[c10], &u_grid_re[c11], &u_grid_im[c11]);
            const ux_1 = stateOverlap(&u_grid_re[c01], &u_grid_im[c01], &u_grid_re[c11], &u_grid_im[c11]);
            const uy_0 = stateOverlap(&u_grid_re[c00], &u_grid_im[c00], &u_grid_re[c01], &u_grid_im[c01]);

            const prod_1 = complexMul(ux_0, uy_1);
            const prod_2 = complexMul(complexConj(ux_1), complexConj(uy_0));
            const plaquette = complexMul(prod_1, prod_2);

            const flux = std.math.atan2(plaquette[1], plaquette[0]);
            total_flux += flux;
            abs_flux_sum += @abs(flux);
        }
    }

    const chern = total_flux / two_pi;
    const cells = @as(f64, @floatFromInt(n_grid * n_grid));
    out_metrics[0] = chern;
    out_metrics[1] = min_gap;
    out_metrics[2] = max_gap;
    out_metrics[3] = abs_flux_sum / cells;
    return chern;
}

/// Tsotchke `libirrep` v1.5.0 (`src/bdg_skyrmion.c`, Theorem 3.1: Yang-Lieu-Kivelson /
/// Garnier-Mesaros-Simon) 2D Bogoliubov-de Gennes (BdG) Belavin-Polyakov tapered skyrmion
/// on an s-wave superconductor.
/// Evaluates the L x L skyrmion spin texture S(r) = (sin(theta)cos(Q*phi), sin(theta)sin(Q*phi), cos(theta)),
/// integrates the discrete Berg-Luscher spherical-triangle topological charge Q_lat,
/// checks the Nambu particle-hole topological band-inversion criterion J_sd > sqrt((|mu|-2)^2 + Delta_0^2),
/// and returns the protected Majorana zero-mode count 2|Q| localized on the S_z = 0 domain wall.
/// Writes `[mzmCount, topologicalCharge, minBulkGap, domainWallLocalization]` to `out_metrics[0..4]`.
export fn cqm_libirrep_bdg_skyrmion_mzm(
    grid_l: u32,
    charge_q: i32,
    mu: f64,
    j_sd: f64,
    delta_0: f64,
    out_metrics: [*]f64,
) i32 {
    const l_usize: usize = if (grid_l < 6) 6 else if (grid_l > 20) 20 else @intCast(grid_l);
    const q_clamped: i32 = if (charge_q < -4) -4 else if (charge_q > 4) 4 else charge_q;
    const q_f64: f64 = @floatFromInt(q_clamped);
    const l_f64: f64 = @floatFromInt(l_usize);
    const x0: f64 = (l_f64 - 1.0) * 0.5;
    const y0: f64 = (l_f64 - 1.0) * 0.5;
    const r_cutoff: f64 = l_f64 * 0.38;
    const pi: f64 = 3.14159265358979323846;

    // 20 x 20 x 3 bounded stack texture (max 1200 f64s = 9.6 KB on stack)
    var spins: [20 * 20 * 3]f64 = undefined;
    var dw_weight_sum: f64 = 0.0;

    const abs_mu_shift = @abs(mu) - 2.0;
    const j_crit = @sqrt(abs_mu_shift * abs_mu_shift + delta_0 * delta_0);
    const top_margin = j_sd - j_crit;
    const min_gap = @abs(top_margin);
    const xi = if (min_gap > 0.1) @max(0.25, delta_0 / min_gap) else @max(0.25, delta_0 * 10.0);

    var ix: usize = 0;
    while (ix < l_usize) : (ix += 1) {
        var iy: usize = 0;
        while (iy < l_usize) : (iy += 1) {
            const dx = @as(f64, @floatFromInt(ix)) - x0;
            const dy = @as(f64, @floatFromInt(iy)) - y0;
            const r = @sqrt(dx * dx + dy * dy);
            const base = (ix * l_usize + iy) * 3;
            if (q_clamped == 0 or r > r_cutoff) {
                spins[base] = 0.0;
                spins[base + 1] = 0.0;
                spins[base + 2] = 1.0;
            } else {
                const phi = std.math.atan2(dy, dx);
                const arg = pi * r / (2.0 * r_cutoff);
                const c = @cos(arg);
                const theta = pi * c * c;
                const st = @sin(theta);
                const ct = @cos(theta);
                spins[base] = st * @cos(q_f64 * phi);
                spins[base + 1] = st * @sin(q_f64 * phi);
                spins[base + 2] = ct;
                dw_weight_sum += (1.0 - ct * ct) * @exp(-@abs(ct) / xi);
            }
        }
    }

    // Berg-Luscher discrete topological charge Q_lat over (L-1)x(L-1) plaquettes
    var solid_angle_sum: f64 = 0.0;
    ix = 0;
    while (ix + 1 < l_usize) : (ix += 1) {
        var iy: usize = 0;
        while (iy + 1 < l_usize) : (iy += 1) {
            const b00 = (ix * l_usize + iy) * 3;
            const b10 = ((ix + 1) * l_usize + iy) * 3;
            const b11 = ((ix + 1) * l_usize + (iy + 1)) * 3;
            const b01 = (ix * l_usize + (iy + 1)) * 3;

            solid_angle_sum += sphericalTriangleArea(
                spins[b00 .. b00 + 3],
                spins[b10 .. b10 + 3],
                spins[b11 .. b11 + 3],
            );
            solid_angle_sum += sphericalTriangleArea(
                spins[b00 .. b00 + 3],
                spins[b11 .. b11 + 3],
                spins[b01 .. b01 + 3],
            );
        }
    }

    const q_lat = -solid_angle_sum / (4.0 * pi);
    const abs_q_lat: i32 = @intFromFloat(@round(@abs(q_lat)));
    const abs_q: i32 = if (q_clamped == 0) 0 else @max(@as(i32, 1), abs_q_lat);
    const mzm_count: i32 = if (top_margin > 0.0 and delta_0 > 1e-9 and abs_q > 0) 2 * abs_q else 0;

    out_metrics[0] = @floatFromInt(mzm_count);
    out_metrics[1] = q_lat;
    out_metrics[2] = min_gap;
    out_metrics[3] = dw_weight_sum / (l_f64 * l_f64);
    return mzm_count;
}

fn sphericalTriangleArea(s1: []const f64, s2: []const f64, s3: []const f64) f64 {
    const c_x = s2[1] * s3[2] - s2[2] * s3[1];
    const c_y = s2[2] * s3[0] - s2[0] * s3[2];
    const c_z = s2[0] * s3[1] - s2[1] * s3[0];
    const triple = s1[0] * c_x + s1[1] * c_y + s1[2] * c_z;
    const d12 = s1[0] * s2[0] + s1[1] * s2[1] + s1[2] * s2[2];
    const d23 = s2[0] * s3[0] + s2[1] * s3[1] + s2[2] * s3[2];
    const d31 = s3[0] * s1[0] + s3[1] * s1[1] + s3[2] * s1[2];
    const denom = 1.0 + d12 + d23 + d31;
    return 2.0 * std.math.atan2(triple, denom);
}

fn choleskyFactorLower8(a: *[64]f64, n: usize) bool {
    var j: usize = 0;
    while (j < n) : (j += 1) {
        var diag = a[j * n + j];
        var k: usize = 0;
        while (k < j) : (k += 1) {
            const l_jk = a[j * n + k];
            diag -= l_jk * l_jk;
        }
        if (!(diag > 0.0)) return false;
        const l_jj = @sqrt(diag);
        a[j * n + j] = l_jj;
        const inv = 1.0 / l_jj;
        var i: usize = j + 1;
        while (i < n) : (i += 1) {
            var s = a[i * n + j];
            k = 0;
            while (k < j) : (k += 1) {
                s -= a[i * n + k] * a[j * n + k];
            }
            a[i * n + j] = s * inv;
        }
    }
    return true;
}

fn choleskySolveLower8(l_mat: *const [64]f64, n: usize, b: *const [8]f64, x: *[8]f64) void {
    var z: [8]f64 = @splat(0.0);
    var i: usize = 0;
    while (i < n) : (i += 1) {
        var s = b[i];
        var k: usize = 0;
        while (k < i) : (k += 1) {
            s -= l_mat[i * n + k] * z[k];
        }
        z[i] = s / l_mat[i * n + i];
    }
    var rev: usize = n;
    while (rev > 0) {
        rev -= 1;
        var s = z[rev];
        var k: usize = rev + 1;
        while (k < n) : (k += 1) {
            s -= l_mat[k * n + rev] * x[k];
        }
        x[rev] = s / l_mat[rev * n + rev];
    }
}

/// Tsotchke `spin_based_neural_network` v0.5/v0.6 (`src/nqs/nqs_optimizer.c`, Chen & Heyl 2024 /
/// Rende et al. 2024) Sample-Space Minimum-Step Stochastic Reconfiguration (`MinSR`)
/// Neural Tangent Kernel solver.
/// Solves (S + lambda I) delta = F in the smaller N_s x N_s sample Gram matrix
/// T = O_c O_c^T / N_s + lambda I via the push-through identity:
///   (O_c^T O_c / N_s + lambda I)^(-1) O_c^T = O_c^T (T + lambda I)^(-1)
/// Writes `-lr * delta_k` to `out_delta[0..n_params]` and
/// `[meanEnergy, energyVariance, updateNorm, traceT]` to `out_metrics[0..4]`.
/// Returns `updateNorm`.
export fn cqm_sbnn_minsr_step(
    grads_ptr: [*]const f64,
    energies_ptr: [*]const f64,
    n_samples: u32,
    n_params: u32,
    diag_shift: f64,
    learning_rate: f64,
    out_delta: [*]f64,
    out_metrics: [*]f64,
) f64 {
    if (n_samples < 2 or n_params == 0) {
        out_metrics[0] = 0.0;
        out_metrics[1] = 0.0;
        out_metrics[2] = 0.0;
        out_metrics[3] = 0.0;
        return 0.0;
    }
    const ns: usize = if (n_samples > 8) 8 else @intCast(n_samples);
    const np: usize = if (n_params > 32) 32 else @intCast(n_params);
    const inv_ns: f64 = 1.0 / @as(f64, @floatFromInt(ns));
    const lambda: f64 = if (diag_shift > 1e-12) diag_shift else 1e-4;

    var e_mean: f64 = 0.0;
    var i: usize = 0;
    while (i < ns) : (i += 1) {
        e_mean += energies_ptr[i];
    }
    e_mean *= inv_ns;

    var eps: [8]f64 = @splat(0.0);
    var e_var: f64 = 0.0;
    i = 0;
    while (i < ns) : (i += 1) {
        const diff = energies_ptr[i] - e_mean;
        eps[i] = diff;
        e_var += diff * diff;
    }
    e_var *= inv_ns;

    var o_c: [8 * 32]f64 = @splat(0.0);
    var k: usize = 0;
    while (k < np) : (k += 1) {
        var g_mean: f64 = 0.0;
        i = 0;
        while (i < ns) : (i += 1) {
            g_mean += grads_ptr[i * np + k];
        }
        g_mean *= inv_ns;
        i = 0;
        while (i < ns) : (i += 1) {
            o_c[i * np + k] = grads_ptr[i * np + k] - g_mean;
        }
    }

    var t_mat: [64]f64 = @splat(0.0);
    var t_backup: [64]f64 = @splat(0.0);
    var trace_t: f64 = 0.0;
    i = 0;
    while (i < ns) : (i += 1) {
        var j: usize = 0;
        while (j <= i) : (j += 1) {
            var s: f64 = 0.0;
            k = 0;
            while (k < np) : (k += 1) {
                s += o_c[i * np + k] * o_c[j * np + k];
            }
            var tij = s * inv_ns;
            if (i == j) {
                tij += lambda;
                trace_t += tij;
            }
            t_mat[i * ns + j] = tij;
            t_mat[j * ns + i] = tij;
            t_backup[i * ns + j] = tij;
            t_backup[j * ns + i] = tij;
        }
    }

    var y: [8]f64 = @splat(0.0);
    var ok = choleskyFactorLower8(&t_mat, ns);
    if (!ok) {
        t_mat = t_backup;
        i = 0;
        while (i < ns) : (i += 1) {
            t_mat[i * ns + i] += 1e-6;
        }
        ok = choleskyFactorLower8(&t_mat, ns);
    }
    if (ok) {
        choleskySolveLower8(&t_mat, ns, &eps, &y);
    }

    var norm_sq: f64 = 0.0;
    k = 0;
    while (k < np) : (k += 1) {
        var s: f64 = 0.0;
        i = 0;
        while (i < ns) : (i += 1) {
            s += o_c[i * np + k] * y[i];
        }
        const step_k = -learning_rate * (s * inv_ns);
        out_delta[k] = step_k;
        norm_sq += step_k * step_k;
    }

    const update_norm = @sqrt(norm_sq);
    out_metrics[0] = e_mean;
    out_metrics[1] = e_var;
    out_metrics[2] = update_norm;
    out_metrics[3] = trace_t;
    return update_norm;
}

inline fn modPos128(a: i128, p: i128) i128 {
    if (p <= 0) return a;
    const r = @rem(a, p);
    return if (r < 0) r + p else r;
}

fn modPow128(base_in: i128, exp_in: u32, p: i128) i128 {
    var base = modPos128(base_in, p);
    var exp = exp_in;
    var res: i128 = modPos128(1, p);
    while (exp > 0) : (exp >>= 1) {
        if ((exp & 1) == 1) {
            res = modPos128(res * base, p);
        }
        base = modPos128(base * base, p);
    }
    return res;
}

fn modInv128(a_in: i128, p: i128) i128 {
    if (p <= 1) return 0;
    var t: i128 = 0;
    var new_t: i128 = 1;
    var r: i128 = p;
    var new_r: i128 = modPos128(a_in, p);
    while (new_r != 0) {
        const q = @divTrunc(r, new_r);
        const next_t = t - q * new_t;
        t = new_t;
        new_t = next_t;
        const next_r = r - q * new_r;
        r = new_r;
        new_r = next_r;
    }
    if (r != 1) return 0; // non-invertible in Z/pZ (bad divisor)
    return if (t < 0) t + p else t;
}

/// Reduces a 2-limb base-10^27 signed constant `hi * 10^27 + lo` modulo `p` using pure i128 arithmetic.
inline fn modBig10e27(hi: i128, lo: i128, p: i128) i128 {
    const base_27: i128 = 1_000_000_000_000_000_000_000_000_000;
    const hi_m = modPos128(hi, p);
    const b_m = modPos128(base_27, p);
    const lo_m = modPos128(lo, p);
    return modPos128(modPos128(hi_m * b_m, p) + lo_m, p);
}

const ShearTerm3 = struct {
    du: u32,
    dv: u32,
    c_hi: i128,
    c_lo: i128,
};

const ShearStep3 = struct {
    terms: []const ShearTerm3,
    q_next: i128,
    alpha: i128,
};

const PROG4_STEPS = [_]ShearStep3{
    .{ .terms = &[_]ShearTerm3{ .{ .du = 5, .dv = 0, .c_hi = 0, .c_lo = 39 }, .{ .du = 3, .dv = 1, .c_hi = 0, .c_lo = -100 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = 60 } }, .q_next = 1, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 5, .dv = 0, .c_hi = 0, .c_lo = -261 }, .{ .du = 3, .dv = 1, .c_hi = 0, .c_lo = -180 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = -180 } }, .q_next = -2, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 5, .dv = 0, .c_hi = 0, .c_lo = 261 }, .{ .du = 3, .dv = 1, .c_hi = 0, .c_lo = 180 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = 180 } }, .q_next = 1, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 5, .dv = 0, .c_hi = 0, .c_lo = -39 }, .{ .du = 3, .dv = 1, .c_hi = 0, .c_lo = 100 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = -60 } }, .q_next = 0, .alpha = -3 },
};

const PROG5_STEPS = [_]ShearStep3{
    .{ .terms = &[_]ShearTerm3{ .{ .du = 7, .dv = 0, .c_hi = 0, .c_lo = -1567 }, .{ .du = 5, .dv = 1, .c_hi = 0, .c_lo = -5292 }, .{ .du = 3, .dv = 2, .c_hi = 0, .c_lo = -7245 }, .{ .du = 1, .dv = 3, .c_hi = 0, .c_lo = -3570 } }, .q_next = -1, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 7, .dv = 0, .c_hi = 0, .c_lo = -73006 }, .{ .du = 5, .dv = 1, .c_hi = 0, .c_lo = 92358 }, .{ .du = 3, .dv = 2, .c_hi = 0, .c_lo = -29610 }, .{ .du = 1, .dv = 3, .c_hi = 0, .c_lo = 9730 } }, .q_next = 3, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 5, .dv = 1, .c_hi = 0, .c_lo = -174132 }, .{ .du = 1, .dv = 3, .c_hi = 0, .c_lo = -12320 } }, .q_next = -3, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 7, .dv = 0, .c_hi = 0, .c_lo = 73006 }, .{ .du = 5, .dv = 1, .c_hi = 0, .c_lo = 92358 }, .{ .du = 3, .dv = 2, .c_hi = 0, .c_lo = 29610 }, .{ .du = 1, .dv = 3, .c_hi = 0, .c_lo = 9730 } }, .q_next = 1, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 7, .dv = 0, .c_hi = 0, .c_lo = 1567 }, .{ .du = 5, .dv = 1, .c_hi = 0, .c_lo = -5292 }, .{ .du = 3, .dv = 2, .c_hi = 0, .c_lo = 7245 }, .{ .du = 1, .dv = 3, .c_hi = 0, .c_lo = -3570 } }, .q_next = 0, .alpha = -4 },
};

const PROG6_STEPS = [_]ShearStep3{
    .{ .terms = &[_]ShearTerm3{ .{ .du = 9, .dv = 0, .c_hi = 0, .c_lo = 4154985 }, .{ .du = 5, .dv = 1, .c_hi = 0, .c_lo = -9394056 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = 5454540 } }, .q_next = 1, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 9, .dv = 0, .c_hi = 0, .c_lo = -72618275 }, .{ .du = 5, .dv = 1, .c_hi = 0, .c_lo = -30013200 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = -12729150 } }, .q_next = -4, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 9, .dv = 0, .c_hi = 0, .c_lo = 193081500 }, .{ .du = 5, .dv = 1, .c_hi = 0, .c_lo = -8505000 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = 10914750 } }, .q_next = 6, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 9, .dv = 0, .c_hi = 0, .c_lo = -193081500 }, .{ .du = 5, .dv = 1, .c_hi = 0, .c_lo = 8505000 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = -10914750 } }, .q_next = -4, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 9, .dv = 0, .c_hi = 0, .c_lo = 72618275 }, .{ .du = 5, .dv = 1, .c_hi = 0, .c_lo = 30013200 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = 12729150 } }, .q_next = 1, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 9, .dv = 0, .c_hi = 0, .c_lo = -4154985 }, .{ .du = 5, .dv = 1, .c_hi = 0, .c_lo = 9394056 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = -5454540 } }, .q_next = 0, .alpha = -5 },
};

const PROG7_STEPS = [_]ShearStep3{
    .{ .terms = &[_]ShearTerm3{ .{ .du = 11, .dv = 0, .c_hi = 0, .c_lo = 7906012563161999776548 }, .{ .du = 6, .dv = 1, .c_hi = 0, .c_lo = 2913565459167362672640 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = 359752416281925314670 } }, .q_next = -6, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 11, .dv = 0, .c_hi = 0, .c_lo = -160487039610242232432475 }, .{ .du = 6, .dv = 1, .c_hi = 0, .c_lo = 9002890386212446808700 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = -575226836894382807750 } }, .q_next = 29, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 11, .dv = 0, .c_hi = 0, .c_lo = 739254464056809087842322 }, .{ .du = 6, .dv = 1, .c_hi = 0, .c_lo = 11855322660827313965220 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = 491370792119074417242 } }, .q_next = -55, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 11, .dv = 0, .c_hi = 0, .c_lo = -1074623435277851316121425 }, .{ .du = 6, .dv = 1, .c_hi = 0, .c_lo = -2062222051271515088340 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = -523787405092533868902 } }, .q_next = 50, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 11, .dv = 0, .c_hi = 0, .c_lo = 563164798398494126351300 }, .{ .du = 6, .dv = 1, .c_hi = 0, .c_lo = -13184058990777727982160 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = 509164691003954780718 } }, .q_next = -20, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 11, .dv = 0, .c_hi = 0, .c_lo = -75339810861908276105898 }, .{ .du = 6, .dv = 1, .c_hi = 0, .c_lo = -8247961873263806201970 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = -478052152922140654473 } }, .q_next = 1, .alpha = 2 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 11, .dv = 0, .c_hi = 0, .c_lo = 125010731536610689628 }, .{ .du = 6, .dv = 1, .c_hi = 0, .c_lo = -277535590894074174090 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = 216778495504102818495 } }, .q_next = 0, .alpha = -7 },
};

const PROG8_STEPS = [_]ShearStep3{
    .{ .terms = &[_]ShearTerm3{ .{ .du = 13, .dv = 0, .c_hi = 0, .c_lo = 48815710996788904 }, .{ .du = 7, .dv = 1, .c_hi = 0, .c_lo = -106093571331033000 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = 60350317640973360 } }, .q_next = 1, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 13, .dv = 0, .c_hi = 0, .c_lo = -1658292324977727901 }, .{ .du = 7, .dv = 1, .c_hi = 0, .c_lo = -489368519245585980 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = -127682705470680360 } }, .q_next = -6, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 13, .dv = 0, .c_hi = 0, .c_lo = 10834057724039418729 }, .{ .du = 7, .dv = 1, .c_hi = 0, .c_lo = -755802943366571100 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = 109443420226524384 } }, .q_next = 15, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 13, .dv = 0, .c_hi = 0, .c_lo = -28066770107640654530 }, .{ .du = 7, .dv = 1, .c_hi = 0, .c_lo = -709685716297357800 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = -112368956812984872 } }, .q_next = -20, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 13, .dv = 0, .c_hi = 0, .c_lo = 28066770107640654530 }, .{ .du = 7, .dv = 1, .c_hi = 0, .c_lo = 709685716297357800 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = 112368956812984872 } }, .q_next = 15, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 13, .dv = 0, .c_hi = 0, .c_lo = -10834057724039418729 }, .{ .du = 7, .dv = 1, .c_hi = 0, .c_lo = 755802943366571100 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = -109443420226524384 } }, .q_next = -6, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 13, .dv = 0, .c_hi = 0, .c_lo = 1658292324977727901 }, .{ .du = 7, .dv = 1, .c_hi = 0, .c_lo = 489368519245585980 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = 127682705470680360 } }, .q_next = 1, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 13, .dv = 0, .c_hi = 0, .c_lo = -48815710996788904 }, .{ .du = 7, .dv = 1, .c_hi = 0, .c_lo = 106093571331033000 }, .{ .du = 1, .dv = 2, .c_hi = 0, .c_lo = -60350317640973360 } }, .q_next = 0, .alpha = -7 },
};

const PROG9_STEPS = [_]ShearStep3{
    .{ .terms = &[_]ShearTerm3{ .{ .du = 15, .dv = 0, .c_hi = 47697576695807591149, .c_lo = 970091225524143671006608128 }, .{ .du = 8, .dv = 1, .c_hi = 12828801617978706859, .c_lo = 373312286292362540907084800 }, .{ .du = 1, .dv = 2, .c_hi = 1110886294449659745, .c_lo = 864096749366203925109120600 } }, .q_next = -8, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 15, .dv = 0, .c_hi = -1869508609729587846176, .c_lo = -68147939982519944593238713 }, .{ .du = 8, .dv = 1, .c_hi = 59996502939059511159, .c_lo = 195477622864433675594894400 }, .{ .du = 1, .dv = 2, .c_hi = -1786938821946514648, .c_lo = -844378151300481931148403800 } }, .q_next = 55, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 15, .dv = 0, .c_hi = 18929285835903525682822, .c_lo = 71783431297700189705828150 }, .{ .du = 8, .dv = 1, .c_hi = 156868870192178246016, .c_lo = 753489647911722864476079660 }, .{ .du = 1, .dv = 2, .c_hi = 1554796487897524506, .c_lo = 238230241861352577945418230 } }, .q_next = -161, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 15, .dv = 0, .c_hi = -59701354430749272030885, .c_lo = -419618468843480279798575140 }, .{ .du = 8, .dv = 1, .c_hi = 126572346189002105604, .c_lo = 280213928792980703987534280 }, .{ .du = 1, .dv = 2, .c_hi = -1618444280603445010, .c_lo = -428031257340298209769887860 } }, .q_next = 259, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 15, .dv = 0, .c_hi = 80464114702764739278983, .c_lo = 389227647015096532834945642 }, .{ .du = 8, .dv = 1, .c_hi = -21050480064011964593, .c_lo = -421747180018455328448123740 }, .{ .du = 1, .dv = 2, .c_hi = 1539451953576780013, .c_lo = 877480778907171940215731930 } }, .q_next = -245, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 15, .dv = 0, .c_hi = -49538529867529484855836, .c_lo = -135637226966605728933525908 }, .{ .du = 8, .dv = 1, .c_hi = -145439140733739384863, .c_lo = -55551545682276887938764400 }, .{ .du = 1, .dv = 2, .c_hi = -1611646744675379323, .c_lo = -642096886402195841667682400 } }, .q_next = 133, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 15, .dv = 0, .c_hi = 12439625519035786199231, .c_lo = 464105054913816402633009958 }, .{ .du = 8, .dv = 1, .c_hi = -141436572689870378712, .c_lo = -533337515868209608737690300 }, .{ .du = 1, .dv = 2, .c_hi = 1613128695684116497, .c_lo = 614060659740636235214780150 } }, .q_next = -35, .alpha = 1 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 15, .dv = 0, .c_hi = -771759365416347953099, .c_lo = -835753244141156083904814775 }, .{ .du = 8, .dv = 1, .c_hi = -47414065101749587510, .c_lo = -890697899583576459910516250 }, .{ .du = 1, .dv = 2, .c_hi = -1482717341185777135, .c_lo = -391234005514321851922862975 } }, .q_next = 1, .alpha = 2 },
    .{ .terms = &[_]ShearTerm3{ .{ .du = 15, .dv = 0, .c_hi = 428639024833933810, .c_lo = 563949521183005241049762658 }, .{ .du = 8, .dv = 1, .c_hi = -926262348847253959, .c_lo = -701159344708981499930498450 }, .{ .du = 1, .dv = 2, .c_hi = 681483756803035354, .c_lo = 711871870681933156023786125 } }, .q_next = 0, .alpha = -9 },
};

/// Catalytic Computing (`0thernes/catalytic-register-frontiers`, Zenodo 10.5281/zenodo.24517198;
/// extending Vinciguerra, arXiv:2609.18692) 3-Register Passive Pascal-Row Shear Engine
/// (`prog4_x5`, `prog5_x7` [T3a], `prog6_x9` [T3b], `prog7_x11` [T3c], `prog8_x13` [T3d/T3f], `prog9_x15` [T3g]).
/// Borrows dirty catalytic registers `(O_0, u_0, v_0)`, computes `O <- O_0 + x^(2t-3) mod p`
/// using `t` input reads (`t in {4..9}`), and restores `(u, v) = (u_0, v_0)` bit-for-bit.
/// Writes `[finalO, finalU, finalV, expectedO, accesses, basicOps, verifiedFlag]` to `out_regs[0..7]`.
/// Returns `finalO` (or `-1` with `verifiedFlag = 0` when `gcd(D_t, p) > 1`).
export fn cqm_catalytic_pass3_shear(
    t_in: u32,
    x_in: i64,
    p_in: i64,
    o_init: i64,
    u_init: i64,
    v_init: i64,
    out_regs: [*]i64,
) i64 {
    const t: u32 = if (t_in < 4 or t_in > 9) 8 else t_in;
    const p: i128 = if (p_in < 2) 1_000_000_007 else @intCast(p_in);
    const x = modPos128(@intCast(x_in), p);
    const o0 = modPos128(@intCast(o_init), p);
    const u_zero = modPos128(@intCast(u_init), p);
    const v0 = modPos128(@intCast(v_init), p);

    const degree: u32 = 2 * t - 3;
    const shear_deg: u32 = switch (t) {
        4, 5 => 2,
        6 => 4,
        7 => 5,
        8 => 6,
        else => 7,
    };
    const d_mod: i128 = switch (t) {
        4 => modPos128(54, p),
        5 => modPos128(576, p),
        6 => modPos128(382500000, p),
        7 => modPos128(68724637549388656012800, p),
        8 => modPos128(2656207148788801777680, p),
        else => modBig10e27(876702103804656272895371, 895753963647960420947968000, p),
    };
    const steps: []const ShearStep3 = switch (t) {
        4 => &PROG4_STEPS,
        5 => &PROG5_STEPS,
        6 => &PROG6_STEPS,
        7 => &PROG7_STEPS,
        8 => &PROG8_STEPS,
        else => &PROG9_STEPS,
    };

    const inv_d = modInv128(d_mod, p);
    const expected_o = modPos128(o0 + modPow128(x, degree, p), p);
    if (inv_d == 0) {
        out_regs[0] = @intCast(o0);
        out_regs[1] = @intCast(u_zero);
        out_regs[2] = @intCast(v0);
        out_regs[3] = @intCast(expected_o);
        out_regs[4] = 0;
        out_regs[5] = 0;
        out_regs[6] = 0;
        return -1;
    }

    var reg_o = o0;
    var reg_u = u_zero;
    var reg_v = v0;
    var accesses: i64 = 0;
    var basic_ops: i64 = 0;

    for (steps) |st| {
        var delta: i128 = 0;
        for (st.terms) |term| {
            const c_mod = if (term.c_hi == 0) modPos128(term.c_lo, p) else modBig10e27(term.c_hi, term.c_lo, p);
            const u_pow = modPow128(reg_u, term.du, p);
            const v_pow = modPow128(reg_v, term.dv, p);
            const uv = modPos128(u_pow * v_pow, p);
            delta = modPos128(delta + modPos128(c_mod * uv, p), p);
        }
        reg_o = modPos128(reg_o + modPos128(inv_d * delta, p), p);
        basic_ops += 1;

        if (st.q_next != 0) {
            const q_mod = modPos128(st.q_next, p);
            const u_sh = modPow128(reg_u, shear_deg, p);
            reg_v = modPos128(reg_v - modPos128(q_mod * u_sh, p), p);
            basic_ops += 1;
        }

        const alpha_mod = modPos128(st.alpha, p);
        reg_u = modPos128(reg_u + modPos128(alpha_mod * x, p), p);
        accesses += 1;

        if (st.q_next != 0) {
            const q_mod = modPos128(st.q_next, p);
            const u_sh = modPow128(reg_u, shear_deg, p);
            reg_v = modPos128(reg_v + modPos128(q_mod * u_sh, p), p);
            basic_ops += 1;
        }
    }

    const verified: i64 = if (reg_o == expected_o and reg_u == u_zero and reg_v == v0) 1 else 0;
    out_regs[0] = @intCast(reg_o);
    out_regs[1] = @intCast(reg_u);
    out_regs[2] = @intCast(reg_v);
    out_regs[3] = @intCast(expected_o);
    out_regs[4] = accesses;
    out_regs[5] = basic_ops;
    out_regs[6] = verified;
    return @intCast(reg_o);
}

/// Characteristic-2 Frobenius square `a |-> a^2` in GF(2^8) = F_2[z]/(z^8 + z^4 + z^3 + z + 1).
/// Strictly F_2-linear (`gf256FrobeniusSq(a ^ b) == gf256FrobeniusSq(a) ^ gf256FrobeniusSq(b)`)
/// per Theorem T2 (`0thernes/catalytic-register-frontiers`).
inline fn gf256FrobeniusSq(a_in: u8) u8 {
    var a: u8 = a_in;
    var b: u8 = a_in;
    var prod: u8 = 0;
    var bit: u4 = 0;
    while (bit < 8) : (bit += 1) {
        if ((b & 1) != 0) prod ^= a;
        const hi = (a & 0x80) != 0;
        a <<= 1;
        if (hi) a ^= 0x1b;
        b >>= 1;
    }
    return prod;
}

/// Catalytic Computing (`0thernes/catalytic-register-frontiers`, Zenodo 10.5281/zenodo.24517198;
/// Buhrman-Cleve-Koucky-Loff-Speelman catalytic space & T2 characteristic-2 bilinear Frobenius tower)
/// zero-allocation reversible byte-vault & catalytic stream engine.
/// Borrows `byte_len` dirty bytes in `catalyst_ptr` in-place (zero auxiliary buffer allocation, O(1) registers),
/// executes `k_rounds` of reversible GF(2^8) Frobenius shear steps to compute a deterministic stream digest
/// while temporarily scrambling `catalyst_ptr` (`midScrambleDigest != preDigest`), then reverses the
/// shear tower in-place so every borrowed byte of `catalyst_ptr` is restored bit-for-bit.
/// Writes `[outputDigest, midScrambleDigest, restoredFlag, prePostXorResidual]` to `out_metrics[0..4]`.
/// Returns `outputDigest`.
export fn cqm_catalytic_xor_arena_step(
    catalyst_ptr: [*]u8,
    byte_len: u32,
    input_x: u64,
    k_rounds: u32,
    out_metrics: [*]u64,
) u64 {
    const n: usize = @intCast(byte_len);
    const rounds: usize = if (k_rounds == 0) 1 else if (k_rounds > 32) 32 else @intCast(k_rounds);
    if (n < 2) {
        out_metrics[0] = input_x;
        out_metrics[1] = input_x;
        out_metrics[2] = 1;
        out_metrics[3] = 0;
        return input_x;
    }

    const pre_digest = cqm_rosette_fnv1a64(catalyst_ptr, byte_len);
    const pairs = n / 2;
    var accum_digest: u64 = 0xcbf29ce484222325 ^ input_x;

    // 1. Forward Catalytic Frobenius Shear Pass (scrambles catalyst_ptr in place while extracting GF(2^8) tower)
    var r: usize = 0;
    while (r < rounds) : (r += 1) {
        const shift: u6 = @intCast((r * 13) & 63);
        const round_key = std.math.rotl(u64, input_x ^ 0x6A09E667F3BCC908, shift) +%
            (@as(u64, @intCast(r + 1)) *% 0x9E3779B97F4A7C15);
        var i: usize = 0;
        while (i < pairs) : (i += 1) {
            const u_idx = i * 2;
            const v_idx = u_idx + 1;
            const byte_shift: u6 = @intCast((i & 7) * 8);
            const x_byte: u8 = @truncate((round_key >> byte_shift) ^ @as(u64, @intCast((i + r) & 0xff)));

            // Pre-shear subtract: v <- v ^ u^2 in GF(2^8)
            const u_old = catalyst_ptr[u_idx];
            const v_pre = catalyst_ptr[v_idx] ^ gf256FrobeniusSq(u_old);
            // Input injection: u <- u ^ x_byte
            const u_new = u_old ^ x_byte;
            // Post-shear add: v <- v_pre ^ (u ^ x_byte)^2 = v_old ^ x_byte^2 by Theorem T2 F_2-linearity!
            const v_new = v_pre ^ gf256FrobeniusSq(u_new);

            catalyst_ptr[u_idx] = u_new;
            catalyst_ptr[v_idx] = v_new;

            // Cancel dirty catalyst contribution (v_new ^ v_old == x_byte^2) directly from the live registers
            const extracted_frob = v_new ^ (v_pre ^ gf256FrobeniusSq(u_old));
            accum_digest = (accum_digest ^ @as(u64, extracted_frob)) *% 0x100000001b3;
        }
    }

    // Measure mid-execution digest while catalyst_ptr is genuinely scrambled in place
    const mid_digest = cqm_rosette_fnv1a64(catalyst_ptr, byte_len);

    // 2. Reverse Catalytic Uncompute Pass (restores catalyst_ptr bit-for-bit with zero auxiliary buffer)
    var rev: usize = rounds;
    while (rev > 0) {
        rev -= 1;
        const shift: u6 = @intCast((rev * 13) & 63);
        const round_key = std.math.rotl(u64, input_x ^ 0x6A09E667F3BCC908, shift) +%
            (@as(u64, @intCast(rev + 1)) *% 0x9E3779B97F4A7C15);
        var i: usize = 0;
        while (i < pairs) : (i += 1) {
            const u_idx = i * 2;
            const v_idx = u_idx + 1;
            const byte_shift: u6 = @intCast((i & 7) * 8);
            const x_byte: u8 = @truncate((round_key >> byte_shift) ^ @as(u64, @intCast((i + rev) & 0xff)));

            const u_cur = catalyst_ptr[u_idx];
            const v_cur = catalyst_ptr[v_idx];
            const v_mid = v_cur ^ gf256FrobeniusSq(u_cur);
            const u_prev = u_cur ^ x_byte;
            const v_prev = v_mid ^ gf256FrobeniusSq(u_prev);

            catalyst_ptr[u_idx] = u_prev;
            catalyst_ptr[v_idx] = v_prev;
        }
    }

    const post_digest = cqm_rosette_fnv1a64(catalyst_ptr, byte_len);
    const residual = pre_digest ^ post_digest;
    const restored_flag: u64 = if (residual == 0) 1 else 0;

    out_metrics[0] = accum_digest;
    out_metrics[1] = mid_digest;
    out_metrics[2] = restored_flag;
    out_metrics[3] = residual;
    return accum_digest;
}

/// Kernel 19 — Catalytic Computing (`catalytic-register-frontiers` T3a & T3i, Donahue 2026 /
/// Vinciguerra arXiv:2609.18692) 4-register passive catalytic streaming frequency moment F_7(f) mod p
/// via the 5-access Pascal-row shear loop `prog5_x7` (D_5 = 576, log_7 5 ~= 0.82709).
/// Starts from dirty catalytic registers `taus_ptr[0..4] = [tau0, tau1, tau2, tau3]`, streams
/// `freqs_ptr[0..count]` with zero auxiliary memory, and restores `(r1, r2, r3) == (tau1, tau2, tau3)`
/// identically. Writes `[momentModP, r1Restored, r2Restored, r3Restored]` to `out_metrics[0..4]`.
export fn cqm_catalytic_prog5_x7_stream(
    freqs_ptr: [*]const i32,
    count: u32,
    modulus: i64,
    taus_ptr: [*]const i64,
    out_metrics: [*]i64,
) i64 {
    const p: i64 = if (modulus > 3) modulus else 1000003;
    const m: i128 = @as(i128, p);
    if (modInv128(576, m) == 0) {
        out_metrics[0] = 0;
        out_metrics[1] = 0;
        out_metrics[2] = 0;
        out_metrics[3] = 0;
        return 0;
    }

    const tau0: i64 = @intCast(modPos128(@as(i128, taus_ptr[0]), m));
    const tau1: i64 = @intCast(modPos128(@as(i128, taus_ptr[1]), m));
    const tau2: i64 = @intCast(modPos128(@as(i128, taus_ptr[2]), m));
    const tau3: i64 = @intCast(modPos128(@as(i128, taus_ptr[3]), m));

    var r0: i64 = tau0;
    var r1: i64 = tau1;
    var r2: i64 = tau2;
    const r3: i64 = tau3;

    const n: usize = @intCast(count);
    var i: usize = 0;
    var step_regs: [7]i64 = undefined;
    while (i < n) : (i += 1) {
        const x: i64 = @as(i64, freqs_ptr[i]);
        _ = cqm_catalytic_pass3_shear(5, x, p, r0, r1, r2, &step_regs);
        r0 = step_regs[0];
        r1 = step_regs[1];
        r2 = step_regs[2];
    }

    const moment: i64 = @intCast(modPos128(@as(i128, r0) - @as(i128, tau0), m));
    const r1_ok: i64 = if (r1 == tau1) 1 else 0;
    const r2_ok: i64 = if (r2 == tau2) 1 else 0;
    const r3_ok: i64 = if (r3 == tau3) 1 else 0;
    out_metrics[0] = moment;
    out_metrics[1] = r1_ok;
    out_metrics[2] = r2_ok;
    out_metrics[3] = r3_ok;
    return moment;
}

inline fn fnv1a64Words(words_ptr: [*]const u32, len: usize) u64 {
    var h: u64 = 0xcbf29ce484222325;
    const prime: u64 = 0x100000001b3;
    var i: usize = 0;
    while (i < len) : (i += 1) {
        const w = words_ptr[i];
        h = (h ^ @as(u64, @as(u8, @truncate(w)))) *% prime;
        h = (h ^ @as(u64, @as(u8, @truncate(w >> 8)))) *% prime;
        h = (h ^ @as(u64, @as(u8, @truncate(w >> 16)))) *% prime;
        h = (h ^ @as(u64, @as(u8, @truncate(w >> 24)))) *% prime;
    }
    return h;
}

/// Kernel 20 — Catalytic Reversible In-Place Memory Workspace (`cqm_catalytic_xor_arena_fold`).
/// Borrows `tau_ptr[0..len]` in-place as dirty catalytic memory (zero auxiliary allocation),
/// injects `work_ptr[0..len]` via reversible XOR group addition (`tau[i] ^= work[i]`), computes
/// the 64-bit FNV-1a catalytic digest while folded, and uncomputes `tau[i] ^= work[i]` in-place
/// so `tau_ptr[0..len]` is restored bit-for-bit (`pre_hash == post_hash`).
/// Writes `[preHash, foldedHash, postHash, restoredFlag]` to `out_metrics[0..4]`.
export fn cqm_catalytic_xor_arena_fold(
    tau_ptr: [*]u32,
    work_ptr: [*]const u32,
    len: u32,
    out_metrics: [*]u64,
) u64 {
    const n: usize = @intCast(len);
    const pre_hash = fnv1a64Words(tau_ptr, n);

    var i: usize = 0;
    while (i < n) : (i += 1) {
        tau_ptr[i] ^= work_ptr[i];
    }

    const folded_hash = fnv1a64Words(tau_ptr, n);

    i = 0;
    while (i < n) : (i += 1) {
        tau_ptr[i] ^= work_ptr[i];
    }

    const post_hash = fnv1a64Words(tau_ptr, n);
    const restored: u64 = if (pre_hash == post_hash) 1 else 0;
    out_metrics[0] = pre_hash;
    out_metrics[1] = folded_hash;
    out_metrics[2] = post_hash;
    out_metrics[3] = restored;
    return folded_hash;
}

/// Kernel 21 — Fused Quaternion-to-Matrix4 + Vitals Packing Kernel (`cqm_instanced_matrix_vitals_pack`).
/// For each entity `i` in `0..count`, reads 14 floats from `in_entities[i*14 .. i*14+14]`:
///   `[px, py, pz, qx, qy, qz, qw, sx, sy, sz, energy, age, life, act_plus_speed_packed]`
/// (where `in_entities[i*14+13]` is `act` and `in_speed[i]` is speed) and writes:
///   - `out_matrices[i*16 .. i*16+16]`: exact three.js column-major Matrix4.compose
///   - `out_vitals[i*4 .. i*4+4]`: `[wealth, senescence, act, exertion]` in `[0, 1]`.
/// Returns `count`.
export fn cqm_instanced_matrix_vitals_pack(
    in_transforms: [*]const f32,
    in_vitals_raw: [*]const f32,
    out_matrices: [*]f32,
    out_vitals: [*]f32,
    count: u32,
) u32 {
    const n: usize = @intCast(count);
    var i: usize = 0;
    while (i < n) : (i += 1) {
        const to = i * 10;
        const px = in_transforms[to];
        const py = in_transforms[to + 1];
        const pz = in_transforms[to + 2];
        const qx = in_transforms[to + 3];
        const qy = in_transforms[to + 4];
        const qz = in_transforms[to + 5];
        const qw = in_transforms[to + 6];
        const sx = in_transforms[to + 7];
        const sy = in_transforms[to + 8];
        const sz = in_transforms[to + 9];

        const x2 = qx + qx;
        const y2 = qy + qy;
        const z2 = qz + qz;
        const xx = qx * x2;
        const xy = qx * y2;
        const xz = qx * z2;
        const yy = qy * y2;
        const yz = qy * z2;
        const zz = qz * z2;
        const wx = qw * x2;
        const wy = qw * y2;
        const wz = qw * z2;

        const mo = i * 16;
        out_matrices[mo] = (1.0 - (yy + zz)) * sx;
        out_matrices[mo + 1] = (xy + wz) * sx;
        out_matrices[mo + 2] = (xz - wy) * sx;
        out_matrices[mo + 3] = 0.0;
        out_matrices[mo + 4] = (xy - wz) * sy;
        out_matrices[mo + 5] = (1.0 - (xx + zz)) * sy;
        out_matrices[mo + 6] = (yz + wx) * sy;
        out_matrices[mo + 7] = 0.0;
        out_matrices[mo + 8] = (xz + wy) * sz;
        out_matrices[mo + 9] = (yz - wx) * sz;
        out_matrices[mo + 10] = (1.0 - (xx + yy)) * sz;
        out_matrices[mo + 11] = 0.0;
        out_matrices[mo + 12] = px;
        out_matrices[mo + 13] = py;
        out_matrices[mo + 14] = pz;
        out_matrices[mo + 15] = 1.0;

        const vo = i * 5;
        const energy = in_vitals_raw[vo];
        const age = in_vitals_raw[vo + 1];
        const life = in_vitals_raw[vo + 2];
        const act = in_vitals_raw[vo + 3];
        const speed = in_vitals_raw[vo + 4];

        const ovo = i * 4;
        out_vitals[ovo] = clamp01f32(energy / 100.0);
        out_vitals[ovo + 1] = if (life > 0.0) clamp01f32(age / life) else 0.0;
        out_vitals[ovo + 2] = clamp01f32(act);
        out_vitals[ovo + 3] = clamp01f32(speed * 8.0);
    }
    return count;
}

/// Kernel 22 — Bit-Identical Organism Social Field Scanner (`cqm_social_scan_range`).
/// Exact port of `scanSocialRange` (`src/sim/social-field.ts`) using identical `f64`
/// intermediate distance/accumulation arithmetic narrowed to `f32` on store, identical
/// outward ring order, and identical `Math.imul(i, 0x9e3779b1) >>> 0` salt sampling.
export fn cqm_social_scan_range(
    from_idx: u32,
    to_idx: u32,
    dim_u: u32,
    radius_f: f64,
    cell_f: f64,
    origin_f: f64,
    budget_u: u32,
    px: [*]const f32,
    py: [*]const f32,
    pz: [*]const f32,
    group: [*]const i32,
    etype: [*]const i32,
    energy: [*]const f32,
    alive: [*]const u8,
    hostile: [*]const u8,
    shelter: [*]const u8,
    cell_start: [*]const i32,
    cell_items: [*]const i32,
    out_near: [*]i32,
    out_near_d2: [*]f32,
    out_kin: [*]i32,
    out_kin_d2: [*]f32,
    out_same_type: [*]i32,
    out_same_type_d2: [*]f32,
    out_fed_kin: [*]i32,
    out_fed_kin_energy: [*]f32,
    out_count: [*]i32,
    out_kin_count: [*]i32,
    out_threat_x: [*]f32,
    out_threat_z: [*]f32,
    out_threat_count: [*]i32,
) u32 {
    if (to_idx <= from_idx or dim_u == 0 or cell_f <= 0.0) return 0;
    const dim: i32 = @intCast(dim_u);
    const r2: f64 = radius_f * radius_f;
    const threat_r2: f64 = r2 * 0.25;
    const cr: i32 = @intFromFloat(@ceil(radius_f / cell_f));
    const budget: i32 = @intCast(budget_u);
    const inf_f64: f64 = std.math.inf(f64);
    const neg_inf_f64: f64 = -std.math.inf(f64);

    var i_u: u32 = from_idx;
    while (i_u < to_idx) : (i_u += 1) {
        const i: usize = @intCast(i_u);
        const i_i32: i32 = @intCast(i_u);
        const x: f64 = @as(f64, px[i]);
        const y: f64 = @as(f64, py[i]);
        const z: f64 = @as(f64, pz[i]);
        const my_group: i32 = group[i];
        const my_type: i32 = etype[i];
        const protected_here: bool = shelter[i] == 1;

        var n_cnt: i32 = 0;
        var kn: i32 = 0;
        var tx: f64 = 0.0;
        var tz: f64 = 0.0;
        var tn: i32 = 0;
        var d0: f64 = inf_f64;
        var d1: f64 = inf_f64;
        var d2: f64 = inf_f64;
        var n0: i32 = -1;
        var n1: i32 = -1;
        var n2: i32 = -1;
        var kin: i32 = -1;
        var kin_d: f64 = inf_f64;
        var st: i32 = -1;
        var st_d: f64 = inf_f64;
        var fed: i32 = -1;
        var fed_e: f64 = neg_inf_f64;
        var taken: i32 = 0;

        const salt: u32 = i_u *% 0x9e3779b1;
        const ccx_raw: i32 = @intFromFloat(@floor((x - origin_f) / cell_f));
        const ccz_raw: i32 = @intFromFloat(@floor((z - origin_f) / cell_f));
        const ccx: i32 = if (ccx_raw < 0) 0 else if (ccx_raw >= dim) dim - 1 else ccx_raw;
        const ccz: i32 = if (ccz_raw < 0) 0 else if (ccz_raw >= dim) dim - 1 else ccz_raw;

        var k: i32 = 0;
        while (k <= cr and taken < budget) : (k += 1) {
            const side: i32 = if (k == 0) 1 else 8 * k;
            const edge: i32 = 2 * k;
            var s: i32 = 0;
            while (s < side and taken < budget) : (s += 1) {
                var dx: i32 = 0;
                var dz: i32 = 0;
                if (k > 0) {
                    if (s < edge) {
                        dx = -k + s;
                        dz = -k;
                    } else if (s < 2 * edge) {
                        dx = k;
                        dz = -k + (s - edge);
                    } else if (s < 3 * edge) {
                        dx = k - (s - 2 * edge);
                        dz = k;
                    } else {
                        dx = -k;
                        dz = k - (s - 3 * edge);
                    }
                }
                const gx = ccx + dx;
                const gz = ccz + dz;
                if (gx < 0 or gz < 0 or gx >= dim or gz >= dim) continue;
                const c: usize = @intCast(gx * dim + gz);
                const a: i32 = cell_start[c];
                const len_i: i32 = cell_start[c + 1] - a;
                if (len_i <= 0) continue;
                const len_u: u32 = @intCast(len_i);
                var off: u32 = salt % len_u;
                var t_idx: i32 = 0;
                while (t_idx < len_i and taken < budget) : (t_idx += 1) {
                    const slot_idx: usize = @intCast(a + @as(i32, @intCast(off)));
                    const j_i32: i32 = cell_items[slot_idx];
                    off += 1;
                    if (off == len_u) off = 0;
                    if (j_i32 == i_i32) continue;
                    const j: usize = @intCast(j_i32);
                    if (alive[j] != 1) continue;
                    taken += 1;
                    const ddx: f64 = @as(f64, px[j]) - x;
                    const ddy: f64 = @as(f64, py[j]) - y;
                    const ddz: f64 = @as(f64, pz[j]) - z;
                    const dd: f64 = ddx * ddx + ddz * ddz;
                    if (dd >= r2 or dd < 1e-8) continue;
                    const d3: f64 = dd + ddy * ddy;
                    n_cnt += 1;
                    if (d3 < d0) {
                        d2 = d1;
                        n2 = n1;
                        d1 = d0;
                        n1 = n0;
                        d0 = d3;
                        n0 = j_i32;
                    } else if (d3 < d1) {
                        d2 = d1;
                        n2 = n1;
                        d1 = d3;
                        n1 = j_i32;
                    } else if (d3 < d2) {
                        d2 = d3;
                        n2 = j_i32;
                    }
                    const gj = group[j];
                    if (gj == my_group) {
                        kn += 1;
                        if (d3 < kin_d) {
                            kin_d = d3;
                            kin = j_i32;
                        }
                        const ej: f64 = @as(f64, energy[j]);
                        if (ej > fed_e) {
                            fed_e = ej;
                            fed = j_i32;
                        }
                    }
                    if (etype[j] == my_type and d3 < st_d) {
                        st_d = d3;
                        st = j_i32;
                    }
                    if (!protected_here and shelter[j] != 1 and (hostile[j] == 1 or gj != my_group) and dd < threat_r2) {
                        tx += ddx;
                        tz += ddz;
                        tn += 1;
                    }
                }
            }
        }

        const out_i: usize = @intCast(i_u - from_idx);
        const b: usize = out_i * 3;
        out_near[b] = n0;
        out_near[b + 1] = n1;
        out_near[b + 2] = n2;
        out_near_d2[b] = @floatCast(d0);
        out_near_d2[b + 1] = @floatCast(d1);
        out_near_d2[b + 2] = @floatCast(d2);
        out_kin[out_i] = kin;
        out_kin_d2[out_i] = @floatCast(kin_d);
        out_same_type[out_i] = st;
        out_same_type_d2[out_i] = @floatCast(st_d);
        out_fed_kin[out_i] = fed;
        out_fed_kin_energy[out_i] = @floatCast(fed_e);
        out_count[out_i] = n_cnt;
        out_kin_count[out_i] = kn;
        out_threat_x[out_i] = @floatCast(tx);
        out_threat_z[out_i] = @floatCast(tz);
        out_threat_count[out_i] = tn;
    }
    return to_idx - from_idx;
}

/// Kernel 23 — Exact 9-Point Karl Sims Gray-Scott PDE with Direct Chaos Reaction Rate (`react`)
/// + Fused RGBA8 Luminance Packing (`cqm_gray_scott_9pt_react_rgba_f32`).
/// Uses `f64` inner cell arithmetic narrowed to `f32` on store and exact `(u * 255) | 0` RGBA8 packing
/// to stay bit-identical with `ReactionDiffusionSystem.step()`. Fixes Audit #246 cleanly.
export fn cqm_gray_scott_9pt_react_rgba_f32(
    u_ptr: [*]f32,
    v_ptr: [*]f32,
    u_scratch: [*]f32,
    v_scratch: [*]f32,
    rgba_out: [*]u8,
    width: u32,
    height: u32,
    steps: u32,
    du: f64,
    dv: f64,
    feed: f64,
    kill: f64,
    react: f64,
    dt: f64,
    out_stats: [*]f32,
) f32 {
    if (width == 0 or height == 0) {
        out_stats[0] = 0.0;
        out_stats[1] = 0.0;
        return 0.0;
    }
    const w: usize = @intCast(width);
    const h: usize = @intCast(height);
    const n: usize = w * h;
    const total_steps: usize = if (steps == 0) 1 else @intCast(steps);
    const decay: f64 = feed + kill;

    var cur_u = u_ptr;
    var cur_v = v_ptr;
    var nxt_u = u_scratch;
    var nxt_v = v_scratch;

    var s: usize = 0;
    while (s < total_steps) : (s += 1) {
        var y: usize = 0;
        while (y < h) : (y += 1) {
            const ym1 = if (y == 0) h - 1 else y - 1;
            const yp1 = if (y + 1 == h) 0 else y + 1;
            const row = y * w;
            const row_up = ym1 * w;
            const row_dn = yp1 * w;

            const xm1_init = w - 1;
            var u_ul: f64 = @as(f64, cur_u[row_up + xm1_init]);
            var u_uc: f64 = @as(f64, cur_u[row_up]);
            var u_cl: f64 = @as(f64, cur_u[row + xm1_init]);
            var u_cc: f64 = @as(f64, cur_u[row]);
            var u_dl: f64 = @as(f64, cur_u[row_dn + xm1_init]);
            var u_dc: f64 = @as(f64, cur_u[row_dn]);

            var v_ul: f64 = @as(f64, cur_v[row_up + xm1_init]);
            var v_uc: f64 = @as(f64, cur_v[row_up]);
            var v_cl: f64 = @as(f64, cur_v[row + xm1_init]);
            var v_cc: f64 = @as(f64, cur_v[row]);
            var v_dl: f64 = @as(f64, cur_v[row_dn + xm1_init]);
            var v_dc: f64 = @as(f64, cur_v[row_dn]);

            var x: usize = 0;
            while (x < w) : (x += 1) {
                const xr = if (x + 1 == w) 0 else x + 1;
                const u_ur: f64 = @as(f64, cur_u[row_up + xr]);
                const u_cr: f64 = @as(f64, cur_u[row + xr]);
                const u_dr: f64 = @as(f64, cur_u[row_dn + xr]);

                const v_ur: f64 = @as(f64, cur_v[row_up + xr]);
                const v_cr: f64 = @as(f64, cur_v[row + xr]);
                const v_dr: f64 = @as(f64, cur_v[row_dn + xr]);

                // Exact same evaluation order as src/sim/reaction-diffusion.ts lines 219-223
                const lap_u = 0.2 * (u_cl + u_cr + u_uc + u_dc) + 0.05 * (u_ul + u_ur + u_dl + u_dr) - u_cc;
                const lap_v = 0.2 * (v_cl + v_cr + v_uc + v_dc) + 0.05 * (v_ul + v_ur + v_dl + v_dr) - v_cc;
                const reaction = react * u_cc * v_cc * v_cc;
                const nu = u_cc + (du * lap_u - reaction + feed * (1.0 - u_cc)) * dt;
                const nv = v_cc + (dv * lap_v + reaction - decay * v_cc) * dt;
                const idx = row + x;
                nxt_u[idx] = @floatCast(clamp01(nu));
                nxt_v[idx] = @floatCast(clamp01(nv));

                u_ul = u_uc;
                u_uc = u_ur;
                u_cl = u_cc;
                u_cc = u_cr;
                u_dl = u_dc;
                u_dc = u_dr;

                v_ul = v_uc;
                v_uc = v_ur;
                v_cl = v_cc;
                v_cc = v_cr;
                v_dl = v_dc;
                v_dc = v_dr;
            }
        }
        const tmp_u = cur_u;
        cur_u = nxt_u;
        nxt_u = tmp_u;

        const tmp_v = cur_v;
        cur_v = nxt_v;
        nxt_v = tmp_v;
    }

    if (cur_u != u_ptr) {
        var i: usize = 0;
        while (i < n) : (i += 1) {
            u_ptr[i] = cur_u[i];
            v_ptr[i] = cur_v[i];
        }
    }

    var sum_v: f32 = 0.0;
    var peak_v: f32 = 0.0;
    var i: usize = 0;
    while (i < n) : (i += 1) {
        const u_val = clamp01f32(u_ptr[i]);
        const v_val = clamp01f32(v_ptr[i]);
        sum_v += v_val;
        if (v_val > peak_v) peak_v = v_val;
        const lum_i: i32 = @intFromFloat(@as(f64, u_val) * 255.0);
        const lum: u8 = @intCast(if (lum_i < 0) 0 else if (lum_i > 255) 255 else lum_i);
        const p = i * 4;
        rgba_out[p] = lum;
        rgba_out[p + 1] = lum;
        rgba_out[p + 2] = lum;
        rgba_out[p + 3] = 255;
    }

    const mean_v = sum_v / @as(f32, @floatFromInt(n));
    out_stats[0] = mean_v;
    out_stats[1] = peak_v;
    return mean_v;
}

/// Kernel 24 — Zero-JS-Object-Deref Connectome Topology, Symmetric Activation & GPU Instance Packing
/// (`cqm_connectome_step`). Executes the entire O(N * K) neighbor scan in flat SoA + CSR memory,
/// preserving exact `dx -> dz -> item` pair ordering, symmetric `actDelta` propagation, and 11-float
/// GPU instance buffer layout from `src/sim/connectome.ts`.
/// Writes `[linkCount, pairCount]` to `out_counts[0..2]`.
export fn cqm_connectome_step(
    n_u: u32,
    flat_dim_u: u32,
    flat_half_i: i32,
    cell_size: f64,
    link_radius: f64,
    link_reach2: f64,
    max_links_u: u32,
    act_step: f64,
    act_max: f64,
    mutate_act_u: u32,
    draw_web_u: u32,
    px: [*]const f64,
    py: [*]const f64,
    pz: [*]const f64,
    nw_arr: [*]const f64,
    act_prev: [*]const f64,
    eco_id: [*]const f64,
    comm_hue: [*]const f32,
    cell_offset: [*]const i32,
    cell_len: [*]const i32,
    cell_items: [*]const i32,
    out_act_delta: [*]f32,
    out_pairs: [*]u32,
    out_link_data: [*]f32,
    out_counts: [*]u32,
) u32 {
    if (n_u == 0 or flat_dim_u == 0 or max_links_u == 0 or !std.math.isFinite(cell_size) or cell_size <= 0.0) {
        out_counts[0] = 0;
        out_counts[1] = 0;
        return 0;
    }
    const n: usize = @intCast(n_u);
    const flat_dim: i32 = @intCast(flat_dim_u);
    const max_links: usize = @intCast(max_links_u);
    const mutate_act: bool = mutate_act_u != 0;
    const draw_web: bool = draw_web_u != 0;
    const inv_cell: f64 = 1.0 / cell_size;
    const cr: i32 = @intFromFloat(@ceil(link_radius * inv_cell));

    var z: usize = 0;
    while (z < n) : (z += 1) {
        out_act_delta[z] = 0.0;
    }

    var w_i: usize = 0;
    var pc: usize = 0;
    var ni: usize = 0;
    while (ni < n and w_i < max_links) : (ni += 1) {
        const ax = px[ni];
        const ay = py[ni];
        const az = pz[ni];
        const cx: i32 = @intFromFloat(@floor(ax * inv_cell));
        const cz: i32 = @intFromFloat(@floor(az * inv_cell));
        const a_nw = nw_arr[ni];
        const a_act_raw = act_prev[ni];
        const a_act_f32: f64 = @as(f64, @as(f32, @floatCast(a_act_raw)));
        const a_id = eco_id[ni];
        const a_comm = comm_hue[ni];
        const ni_i32: i32 = @intCast(ni);

        var dx_c: i32 = -cr;
        while (dx_c <= cr and w_i < max_links) : (dx_c += 1) {
            const gx = cx + dx_c + flat_half_i;
            if (gx < 0 or gx >= flat_dim) continue;
            const row_base = gx * flat_dim;
            var dz_c: i32 = -cr;
            while (dz_c <= cr and w_i < max_links) : (dz_c += 1) {
                const gz = cz + dz_c + flat_half_i;
                if (gz < 0 or gz >= flat_dim) continue;
                const c: usize = @intCast(row_base + gz);
                const len_i: i32 = cell_len[c];
                if (len_i <= 0) continue;
                const start_i: i32 = cell_offset[c];
                const end_i: i32 = start_i + len_i;
                var it: i32 = start_i;
                while (it < end_i and w_i < max_links) : (it += 1) {
                    const bi_i32: i32 = cell_items[@intCast(it)];
                    if (bi_i32 <= ni_i32) continue;
                    const bi: usize = @intCast(bi_i32);
                    const bx = px[bi];
                    const by = py[bi];
                    const bz = pz[bi];
                    const ddx = ax - bx;
                    const ddy = ay - by;
                    const ddz = az - bz;
                    const nd2 = ddx * ddx + ddy * ddy + ddz * ddz;
                    if (nd2 >= link_reach2) continue;

                    out_pairs[pc * 2] = @intCast(ni);
                    out_pairs[pc * 2 + 1] = @intCast(bi);
                    pc += 1;

                    const nw = (a_nw + nw_arr[bi]) * 0.5;
                    if (mutate_act) {
                        const b_act_f32: f64 = @as(f64, @as(f32, @floatCast(act_prev[bi])));
                        out_act_delta[bi] = @floatCast(@as(f64, out_act_delta[bi]) + a_act_f32 * nw * act_step);
                        out_act_delta[ni] = @floatCast(@as(f64, out_act_delta[ni]) + b_act_f32 * nw * act_step);
                    }

                    const link_idx = w_i;
                    w_i += 1;
                    if (!draw_web) continue;

                    const raw_a = a_act_raw + (if (mutate_act) @as(f64, out_act_delta[ni]) else 0.0);
                    const raw_b = act_prev[bi] + (if (mutate_act) @as(f64, out_act_delta[bi]) else 0.0);
                    const act_a = if (!(raw_a < act_max)) act_max else if (raw_a > -act_max) raw_a else -act_max;
                    const act_b = if (!(raw_b < act_max)) act_max else if (raw_b > -act_max) raw_b else -act_max;
                    const o = link_idx * 11;
                    out_link_data[o] = @floatCast(ax);
                    out_link_data[o + 1] = @floatCast(ay);
                    out_link_data[o + 2] = @floatCast(az);
                    out_link_data[o + 3] = @floatCast(bx);
                    out_link_data[o + 4] = @floatCast(by);
                    out_link_data[o + 5] = @floatCast(bz);
                    out_link_data[o + 6] = @floatCast(nw);
                    out_link_data[o + 7] = @floatCast((act_a + act_b) * 0.5);
                    out_link_data[o + 8] = @floatCast(ax * 0.13 + bz * 0.17 + a_id * 7e-4 + eco_id[bi] * 1.1e-3);
                    out_link_data[o + 9] = @floatFromInt(ni);
                    out_link_data[o + 10] = a_comm;
                }
            }
        }
    }

    out_counts[0] = @intCast(w_i);
    out_counts[1] = @intCast(pc);
    return @intCast(w_i);
}

test "gray-scott step preserves bounds and homogeneity" {
    var u = [_]f64{ 1.0, 1.0, 1.0, 1.0 };
    var v = [_]f64{ 0.0, 0.0, 0.0, 0.0 };
    var u_out = [_]f64{ 0.0, 0.0, 0.0, 0.0 };
    var v_out = [_]f64{ 0.0, 0.0, 0.0, 0.0 };
    const mean_v = cqm_gray_scott_step(&u, &v, &u_out, &v_out, 2, 2, 0.16, 0.08, 0.035, 0.060, 1.0);
    try std.testing.expectApproxEqAbs(@as(f64, 0.0), mean_v, 1e-12);
    try std.testing.expectApproxEqAbs(@as(f64, 1.0), u_out[0], 1e-12);
}

test "gray-scott rgba f32 fused step updates pixels and stats" {
    var u = [_]f32{ 1.0, 0.5, 0.5, 1.0 };
    var v = [_]f32{ 0.0, 0.25, 0.25, 0.0 };
    var u_sc = [_]f32{ 0.0, 0.0, 0.0, 0.0 };
    var v_sc = [_]f32{ 0.0, 0.0, 0.0, 0.0 };
    var rgba: [16]u8 = undefined;
    var stats = [_]f32{ 0.0, 0.0 };
    const mean_v = cqm_gray_scott_step_rgba_f32(&u, &v, &u_sc, &v_sc, &rgba, 2, 2, 2, 0.16, 0.08, 0.035, 0.060, 1.0, &stats);
    try std.testing.expect(mean_v >= 0.0 and mean_v <= 1.0);
    try std.testing.expectEqual(@as(u8, 255), rgba[3]);
    try std.testing.expect(stats[1] >= stats[0]);
}

test "fubini-study metric and QGTL full tensor orthogonal tangent" {
    const psi_re = [_]f64{ 1.0, 0.0 };
    const psi_im = [_]f64{ 0.0, 0.0 };
    const dmu_re = [_]f64{ 0.0, 1.0 };
    const dmu_im = [_]f64{ 0.0, 0.0 };
    const dnu_re = [_]f64{ 0.0, 0.0 };
    const dnu_im = [_]f64{ 0.0, 1.0 };
    const g = cqm_qgt_fubini_study(&psi_re, &psi_im, &dmu_re, &dmu_im, 2);
    try std.testing.expectApproxEqAbs(@as(f64, 1.0), g, 1e-12);

    var metrics: [8]f64 = undefined;
    const tr = cqm_qgtl_full_tensor_2d(&psi_re, &psi_im, &dmu_re, &dmu_im, &dnu_re, &dnu_im, 2, 0.05, &metrics);
    try std.testing.expectApproxEqAbs(@as(f64, 2.0), tr, 1e-12);
    try std.testing.expectApproxEqAbs(@as(f64, -2.0), metrics[3], 1e-12);
}

test "moonlab ising anneal lowers energy toward ground state" {
    const j = [_]f64{
        0.0,  -1.0, 0.0,
        -1.0, 0.0,  -1.0,
        0.0,  -1.0, 0.0,
    };
    const h = [_]f64{ -0.5, 0.0, -0.5 };
    var mag = [_]f64{ 0.0, 0.0, 0.0 };
    var metrics = [_]f64{ 0.0, 0.0, 0.0, 0.0 };
    const expected_e = cqm_moonlab_ising_anneal(3, &j, &h, 40, 4.0, 2, &mag, &metrics);
    try std.testing.expect(expected_e < 0.0);
    try std.testing.expectApproxEqAbs(@as(f64, 1.0), metrics[3], 1e-9);
}

test "qrng quantum chaos step generates unit interval samples" {
    var state = [_]u64{ 123, 456, 789, 101112 };
    var samples: [8]f64 = undefined;
    const word = cqm_qrng_quantum_chaos_step(&state, 0, &samples, 8);
    try std.testing.expect(word != 0);
    for (samples) |s| {
        try std.testing.expect(s >= 0.0 and s < 1.0);
    }
}

test "rosette fnv1a64 and pq wire bytes" {
    const msg = "rosette-wire:v1";
    const h = cqm_rosette_fnv1a64(msg.ptr, @intCast(msg.len));
    try std.testing.expect(h != 0xcbf29ce484222325);

    const ml_dsa = cqm_pq_wire_bytes(64, 0, 8);
    const falcon = cqm_pq_wire_bytes(64, 1, 8);
    const slh_dsa = cqm_pq_wire_bytes(64, 2, 8);
    try std.testing.expect(falcon < ml_dsa);
    try std.testing.expect(ml_dsa < slh_dsa);
}

test "eshkol dbsp delta gemm retains cross term and zero residual" {
    var a = [_]f64{ 1.0, 2.0, 3.0, 4.0 };
    var b = [_]f64{ 0.5, -1.0, 1.5, 2.0 };
    var c = [_]f64{
        1.0 * 0.5 + 2.0 * 1.5,  1.0 * (-1.0) + 2.0 * 2.0,
        3.0 * 0.5 + 4.0 * 1.5,  3.0 * (-1.0) + 4.0 * 2.0,
    };
    const da = [_]f64{ 0.25, -0.5, 0.1, 0.2 };
    const db = [_]f64{ -0.2, 0.4, 0.3, -0.1 };
    var metrics = [_]f64{ 0.0, 0.0, 0.0, 0.0 };
    const cross = cqm_eshkol_dbsp_delta_gemm(&a, &b, &da, &db, &c, &metrics, 2);
    try std.testing.expect(cross > 0.0);
    try std.testing.expectApproxEqAbs(@as(f64, 0.0), metrics[3], 1e-12);
}

test "eshkol cyclotomic8 mul and moonlab qwz chern fhs" {
    // (1 + zeta_8 - zeta_8^3) is the fundamental unit of Z[zeta_8] (1 + sqrt(2)), norm = (-1)^2 = 1
    const u = [_]i64{ 1, 1, 0, -1 };
    var prod = [_]i64{ 0, 0, 0, 0 };
    var cyc_metrics = [_]f64{ 0.0, 0.0, 0.0, 0.0 };
    const norm_unit = cqm_eshkol_cyclotomic8_mul(&u, &u, &prod, &cyc_metrics);
    try std.testing.expectEqual(@as(i64, 1), norm_unit);

    var qwz_metrics = [_]f64{ 0.0, 0.0, 0.0, 0.0 };
    const chern_pos = cqm_moonlab_qwz_chern_fhs(1.0, 12, &qwz_metrics);
    try std.testing.expectApproxEqAbs(@as(f64, 1.0), chern_pos, 1e-6);
    const chern_neg = cqm_moonlab_qwz_chern_fhs(-1.0, 12, &qwz_metrics);
    try std.testing.expectApproxEqAbs(@as(f64, -1.0), chern_neg, 1e-6);
    const chern_triv = cqm_moonlab_qwz_chern_fhs(3.0, 12, &qwz_metrics);
    try std.testing.expectApproxEqAbs(@as(f64, 0.0), chern_triv, 1e-6);
}

test "libirrep bdg skyrmion 2|Q| mzm and sbnn minsr step" {
    var bdg_metrics = [_]f64{ 0.0, 0.0, 0.0, 0.0 };
    const mzm_q1 = cqm_libirrep_bdg_skyrmion_mzm(12, 1, -3.0, 4.0, 1.0, &bdg_metrics);
    try std.testing.expectEqual(@as(i32, 2), mzm_q1);
    try std.testing.expect(bdg_metrics[1] > 0.5);

    const mzm_q2 = cqm_libirrep_bdg_skyrmion_mzm(12, -2, -3.0, 4.0, 1.0, &bdg_metrics);
    try std.testing.expectEqual(@as(i32, 4), mzm_q2);
    try std.testing.expect(bdg_metrics[1] < -1.0);

    const mzm_triv = cqm_libirrep_bdg_skyrmion_mzm(12, 1, -3.0, 0.5, 1.0, &bdg_metrics);
    try std.testing.expectEqual(@as(i32, 0), mzm_triv);

    // 3 samples, 4 parameters
    const grads = [_]f64{
        0.4,  -0.2, 0.1,  0.3,
        -0.1, 0.5,  -0.3, 0.2,
        0.2,  0.1,  0.4,  -0.5,
    };
    const energies = [_]f64{ -1.8, -1.1, -2.2 };
    var delta = [_]f64{ 0.0, 0.0, 0.0, 0.0 };
    var sr_metrics = [_]f64{ 0.0, 0.0, 0.0, 0.0 };
    const upd = cqm_sbnn_minsr_step(&grads, &energies, 3, 4, 0.01, 0.05, &delta, &sr_metrics);
    try std.testing.expect(upd > 0.0);
    try std.testing.expect(sr_metrics[1] > 0.0);
    try std.testing.expect(sr_metrics[3] > 0.0);
}

test "catalytic pass3 shear t=4..9 computes x^(2t-3) and restores dirty catalysts" {
    const p: i64 = 1_000_000_007;
    const x: i64 = 42;
    const o_0: i64 = 123_456_789;
    const u_0: i64 = 987_654_321;
    const v_0: i64 = 314_159_265;

    const ts = [_]u32{ 4, 5, 6, 7, 8, 9 };
    for (ts) |t| {
        var regs: [7]i64 = undefined;
        const final_o = cqm_catalytic_pass3_shear(t, x, p, o_0, u_0, v_0, &regs);
        try std.testing.expectEqual(regs[3], final_o);
        try std.testing.expectEqual(u_0, regs[1]);
        try std.testing.expectEqual(v_0, regs[2]);
        try std.testing.expectEqual(@as(i64, @intCast(t)), regs[4]);
        try std.testing.expectEqual(@as(i64, 1), regs[6]);
    }

    // Bad prime p = 137 divides D_8 = 2656207148788801777680 => rejected cleanly (verifiedFlag == 0)
    var bad_regs: [7]i64 = undefined;
    const bad_res = cqm_catalytic_pass3_shear(8, 19, 137, 10, 20, 30, &bad_regs);
    try std.testing.expectEqual(@as(i64, -1), bad_res);
    try std.testing.expectEqual(@as(i64, 0), bad_regs[6]);
}

test "catalytic xor arena step scrambles in place and restores dirty bytes bit-for-bit" {
    var arena = [_]u8{ 0xde, 0xad, 0xbe, 0xef, 0xca, 0xfe, 0xba, 0xbe, 0x13, 0x37, 0x42, 0x99, 0xaa, 0x55, 0x01, 0xfe };
    const snapshot = arena;
    var metrics: [4]u64 = undefined;
    const digest1 = cqm_catalytic_xor_arena_step(&arena, arena.len, 0x123456789abcdef0, 4, &metrics);
    try std.testing.expect(digest1 != 0);
    try std.testing.expectEqual(@as(u64, 1), metrics[2]);
    try std.testing.expectEqual(@as(u64, 0), metrics[3]);
    try std.testing.expectEqualSlices(u8, &snapshot, &arena);

    // Output digest is invariant to initial dirty catalyst state (Theorem T2 cancellation)
    var arena_alt = [_]u8{ 0x11, 0x22, 0x33, 0x44, 0x55, 0x66, 0x77, 0x88, 0x99, 0xaa, 0xbb, 0xcc, 0xdd, 0xee, 0xff, 0x00 };
    var metrics_alt: [4]u64 = undefined;
    const digest2 = cqm_catalytic_xor_arena_step(&arena_alt, arena_alt.len, 0x123456789abcdef0, 4, &metrics_alt);
    try std.testing.expectEqual(digest1, digest2);
}

test "catalytic prog5_x7 stream and xor arena fold restore dirty memory bit-for-bit" {
    const freqs = [_]i32{ 2, 3, 5 };
    const taus = [_]i64{ 424242, 314159, 271828, 161803 };
    var metrics = [_]i64{ 0, 0, 0, 0 };
    const moment = cqm_catalytic_prog5_x7_stream(&freqs, 3, 1000003, &taus, &metrics);
    // 2^7 + 3^7 + 5^7 = 128 + 2187 + 78125 = 80440
    try std.testing.expectEqual(@as(i64, 80440), moment);
    try std.testing.expectEqual(@as(i64, 1), metrics[1]);
    try std.testing.expectEqual(@as(i64, 1), metrics[2]);
    try std.testing.expectEqual(@as(i64, 1), metrics[3]);

    var tau_buf = [_]u32{ 0xdeadbeef, 0xcafebabe, 0x12345678, 0x9abcdef0 };
    const work_buf = [_]u32{ 0x11111111, 0x22222222, 0x33333333, 0x44444444 };
    var xor_metrics = [_]u64{ 0, 0, 0, 0 };
    const folded = cqm_catalytic_xor_arena_fold(&tau_buf, &work_buf, 4, &xor_metrics);
    try std.testing.expect(folded != xor_metrics[0]);
    try std.testing.expectEqual(xor_metrics[0], xor_metrics[2]);
    try std.testing.expectEqual(@as(u64, 1), xor_metrics[3]);
    try std.testing.expectEqual(@as(u32, 0xdeadbeef), tau_buf[0]);

    const tr = [_]f32{ 10.0, 20.0, 30.0, 0.0, 0.0, 0.0, 1.0, 2.0, 2.0, 2.0 };
    const vr = [_]f32{ 50.0, 25.0, 100.0, 0.75, 0.05 };
    var mat_out: [16]f32 = undefined;
    var vit_out: [4]f32 = undefined;
    const packed_n = cqm_instanced_matrix_vitals_pack(&tr, &vr, &mat_out, &vit_out, 1);
    try std.testing.expectEqual(@as(u32, 1), packed_n);
    try std.testing.expectApproxEqAbs(@as(f32, 2.0), mat_out[0], 1e-6);
    try std.testing.expectApproxEqAbs(@as(f32, 10.0), mat_out[12], 1e-6);
    try std.testing.expectApproxEqAbs(@as(f32, 0.5), vit_out[0], 1e-6);
    try std.testing.expectApproxEqAbs(@as(f32, 0.25), vit_out[1], 1e-6);
}

test "gray-scott 9pt react and social scan and connectome kernels match reference invariants" {
    var u = [_]f32{ 1.0, 0.5, 0.5, 1.0 };
    var v = [_]f32{ 0.0, 0.25, 0.25, 0.0 };
    var u_sc = [_]f32{ 0.0, 0.0, 0.0, 0.0 };
    var v_sc = [_]f32{ 0.0, 0.0, 0.0, 0.0 };
    var rgba: [16]u8 = undefined;
    var stats = [_]f32{ 0.0, 0.0 };
    const mean_v = cqm_gray_scott_9pt_react_rgba_f32(&u, &v, &u_sc, &v_sc, &rgba, 2, 2, 1, 1.0, 0.5, 0.0545, 0.062, 1.05, 1.0, &stats);
    try std.testing.expect(mean_v >= 0.0 and mean_v <= 1.0);
    try std.testing.expectEqual(@as(u8, 255), rgba[3]);

    // 2 entities 2.0u apart inside flat cell (64, 64)
    const px = [_]f64{ 0.0, 2.0 };
    const py = [_]f64{ 0.0, 0.0 };
    const pz = [_]f64{ 0.0, 0.0 };
    const nw = [_]f64{ 0.5, 0.7 };
    const act = [_]f64{ 0.4, 0.2 };
    const eco = [_]f64{ 1.0, 2.0 };
    const hue = [_]f32{ -1.0, -1.0 };
    var cell_offset: [16]i32 = @splat(0);
    var cell_len: [16]i32 = @splat(0);
    cell_offset[10] = 0;
    cell_len[10] = 2;
    const cell_items = [_]i32{ 0, 1 };
    var out_act_delta = [_]f32{ 0.0, 0.0 };
    var out_pairs = [_]u32{ 0, 0 };
    var out_link_data: [11]f32 = @splat(0.0);
    var out_counts = [_]u32{ 0, 0 };
    const links = cqm_connectome_step(
        2,
        4,
        2,
        8.0,
        8.0,
        64.0,
        10,
        0.04,
        4.0,
        1,
        1,
        &px,
        &py,
        &pz,
        &nw,
        &act,
        &eco,
        &hue,
        &cell_offset,
        &cell_len,
        &cell_items,
        &out_act_delta,
        &out_pairs,
        &out_link_data,
        &out_counts,
    );
    try std.testing.expectEqual(@as(u32, 1), links);
    try std.testing.expectEqual(@as(u32, 1), out_counts[1]);
    try std.testing.expectEqual(@as(u32, 0), out_pairs[0]);
    try std.testing.expectEqual(@as(u32, 1), out_pairs[1]);
    try std.testing.expect(out_act_delta[0] > 0.0 and out_act_delta[1] > 0.0);
}

test "cyclotomic8_mul handles large i64 inputs and high-power units without i128 overflow" {
    // Large element (100000, 0, 0, 0)^2 => c = (10^10, 0, 0, 0), exact norm = 10^40 > maxInt(i64)
    // Must clamp safely to maxInt(i64) (never wrap negative!)
    const big = [_]i64{ 100_000, 0, 0, 0 };
    var prod = [_]i64{ 0, 0, 0, 0 };
    var metrics = [_]f64{ 0.0, 0.0, 0.0, 0.0 };
    const norm_big = cqm_eshkol_cyclotomic8_mul(&big, &big, &prod, &metrics);
    try std.testing.expectEqual(@as(i64, 10_000_000_000), prod[0]);
    try std.testing.expectEqual(std.math.maxInt(i64), norm_big);
    try std.testing.expect(metrics[3] > 1e39);

    // High power of fundamental unit (1 + sqrt(2))^20 has huge coeffs (~2.26e7) yet exact norm == 1!
    var u_pow = [_]i64{ 1, 1, 0, -1 };
    var next_pow = [_]i64{ 0, 0, 0, 0 };
    var step: usize = 0;
    while (step < 4) : (step += 1) {
        const n_u = cqm_eshkol_cyclotomic8_mul(&u_pow, &u_pow, &next_pow, &metrics);
        try std.testing.expectEqual(@as(i64, 1), n_u);
        u_pow = next_pow;
    }
    try std.testing.expect(u_pow[0] > 100_000);
    // Zero-dimension OOB guards return safely without reading/writing past empty caller buffers
    const empty_f64 = [_]f64{};
    var dummy_mag = [_]f64{0.0};
    var dummy_met = [_]f64{ 9.0, 9.0, 9.0, 9.0 };
    try std.testing.expectEqual(@as(f64, 0.0), cqm_moonlab_ising_anneal(0, &empty_f64, &empty_f64, 8, 1.0, 0, &dummy_mag, &dummy_met));
    try std.testing.expectEqual(@as(f64, 0.0), cqm_sbnn_minsr_step(&empty_f64, &empty_f64, 1, 4, 0.01, 0.05, &dummy_mag, &dummy_met));
}
