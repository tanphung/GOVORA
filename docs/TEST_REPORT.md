# Test report — 2026-07-29

| Category | Command | Result |
|---|---|---|
| GenVM lint + semantic validation | `genvm-lint check contracts/govora.py --json` | PASS; 3 checks, 20 ABI methods |
| Direct contract tests | `pytest tests/direct/ -v` | PASS; 12 passed |
| Frontend tests | `npm test` | PASS; 7 passed across config and receipt lifecycle classification |
| Frontend production build | `npm run build` | PASS |
| Bradbury deploy/read | `deploy`, `schema`, `code`, `call get_dao` | PASS; deployment `FINALIZED / FINISHED_WITH_RETURN` |
| Bradbury P-1 lifecycle | seed script + live reads | PASS; finalized review, open, vote, close, execute |
| Bradbury P-2 milestone lifecycle | seed script | IN PROGRESS; prior review rounds were undetermined |
| Post-deployment smoke | `node scripts/smoke-bradbury.mjs` | BLOCKED until P-2 creates O-1/O-2 |
| Integration / simulator | `gltest ... --network studionet` | NOT RUN; no Studio service was available |

The direct suite covers founder initialization, invalid constructor fields, authorization failure, malformed addresses, unsupported proposal types, unfunded milestones, duplicate voting, delegation cycles, delegated weight, quorum, supermajority, two-round constitutional voting, treasury over-reservation, per-milestone tranche creation, beneficiary and evidence URL gates, duplicate claims, and double-execution prevention.

Bradbury exposed and drove four remediations that direct mode could not fully reproduce:

1. CLI address-shaped strings were coerced into `Address` calldata; the seeder now uses GenLayerJS.
2. A bound helper captured storage inside nondeterministic execution; review validation is now memory-only.
3. A multi-milestone grant originally created one aggregate obligation; it now creates one tranche per milestone.
4. Exact comparison of independent LLM JSON caused repeated undetermined outcomes; review now uses the official comparative Equivalence Principle with exact material-field criteria.

The v1.4 P-1 comparative receipt is `ACCEPTED / AGREE / FINISHED_WITH_RETURN`. Failed and undetermined receipts were retained in the deployment record rather than hidden.

The maximum observed balance drawdown across all Bradbury deployments, failed-path tests, seed fees, and `0.04 GEN` total showcase principal was approximately `0.0831094382859333 GEN`, below the user’s `0.2 GEN` ceiling. Later fee finalization refunds increased the wallet above its pre-work balance; the report preserves the maximum drawdown rather than presenting refunds as negative spending.

`npm audit --omit=dev` reports 7 high-severity advisories in the current `genlayer-js` transitive ESLint/minimatch chain. npm reports no direct fix through the SDK dependency path. These lint packages are not executed by the browser bundle; the upstream SDK should be updated when a fixed release is available.

The Windows direct harness includes a repository-local workaround for `gltest 0.29.2` unlinking an open temporary file. It does not alter contract or consensus behavior.
