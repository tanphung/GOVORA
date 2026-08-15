# Govora product specification

Govora is an AI-native DAO operating system: communities write a constitution, then use it to route proposals before voting and to verify post-vote obligations after voting. The human DAO controls membership, voting, treasury arithmetic, and execution authority. GenLayer decides only questions requiring shared interpretation of language or public evidence.

## Users

- **Founder / constitution steward:** deploys the DAO, registers members, opens and closes voting, and initiates an eligible release.
- **Proposer:** authors a proposal whose text is treated as untrusted input until constitutional review succeeds.
- **Voter / delegate:** votes directly or contributes deterministic weight through delegation, but never both for the same active delegation.
- **Treasury steward:** monitors deposited, reserved, released, and available GEN.
- **Beneficiary:** claims a specific milestone using an allow-listed public evidence URL.
- **Reviewer:** inspects state, consensus output, receipts, and explorer evidence without trusting Govora’s frontend.

## State model

`DRAFT → CONSTITUTION_COMPLIANT | NEEDS_REVISION → VOTING_ACTIVE → PASSED | REJECTED → EXECUTED | OBLIGATIONS_ACTIVE` is the proposal path. A grant creates `PENDING → CLAIMED → COMPLETED_PENDING_FINALIZATION | NEEDS_EVIDENCE | BREACHED`; after the evaluation transaction finalizes, release becomes `RELEASE_COMMITTED_ON_FINALIZATION` and the external EOA transfer is bound to the release parent finality.

The bounded procedures are Standard, Large Treasury, Constitution Amendment, Emergency, and Membership/Role. Contract code selects the template deterministically from proposal type and amount. Each template contains deterministic quorum, threshold, and round-count policy; the model cannot select or mint a rule.

## User workflows

Founders deploy one DAO contract with a constitution. Members create drafts and submit them for constitutional review. A compliant proposal exposes its category, cited-clause string, obligation requirement, and leader rationale before voting. The founder opens/closes the voting window. Eligibility, delegate root, and voting power are frozen per round, so a later revoke affects future rounds without rewriting the active snapshot. A passed grant reserves GEN; the beneficiary claims using an allow-listed stable URL, GenLayer independently assesses evidence, and the founder releases only after the evaluation receipt finalizes.

## Governance and product decisions

- Natural-language review decides constitutional compliance and returns source-backed explanation; deterministic code owns category routing, thresholds, round count, authorization, balances, and state transitions.
- A large treasury action cannot receive weaker rules merely because a model phrases its answer differently.
- Every grant milestone becomes a separate tranche so one completed deliverable cannot release the entire grant.
- The multi-wallet seed claims a narrowly scoped research milestone against official GenLayer documentation and never releases GEN before evaluation finality.
- Accepted execution is useful for live UX, but the UI labels it as awaiting finality. The parent release receipt remains the authoritative lifecycle record for the finality-bound EOA transfer.
- The submission is deliberately one deployed DAO instance. A factory and mutable constitution execution require a separately tested multi-contract release rather than an unverified late addition.
