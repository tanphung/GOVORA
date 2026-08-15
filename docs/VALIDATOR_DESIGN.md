# Validator design

## Constitutional review

The contract deterministically routes proposal type and amount into `STANDARD`, `LARGE_TREASURY`, `CONSTITUTION_AMENDMENT`, `EMERGENCY`, or `MEMBERSHIP_ROLE`. It also deterministically decides whether a funded grant with milestones requires obligations. AI cannot rename or override these fields.

The leader receives the active constitution, deterministic route, and proposal text inside `untrusted-proposal` delimiters. It returns an enumerated compliance decision plus clauses, blocking issues, and rationale. Each validator independently runs the same review and accepts only when its material `decision` matches the leader; well-formed JSON alone is insufficient. Category, obligation routing, voting thresholds, and state changes remain deterministic.

## Obligation evidence

Claims are restricted to GitHub, raw GitHub, GenLayer docs, or Bradbury explorer HTTPS URLs. The leader fetches the URL, bounds the processed content, separates it as untrusted evidence, and returns an enumerated outcome and criterion result. Each validator refetches and independently evaluates the same criterion, then compares both material fields.

Expected pairs are `COMPLETED / PASS`, `NEEDS_EVIDENCE / INSUFFICIENT`, or `BREACHED / FAIL`. Unavailable, injected, malformed, contradictory, or inconclusive evidence cannot unlock release.

## Side effects and transparency

Leader and validator callbacks never write storage, increment counters, transfer GEN, or emit messages. Deterministic code records consensus output only after agreement. The UI shows receipt facts only when exposed by Bradbury and never invents individual validator reasoning. Release stays locked until the evidence transaction is finalized, and the finality-bound EOA transfer is reported from the real release parent receipt.
