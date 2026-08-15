# User guide

1. Build with `npm run build`, serve `dist/`, and confirm the header links Bradbury chain `4221` and contract `0x006A2a32D17D84FEDfB013Cd5A6952FC55AB4b79`.
2. Connect a GenLayer-compatible wallet. If it is on another chain, the next write requests Bradbury. Never paste a private key into the browser.
3. Inspect **Constitution** and its version. The policy table shows templates selected deterministically by contract code.
4. In **Proposals**, create an on-chain draft with title, description, action, recipient, amount, milestone count, and exactly one falsifiable evidence criterion per milestone.
5. Submit the draft for constitutional review. Wait for the real receipt, then read the consensus decision, category, rationale, blocking issues, and bounded procedure before opening voting.
6. Cast FOR, AGAINST, or ABSTAIN. Each round freezes voter eligibility, delegate roots, and voting power. Revoking after opening affects only future rounds. The founder closes a round; a constitution amendment requires two successful rounds.
7. Execute a passed grant. GEN moves into `reserved`, not `released`, and one obligation is created for each milestone.
8. The designated beneficiary claims a milestone in **Obligations** using an approved public GitHub, GenLayer docs, or Bradbury explorer URL. Run evaluation and verify `COMPLETED_PENDING_FINALIZATION`.
9. Wait for the evaluation transaction to finalize before the founder initiates release. Inspect the release parent lifecycle and execution result; Govora does not fabricate a separate child transaction for the finality-bound EOA transfer.
10. Use **Activity** and the explorer for the audit trail. Validator addresses, votes, models, appeals, or per-validator details are shown only when the actual receipt exposes them.

The v1.7.4 showcase uses official GenLayer documentation, stores a source-backed excerpt, and exposes the real evaluation and release parent receipts without frontend-authored conclusions.
