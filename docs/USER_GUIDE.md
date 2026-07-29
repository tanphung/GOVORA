# User guide

1. Build with `npm run build`, serve `dist/`, and open the configured client. Confirm **Settings** shows Bradbury chain `4221` and contract `0x9e96022Fe428C3783135902029ED019a59e542EC`.
2. Connect a GenLayer-compatible wallet. If it is on another chain, the next write requests Bradbury. Never paste a private key into the browser.
3. Inspect **Constitution** and its version. The policy table shows the only quorum, approval, and round templates an AI review may select.
4. In **Proposals**, create an on-chain draft with title, description, action, recipient, attoGEN amount, and milestone count. The wallet must hold a role containing `PROPOSER`.
5. Submit the draft for constitutional review. Wait for the real receipt, then read the consensus decision, category, rationale, blocking issues, and bounded procedure before opening voting.
6. Cast FOR, AGAINST, or ABSTAIN. Delegators must revoke an outgoing delegation before direct voting. The founder closes a round; a constitution amendment requires two successful rounds.
7. Execute a passed grant. GEN moves into `reserved`, not `released`, and one obligation is created for each milestone.
8. The designated beneficiary claims a milestone in **Obligations** using an approved public GitHub, GenLayer docs, or Bradbury explorer URL. Run evaluation and verify `COMPLETED_PENDING_FINALIZATION`.
9. Wait for the evaluation transaction to finalize before the founder initiates release. Then inspect the triggered child transaction; a parent receipt alone is not proof of payment.
10. Use **Activity** and the explorer for the audit trail. Validator addresses, votes, models, appeals, or per-validator details are shown only when the actual receipt exposes them.

The current showcase intentionally stops before evidence claims or payouts. This keeps the reviewer flow safe and prevents seed automation from asserting that undeveloped work was delivered.
