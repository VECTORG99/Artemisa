# ADR-0010: Separate the blocking production npm audit from the advisory full-tree audit

## Status

Proposed

## Context

- The `security` job in `.github/workflows/ci.yml` already applies two different audit policies to the workspace dependency tree. Issue [#796](https://github.com/VECTORG99/Artemisa/issues/796) asks to record that decision outside the workflow comments.
- Critical findings have affected both runtime dependencies and test tooling (see issues [#776](https://github.com/VECTORG99/Artemisa/issues/776) and [#707](https://github.com/VECTORG99/Artemisa/issues/707)). Blocking every build on development-only advisories that cannot immediately be remediated creates persistent red CI, making the signal less useful.
- The project must still be able to identify critical production-tree findings and keep development-tree findings visible. Separating the gates does not mean development or build-time dependencies are risk-free.

## Decision

- The existing blocking step runs `npm audit --omit=dev --audit-level=critical` against the production dependency tree. A zero exit status succeeds; a nonzero result not recognized by the workflow's registry/network-error heuristic fails the step immediately.
- The blocking step makes at most three attempts on recognized registry/network errors, waiting ten seconds between attempts. Exhausting these retries emits an `npm audit skipped` warning and exits successfully: the audit was **not evaluated**, and needs manual review. It does not establish that the tree is free of critical findings.
- The following informational step runs `npm audit --audit-level=critical` on the full dependency tree, prints the output, and warns on a nonzero exit without blocking CI. This retains visibility into development tooling advisories while the separate production gate remains blocking.
- Keep the existing `Update npm` step before auditing: the legacy quick-audit endpoint is no longer usable by older npm clients. The workflow upgrades npm to `npm@latest` before the checks; this ADR documents that behavior rather than changing or pinning it.
- The audit steps and their thresholds remain owned by `.github/workflows/ci.yml`. Changes to either command or its blocking behavior must be accompanied by a review of this record.

## Alternatives Considered

- Block on `npm audit` across the entire tree: rejected because development-only findings can make all CI runs fail continuously while an upgrade of the toolchain is pending.
- Block at severity `high`: not selected by the current workflow. High-severity findings remain visible for triage; the threshold that fails the production audit is `critical`.
- Remove the audit entirely or make every finding non-blocking: rejected because the runtime dependency tree requires a meaningful blocking gate.

## Consequences

- Critical production findings that return a nonzero result unrelated to recognized registry errors block CI; development-only findings remain visible in logs but do not themselves fail the audit job.
- Development dependencies can still affect build artifacts, CI, or the supply chain. Their advisories require triage and follow-up rather than an assumption that being omitted from the production tree makes them harmless. Issue [#777](https://github.com/VECTORG99/Artemisa/issues/777) tracks the test-tooling migration.
- A green CI run after exhausted registry retries means the check was skipped, not that the audit passed. Review the warning and repeat the production audit manually when the registry is available.
- The retry classification is based on the command's output; it is not a structured guarantee that only transient errors can match. Changes to npm output or registry behavior may invalidate the heuristic.

## Revisit Conditions

- The test-tooling migration in #777 is complete and the full tree is clean: reconsider whether the informational and blocking steps should remain separate.
- Registry/network failure classification becomes more reliable, or a skipped audit is no longer tolerable for release confidence: reconsider the retry-exhaustion policy.
- Severity thresholds, workspace dependency boundaries, or the accepted-risk process change: review the blocking scope and how development/production findings are tracked rather than modifying the CI command without updating this record.
