# Reviewer demo script

1. Open **Overview**. Confirm the contract link targets `0x820B8a56Da5481B9e024D02391af86129F07a64B`, metrics show 3 members, 2 proposals, and 24 contract events, and the receipt rail fetches Bradbury lifecycle/execution live.
2. Open **Members**. Show founder, Anika, and Minh as three real on-chain addresses. In **Activity**, show Anika's delegation to Minh and Minh's weight-two votes.
3. Open **Constitution**. Explain that contract code—not the model—routes proposal type/amount into one of five bounded procedures.
4. Open **Proposals**. Show P-1 executed with 3 votes and P-2 obligations-active with 3 votes. Expand the validator panels and compare their rationale directly with `get_proposal` or the linked receipts.
5. In P-2, show two proposal-specific milestone criteria and two `0.002 GEN` tranches. The treasury is only `0.006 GEN`, of which `0.004 GEN` is reserved.
6. Open **Obligations**. Show O-1's official raw evidence URL and stored `COMPLETED / PASS`, extracted fact, and rationale. Explain that the UI creates none of this prose.
7. Open **Activity**. Show the earlier `O-1 NEEDS_EVIDENCE` event followed by the remediated `O-1 COMPLETED` event. Open both real evaluation receipts.
8. Point out the two-stage settlement: the evaluation finalized, then the release parent became `ACCEPTED / FINISHED_WITH_RETURN`. The obligation remains `RELEASE_PENDING_CHILD_TX`, so no completed payment is claimed yet.
