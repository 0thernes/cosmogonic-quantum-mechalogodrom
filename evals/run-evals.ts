#!/usr/bin/env bun
/**
 * Deterministic Evaluation Runner (`evals/run-evals.ts`)
 *
 * Executes the core capability-law, read-only Copilot sandbox safety, and boundary-safety
 * evaluation suites and prints a concise summary exit code.
 *
 * Run: `bun evals/run-evals.ts`
 */
const suites = [
  'tests/cqm-capability-law.test.ts',
  'tests/capability-authority.test.ts',
  'tests/ai-sandbox.test.ts',
  'tests/copilot.test.ts',
  'tests/hardening-cycle1-boundaries.test.ts',
  'tests/catalytic-register.test.ts',
];

const proc = Bun.spawnSync(['bun', 'test', ...suites], {
  cwd: process.cwd(),
  stdout: 'inherit',
  stderr: 'inherit',
});

process.exit(proc.exitCode ?? 1);
