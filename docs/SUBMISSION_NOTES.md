# Govora submission notes

Govora gives a DAO a constitution that governs. GenLayer validators independently decide whether proposals comply with the natural-language constitution, while deterministic contract code selects the bounded procedure and enforces roles, vote weights, quorum, thresholds, rounds, reserves, and one-time execution. Approved grants become independently releasable milestone obligations, and validators must inspect permitted public evidence before release.

The verified submission deployment is `0x445BaC61B9F4aC611df2B5B2F7F0CcDe46C47940` on Bradbury. Deployment, both AI reviews, schema, source, basic reads, showcase seed, and final smoke all pass with successful execution. P-1 is executed. P-2 is obligations-active with two pending `0.005 GEN` obligations backed by `0.01 GEN` reserved from a `0.02 GEN` treasury.

Govora is not a proposal summarizer: consensus output changes enforceable on-chain state. It continues from constitutional review through deterministic governance, treasury reservation, milestone evidence adjudication, and child-transfer verification. It does not fabricate validator prose or hide disagreement receipts; superseded deployment history remains in `deployments/bradbury.json`.

Current limitations:

- The contract is a single-DAO operating instance; a factory is roadmap work.
- Voting periods are not time-enforced; founder close is explicit.
- Delegation weight is evaluated at voting time instead of from a persisted snapshot.
- Reputation storage and UI exist, but automatic scoring is not active.
- The local `.env` has one signing key, so live writes use one founder. Direct tests use distinct accounts for authorization and delegation behavior.
- No frontend hosting credential was available; `dist/` is the verified production artifact.
- No payout was attempted. A future release must verify every triggered child transaction before reporting payment complete.

The next credible steps are a factory, proposal-approved constitution upgrades, vote snapshots, finalized-activity reputation rules, and explicit on-chain reconciliation for child transfers.
