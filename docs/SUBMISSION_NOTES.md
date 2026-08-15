# Govora submission notes

Govora solves a governance trust problem: qualitative constitutional rules and public milestone evidence affect on-chain voting eligibility, treasury reservation, and finality-bound release. GenLayer validators independently review proposal compliance and independently fetch permitted public evidence. Deterministic contract code selects procedure, enforces roles, freezes voting snapshots, counts votes, reserves GEN, and applies one-time state transitions.

The v1.7.4 submission deployment is `0x006A2a32D17D84FEDfB013Cd5A6952FC55AB4b79` on Bradbury. Deployment `0x59030b61287d8447a01a7b0b43ea8b99ffb7308ef3c5e6bce3605fa7cd945ba4` is `FINALIZED / AGREE / FINISHED_WITH_RETURN`; its 21-method schema, deployed source, and finalized `get_dao` view are verified.

The showcase uses three real signing wallets: founder, Anika (builder/proposer/voter), and Minh (delegate/voter). Anika delegates to Minh before P-2 opens. The contract freezes eligibility, delegate roots, and voting power for the round. Anika then revokes for future rounds, while Minh's already-snapshotted vote still carries weight two; the founder casts the third vote.

P-1 demonstrates that validator review can require remediation. P-2 is the staged replacement and creates two proposal-specific `0.001 GEN` obligations from a deliberately small `0.003 GEN` treasury. O-1 demonstrates substantive web consensus: the beneficiary supplies evidence, leader execution must return an exact source substring, and validators independently refetch and derive `outcome` plus `criterion_result`. The first stored result is truthfully shown as `NEEDS_EVIDENCE / INSUFFICIENT`; an official raw GenLayer source is queued for a new claim in the next session. The frontend renders contract fields verbatim and never expands PASS/FAIL into invented prose. No successful second evaluation or release is claimed yet.

The evidence transaction is `0x029253d3d56d88d6e094ab14a3de8c7072572d83d9774334d35dfeab5ee5ae92`. Govora does not enable release until that receipt is finalized. A release records `RELEASE_COMMITTED_ON_FINALIZATION` and emits an external EOA transfer that executes with parent finality; the UI reports the real parent receipt and does not invent a child transaction.

Current limitations:

- One deployed contract represents one DAO; a factory is roadmap work.
- Founder closes voting explicitly; voting windows are not time-enforced.
- Reputation storage is visible but automatic scoring is inactive.
- The production bundle currently emits a non-failing chunk-size warning and can be code-split in a later performance milestone.

Exact addresses, receipts, lifecycle status, budget, and superseded deployment history are in `deployments/bradbury.json`. The repository contains all source and documentation; private signing keys remain only in ignored local environment files.
