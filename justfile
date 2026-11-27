# Cosmogonic Quantum Mechalogodrom — Canonical Task Runner (justfile)

set shell := ["bash", "-cu"]
set windows-shell := ["pwsh.exe", "-NoLogo", "-NoProfile", "-Command"]

default:
    @just --list

setup:
    bun install --frozen-lockfile

build:
    bun run build:zig
    bun run build

test:
    zig test zig/src/root.zig
    bun test

lint:
    bun run typecheck
    bun run lint

fmt:
    bun run format

audit:
    pwsh -NoProfile -File scripts/Audit-Repo.ps1 -Path .

clean:
    rm -rf dist site coverage

reproduce:
    bun install --frozen-lockfile
    zig test zig/src/root.zig
    bun run check

release:
    bun run check
    bun run pages
    bun run sbom > sbom.cdx.json
