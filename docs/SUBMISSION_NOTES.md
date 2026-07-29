# Govora submission notes

Govora gives a DAO a constitution that governs. GenLayer validators decide whether a proposal complies with the constitution and whether its bounded routing result is materially equivalent; deterministic code then enforces roles, vote weights, quorum, thresholds, rounds, reserves, and one-time execution. Approved grants survive the vote as independently releasable milestone obligations, and validators must inspect permitted public evidence before a release can proceed.

The trust problem is the gap between a successful DAO vote and accountable execution. Conventional governance software can count votes but cannot reliably interpret qualitative constitutional clauses or verify whether public work was actually delivered. Govora puts those two subjective decisions inside GenLayer consensus rather than trusting a backend AI operator.

The submission deployment is `0x9e96022Fe428C3783135902029ED019a59e542EC` on Bradbury. Its deployment and P-1 review are finalized with successful execution; schema, source, and basic reads succeed. The public showcase contains four role-bearing members, a funded `0.02 GEN` treasury, and P-1 with a finalized comparative AI review and completed governance lifecycle. P-2 is a two-milestone grant whose prior review rounds were undetermined; after passage it creates two `0.005 GEN` obligations.

Govora differs from a proposal summarizer because AI output changes enforceable state. Compared with GovernAI-style proposal analysis, Govora continues through deterministic voting policy, treasury reservation, milestone obligations, public-evidence adjudication, and child-transfer verification. It differs from a generic DAO factory because the product’s center is constitution-to-procedure routing and post-vote obligation enforcement. It differs from off-chain “AI governance” tools because validator consensus, receipt metadata, and failure states are public and no individual validator prose is fabricated.

Current limitations are explicit:

- The deployed contract is a single-DAO operating instance; a multi-DAO factory is roadmap work.
- Voting periods are not time-enforced in this version; founder close is explicit.
- Delegation weight is evaluated at voting time rather than from a separately persisted snapshot.
- Reputation storage and UI are present, but automatic scoring rules are not yet activated.
- The local `.env` exposes one signing key, so Bradbury writes use one founder signer; distinct-sender authorization and delegation cases are exercised with separate accounts in direct mode.
- P-2 review consensus, obligation creation, and the final live smoke still need verification.
- No frontend hosting credential was available; the verified production artifact is `dist/`.

The credible roadmap is a factory that deploys this reviewed single-DAO implementation, proposal-approved constitution version upgrades, persistent vote snapshots, automatic reputation rules derived only from finalized activity, and a receipt callback or keeper that reconciles child transfers on-chain.

**NOT FULLY VERIFIED — P-2 obligation creation and final live smoke remain in progress.**
