# User guide

1. Build with `npm run build`, serve `dist/`, and confirm the header links Bradbury chain `4221` and contract `0x820B8a56Da5481B9e024D02391af86129F07a64B`.
2. Connect a GenLayer-compatible wallet. If it is on another chain, the next write requests Bradbury. Never paste a private key into the browser.
3. Inspect **Constitution** and its version. The policy table shows templates selected deterministically by contract code.
4. In **Proposals**, create an on-chain draft with title, description, action, recipient, amount, milestone count, and exactly one falsifiable evidence criterion per milestone.
5. Submit the draft for constitutional review. Wait for the real receipt, then read the consensus decision, category, rationale, blocking issues, and bounded procedure before opening voting.
6. Cast FOR, AGAINST, or ABSTAIN. Delegators must revoke an outgoing delegation before direct voting. The founder closes a round; a constitution amendment requires two successful rounds.
7. Execute a passed grant. GEN moves into `reserved`, not `released`, and one obligation is created for each milestone.
8. The designated beneficiary claims a milestone in **Obligations** using an approved public GitHub, GenLayer docs, or Bradbury explorer URL. Run evaluation and verify `COMPLETED_PENDING_FINALIZATION`.
9. Wait for the evaluation transaction to finalize before the founder initiates release. Then inspect the triggered child transaction; a parent receipt alone is not proof of payment.
10. Use **Activity** and the explorer for the audit trail. Validator addresses, votes, models, appeals, or per-validator details are shown only when the actual receipt exposes them.

The showcase includes an initial insufficient O-1 evidence result and a successful re-evaluation against official raw GenLayer documentation. That evaluation has finalized; its release parent is accepted, while the child transfer remains pending and the UI does not report the tranche as paid.
