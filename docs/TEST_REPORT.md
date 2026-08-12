# Test report - 2026-08-11

| Category | Command | Result |
|---|---|---|
| GenVM lint + semantic validation | `genvm-lint check contracts/govora.py --json` | PASS; 3 checks, 20 ABI methods |
| Direct contract tests | `pytest tests/direct/ -v` | PASS; 13 passed |
| Frontend tests | `npm test` | PASS; 7 passed in 2 files |
| Frontend production build | `npm run build` | PASS; TypeScript and Vite build |
| Frontend provenance browser audit | production preview + live Bradbury reads | PASS; exact P-1/P-2 rationale, two real receipt links, no console errors, no synthetic evidence verdict |
| Bradbury deploy/read | deploy script, `schema`, `call get_dao` | PASS; `ACCEPTED / AGREE / FINISHED_WITH_RETURN` |
| Bradbury P-1 lifecycle | budgeted seed + live reads | PASS; reviewed, voted, closed, executed |
| Bradbury P-2 lifecycle | budgeted seed + live reads | PASS; reviewed, voted, executed into O-1/O-2 |
| Post-deployment smoke | `node scripts/smoke-bradbury.mjs` | PASS |
| Integration / simulator | `gltest ... --network studionet` | NOT RUN; no integration directory or reachable Studio fixture |

The direct suite covers initialization, constructor guards, founder authorization, addresses, proposal inputs, deterministic review routing, duplicate voting, delegation cycles and weight, quorum, supermajority, two-round voting, treasury over-reservation, exact milestone tranches, beneficiary/evidence gates, duplicate claims, and double execution prevention.

Bradbury v1.4 showed that broad comparison of AI-generated review fields could disagree even when the leader decision was sensible. In v1.5, category and obligation routing are deterministic; each validator independently re-runs the constitutional decision and compares the material `decision` field. Both live v1.5 reviews reached `AGREE / FINISHED_WITH_RETURN` and produced observable state.

Smoke assertions confirmed four members, two proposals, executed P-1, obligations-active P-2, O-1/O-2 at `0.005 GEN` each, `0.02 GEN` deposited, and `0.01 GEN` reserved. No evidence claim or payout was automated, so there is no child payment transaction to report.

The frontend provenance audit verified that both displayed proposal rationales exactly match the strings returned by Bradbury contract state. The obligation page currently has no evaluation in state and therefore displays no PASS/FAIL or generated conclusion. When an evaluation exists, the renderer shows the complete stored outcome, criterion result, extracted fact, and rationale without synthesizing text.

The latest balance was `23.52291629112162675 GEN` versus the original `23.5836883742621065 GEN`, a current observed outflow of `0.06077208314047975 GEN`. The maximum historical drawdown remains `0.0831094382859333 GEN`, below the `0.2 GEN` ceiling.

`npm run build` reports a non-failing warning for a JavaScript chunk above 500 kB. It does not affect correctness. Studio consensus integration is represented by live Bradbury receipts rather than a simulated run.
