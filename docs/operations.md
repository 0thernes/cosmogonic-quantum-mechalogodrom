# Operations, Backup & Archival Runbook

This document covers local operation, static deployment, mirror management, and offline `git bundle` archival for **Cosmogonic Quantum Mechalogodrom (CQM)**.

## 1. Local Development & Production Server

```sh
# Install exact locked dependencies
bun install --frozen-lockfile

# Start hot-reloading development server on http://localhost:3000
bun dev

# Start production server without hot-reload
bun start

# Build static production assets into dist/ and GitHub Pages artifact into site/
bun run build
bun run pages
```

## 2. Health & Telemetry Endpoints (`server.ts`)

- `GET /api/health` — Returns JSON status `{ ok: true, version: "0.23.0" }` derived from [package.json](../package.json).
- `GET /api/audit` — Returns the bounded in-memory audit ring buffer for HTMX polling.

## 3. Offline Archival (`git bundle`) & Mirror Push

To create a self-contained, single-file cryptographic archive of the entire repository history (including `main` and all release tags) for offline preservation or Software Heritage / Zenodo deposition:

```sh
# Create a complete offline git bundle
git bundle create cqm-full-archive.bundle --all

# Verify bundle integrity
git bundle verify cqm-full-archive.bundle

# Clone from the offline bundle on an air-gapped machine
git clone cqm-full-archive.bundle cosmogonic-quantum-mechalogodrom
```

To push to a secondary mirror remote:

```sh
git remote add mirror <mirror-git-url>
git push mirror main --tags
```
