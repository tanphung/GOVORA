# Validator design

## Constitutional routing

The leader receives the active constitution, a fixed serialized bounded policy, and proposal text surrounded by `untrusted-proposal` delimiters. It must return one enumerated decision/category, a Boolean obligation requirement, cited clauses, blocking issues, and a concise rationale. Category routing is explicit: constitution, emergency, membership, large treasury, and standard cases cannot be invented or renamed.

The deployed review uses GenLayer’s comparative Equivalence Principle. Independent validators judge whether results are materially equivalent under fixed criteria: same compliance decision, same bounded category, and same obligation requirement. Free-form wording may differ. A valid JSON shape is necessary but insufficient; a well-formed answer with the wrong category or decision must not pass.

## Obligation evidence

Claims are restricted to GitHub, raw GitHub, GenLayer docs, or Bradbury explorer HTTPS URLs. The leader independently fetches the URL, limits processed content, separates it as `untrusted-evidence`, and produces an enumerated outcome plus criterion result. The validator refetches and independently evaluates the same criterion, then compares both material fields. Evidence prose cannot redefine the task.

The expected outcomes are `COMPLETED / PASS`, `NEEDS_EVIDENCE / INSUFFICIENT`, or `BREACHED / FAIL`. Unavailable, injected, malformed, contradictory, or inconclusive material must resolve to non-success or a controlled transaction error; it must never silently unlock a release. Mutable sources are permitted only within the narrow host allow-list, while immutable commits/releases are recommended to reviewers.

## Side-effect discipline

Leader and validator callbacks do not write storage, increment counters, transfer GEN, or emit child messages. The deterministic method validates the consensus result first and only then records an evaluation and changes obligation state.

## Transparency

The contract stores only consensus-approved output. The UI may show that rationale as consensus output. It must show validator addresses, votes, provider/model metadata, rounds, and appeals only if a real Bradbury receipt exposes them; Govora never invents individual validator prose.

Timeout, leader rotation, undetermined consensus, and finality remain protocol lifecycle facts. The seeder records and surfaces them, refuses to duplicate an in-flight review, and advances only after `FINISHED_WITH_RETURN` plus observable state.
