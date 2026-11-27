// apex_fuzz.cpp — libFuzzer + standalone deterministic smoke harness for native/apex/apex_kernels.hpp.
//
// Build with clang libFuzzer:
//   cmake -S native -B native/build-fuzz -DCQM_WITH_JOLT=OFF -DCQM_ENABLE_LIBFUZZER=ON
//   cmake --build native/build-fuzz --target cqm_apex_fuzz
//
// Build standalone smoke verifier (any C++20 compiler, e.g. zig c++):
//   zig c++ -std=c++20 -O2 -Wall -Wextra -Werror -ffp-contract=off -fno-fast-math \
//     -Inative/apex native/fuzz/apex_fuzz.cpp -o native/build/cqm_apex_fuzz
#include "apex_kernels.hpp"
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <limits>

namespace {

inline uint32_t read_u32(const uint8_t* data, size_t size, size_t offset) {
    uint32_t out = 0;
    for (size_t i = 0; i < 4; ++i) {
        if (offset + i < size) {
            out |= static_cast<uint32_t>(data[offset + i]) << (8u * i);
        }
    }
    return out;
}

inline int read_bounded_int(const uint8_t* data, size_t size, size_t offset, int lo, int hi) {
    if (offset >= size) return lo;
    const uint32_t span = static_cast<uint32_t>(hi - lo + 1);
    return lo + static_cast<int>(static_cast<uint32_t>(data[offset]) % span);
}

} // namespace

extern "C" int LLVMFuzzerTestOneInput(const uint8_t* data, size_t size) {
    if (data == nullptr) return 0;

    const uint32_t seed = read_u32(data, size, 0);
    const int prime_n = read_bounded_int(data, size, 4, -8, 192);
    const int qubits = read_bounded_int(data, size, 5, -2, 8);
    const int q_steps = read_bounded_int(data, size, 6, -1, 10);
    const int heat_w = read_bounded_int(data, size, 7, -2, 32);
    const int heat_h = read_bounded_int(data, size, 8, -2, 32);
    const int heat_steps = read_bounded_int(data, size, 9, -1, 12);
    const int pend_n = read_bounded_int(data, size, 10, -2, 64);
    const int pend_steps = read_bounded_int(data, size, 11, -1, 16);

    // 1. Exercise all four deterministic APEX kernels across boundary and signed inputs,
    //    verifying pure repeatability on the exact same input bytes.
    const uint32_t h1a = apex::prime_sieve_hash(prime_n, seed);
    const uint32_t h1b = apex::prime_sieve_hash(prime_n, seed);
    const uint32_t h2a = apex::statevector_hash(qubits, q_steps, seed);
    const uint32_t h2b = apex::statevector_hash(qubits, q_steps, seed);
    const uint32_t h3a = apex::heat_grid_hash(heat_w, heat_h, heat_steps, seed);
    const uint32_t h3b = apex::heat_grid_hash(heat_w, heat_h, heat_steps, seed);
    const uint32_t h4a = apex::pendulum_hash(pend_n, pend_steps, seed);
    const uint32_t h4b = apex::pendulum_hash(pend_n, pend_steps, seed);

    if (h1a != h1b || h2a != h2b || h3a != h3b || h4a != h4b) {
        __builtin_trap();
    }

    // 2. Exercise fnv_float against raw arbitrary bit-patterns (including NaN, +/-Inf, subnormals).
    double raw_d = 0.0;
    if (size >= 20) {
        std::memcpy(&raw_d, data + 12, sizeof(double));
    }
    const uint32_t f_raw = apex::fnv_float(seed, raw_d);
    const uint32_t f_nan = apex::fnv_float(seed, std::numeric_limits<double>::quiet_NaN());
    const uint32_t f_inf = apex::fnv_float(seed, std::numeric_limits<double>::infinity());
    const uint32_t f_zero = apex::fnv_float(seed, 0.0);
    if (f_nan != f_zero || f_inf != f_zero) {
        __builtin_trap();
    }
    if (!std::isfinite(raw_d) && f_raw != f_zero) {
        __builtin_trap();
    }

    return 0;
}

#ifndef CQM_LIBFUZZER
int main() {
    // Deterministic 256-case smoke corpus (including empty, short, all-0x00, all-0xFF, NaN/Inf patterns).
    uint8_t buf[32];
    const uint8_t empty[1] = {0};
    LLVMFuzzerTestOneInput(empty, 0);

    std::memset(buf, 0x00, sizeof(buf));
    LLVMFuzzerTestOneInput(buf, sizeof(buf));

    std::memset(buf, 0xFF, sizeof(buf));
    LLVMFuzzerTestOneInput(buf, sizeof(buf));

    apex::Mulberry32 rng(0xc05a1c26u);
    for (int iter = 0; iter < 256; ++iter) {
        const size_t len = static_cast<size_t>(iter % 33);
        for (size_t i = 0; i < len; ++i) {
            buf[i] = static_cast<uint8_t>(rng.next() * 256.0);
        }
        LLVMFuzzerTestOneInput(buf, len);
    }
    std::printf("cqm_apex_fuzz standalone smoke: 259 adversarial inputs passed (0 divergence, 0 NaN leaks)\n");
    return 0;
}
#endif
