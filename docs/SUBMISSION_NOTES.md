# Govora submission notes

Govora solves a governance trust problem: qualitative constitutional rules and public milestone evidence can affect on-chain voting eligibility, treasury reservation, and eventual payout. GenLayer validators independently decide constitutional compliance and fetch permitted public evidence. Deterministic contract code selects procedure, enforces roles and delegation, counts votes, reserves GEN, and applies one-time state transitions.

The v1.6 submission deployment is `0x820B8a56Da5481B9e024D02391af86129F07a64B` on Bradbury. Deployment `0xd1ee8d0a0244aded330633e985a589ffd030d6bdeb7eb37c67b50278ab90c3c3` is finalized with successful execution; schema, source, views, frontend build, and live smoke are verified.

The showcase uses three real signing wallets: founder, Anika (builder/proposer), and Minh (delegate/voter). Anika delegates to Minh, who casts weight-two votes; the founder casts the third vote. P-1 is executed. P-2 reserves `0.004 GEN` as two proposal-specific `0.002 GEN` obligations from a deliberately small `0.006 GEN` treasury.

O-1 demonstrates substantive web consensus. The first fetched page produced `NEEDS_EVIDENCE / INSUFFICIENT`. Anika replaced it with the official raw GenLayer documentation; the independent re-evaluation produced `COMPLETED / PASS`, an extracted fact, and rationale stored by the contract. The frontend renders those exact fields and receipt lifecycle. After that evaluation finalized, the founder submitted the release. Its parent is accepted and the contract reports `RELEASE_PENDING_CHILD_TX`; no completed payout is claimed until the child transfer finalizes.

Current limitations:

- One deployed contract represents one DAO; a factory is roadmap work.
- Founder closes voting explicitly; voting windows are not time-enforced.
- Delegation weight is evaluated at vote time rather than snapshotted.
- Reputation storage is visible but automatic scoring is inactive.
- No public frontend hosting credential or git remote is configured; `dist/` is the verified frontend artifact and the complete repository is required for submission.
- A future release must reconcile final child-transfer success on-chain before calling an obligation fully paid.

Exact addresses, receipts, lifecycle status, budget, and remediation history are in `deployments/bradbury.json`.
