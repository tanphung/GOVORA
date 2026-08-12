# Test report - 2026-08-12

| Category | Command | Result |
|---|---|---|
| GenVM lint + ABI validation | `genvm-lint check contracts/govora.py --json` | PASS; 3 checks, 20 ABI methods |
| Direct contract tests | `pytest tests/direct/ -q` | PASS; 14 passed |
| Frontend tests | `npm test -- --run` | PASS; 7 passed in 2 files |
| Production build | `npm run build` | PASS; TypeScript + Vite |
| Live Bradbury smoke | `node scripts/smoke-bradbury.mjs` | PASS; schema, source, state, 5 representative receipts |
| Browser audit | production preview + live Bradbury reads | PASS; responsive evidence-first UI, live receipt rail, no synthetic validator text |
| Studionet integration | `gltest ... --network studionet` | NOT RUN; repository has no integration fixture; live Bradbury consensus receipts are verified instead |

The direct suite covers constructor/input guards, authorization, deterministic category routing, proposal-specific milestone criteria, semantic outcome/result pairing, delegation cycles and vote weight, quorum, supermajority, multi-round voting, reservation limits, exact tranches, beneficiary/evidence gates, duplicate claims, and one-time execution.

Live state confirms three signing wallets, Anika-to-Minh delegation, weight-two delegate votes, two compliant reviews, P-1 executed, P-2 obligations-active, two exact `0.002 GEN` tranches, `0.006 GEN` deposited, and `0.004 GEN` reserved.

O-1 produced two real web adjudications. The initial page render lacked the required Bradbury line, so validators stored `NEEDS_EVIDENCE / INSUFFICIENT`. The remediated raw official source contains the Bradbury faucet row; validators stored `COMPLETED / PASS`, extracted fact, and rationale. The frontend renders these contract fields verbatim. The successful evaluation receipt remains accepted, so the UI locks release and there is no child payment transaction.

Total observed founder outflow remained below the user-approved `0.2 GEN` ceiling; the last recorded value was approximately `0.09781 GEN`. The Vite build emits a non-failing bundle-size warning above 500 kB.
