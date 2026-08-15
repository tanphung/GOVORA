# Govora build log

## 2026-08-16 - v1.7.4 submission hardening

- Added immutable per-round voter eligibility, delegate-root, and voting-power snapshots plus long-chain cycle detection.
- Separated consensus decision fields from leader narrative fields in contract output, frontend labels, and documentation.
- Added source-backed `evidence_excerpt`; leader execution rejects excerpts absent from the fetched page and validators independently refetch and derive the material outcome/result.
- Corrected settlement semantics to `RELEASE_COMMITTED_ON_FINALIZATION` with a finality-bound external EOA transfer reported through the parent receipt.
- Deployed v1.7.4 to `0x006A2a32D17D84FEDfB013Cd5A6952FC55AB4b79`; deployment `0x59030b61287d8447a01a7b0b43ea8b99ffb7308ef3c5e6bce3605fa7cd945ba4` is `FINALIZED / AGREE / FINISHED_WITH_RETURN`, with schema, source, and `get_dao` verified.
- Seeded three real wallets, a revoke-after-snapshot vote proving weight two, two constitutional reviews, and two `0.001 GEN` obligations from a `0.003 GEN` treasury.
- O-1 evaluation `0x029253d3d56d88d6e094ab14a3de8c7072572d83d9774334d35dfeab5ee5ae92` executed as `ACCEPTED / AGREE / FINISHED_WITH_RETURN`, while the contract verdict itself was `NEEDS_EVIDENCE / INSUFFICIENT`. The official raw GenLayer source was identified for remediation, but no second evaluation or release was submitted before this safe stop.
- Passed GenVM lint (3 checks, 21 methods), 17 direct tests, 7 frontend tests, production build, and the StudioNet constitutional integration test. The full StudioNet evidence test encountered a prolonged network wait and was stopped without being reported as passed; Bradbury evidence execution is the authoritative live test.

## 2026-08-12 - v1.6 multi-wallet evidence showcase

- Added proposal-specific milestone criteria and semantic verdict-pair validation.
- Rebuilt the frontend around live contract state, an auto-refreshing Bradbury receipt rail, multi-wallet identity views, and finality-gated release controls.
- Deployed v1.6 to `0x820B8a56Da5481B9e024D02391af86129F07a64B`; deployment `0xd1ee8d0a0244aded330633e985a589ffd030d6bdeb7eb37c67b50278ab90c3c3` is finalized with successful execution.
- Created and minimally funded two additional ignored demo signers. Three real wallets added members, delegated, proposed, reviewed, and voted on Bradbury.
- O-1 first returned `NEEDS_EVIDENCE / INSUFFICIENT`, then returned `COMPLETED / PASS` after remediation to the official raw GenLayer docs. The evaluation finalized; release is accepted and remains `RELEASE_PENDING_CHILD_TX` until the payout child finalizes.
- Passed lint (3/3), direct tests (14/14), frontend tests (7/7), production build, browser audit, and live smoke.

## 2026-08-11

- Reproduced the v1.4 P-2 review disagreement and retained its receipts as remediation evidence.
- Moved proposal category and obligation routing into deterministic contract logic.
- Replaced broad comparative review consensus with `run_nondet_unsafe`: validators independently re-run the constitutional review and compare the material decision.
- Added deterministic routing coverage; GenVM lint passes, 13 direct tests pass, 7 frontend tests pass, and the production build passes.
- Deployed v1.5 with `node scripts/deploy-bradbury.mjs` to `0x445BaC61B9F4aC611df2B5B2F7F0CcDe46C47940`.
- Deployment `0x181c16f8d0f411daa9ebbf0a22b53f8799e45be890b1bfa796220a116f487d2f` is `ACCEPTED / AGREE / FINISHED_WITH_RETURN`; schema, source, and `get_dao` are verified.
- Seeded four members, executed P-1, and executed P-2 into two pending `0.005 GEN` obligations. Both review receipts are `AGREE / FINISHED_WITH_RETURN`.
- Passed final live smoke with `0.02 GEN` deposited and `0.01 GEN` reserved. Current observed outflow is about `0.0608 GEN`; maximum historical drawdown remains about `0.0831 GEN`, below the `0.2 GEN` ceiling.

## 2026-07-29 to 2026-07-30

### Product and contract decisions

- Chose a single-DAO Intelligent Contract so membership, voting, treasury, obligations, and audit history share one ordered state.
- Kept AI authority narrow: validators route proposals into five precommitted procedures and assess public evidence; deterministic code owns authorization, thresholds, balances, and state changes.
- Replaced exact free-form LLM equality with the official comparative Equivalence Principle after Bradbury produced repeated undetermined outcomes.
- Split every grant into one exact tranche per milestone.
- Kept automated showcase seeding below `0.2 GEN` and intentionally stopped before evidence claims or payouts.

### Verification commands

```powershell
genvm-lint check contracts/govora.py --json
pytest tests/direct/ -v
npm test
npm run build
node scripts/check-bradbury.mjs
node scripts/smoke-bradbury.mjs
```

Latest local results: GenVM lint 3/3; 12 direct tests; 7 frontend tests; TypeScript and Vite production build pass. Studio consensus integration was not run because no Studio service or deterministic validator fixture was available.

### Historical v1.4 submission candidate

```powershell
genlayer deploy --contract contracts/govora.py --fee-value 50000000000000000 --args 'Govora Showcase' 'GOV' 'A public Bradbury DAO demonstrating constitution-driven accountable execution.' 'Govora Showcase Constitution v1. Large grants must use staged payments and independently verifiable public evidence. Constitution amendments require a supermajority and two voting rounds. Emergency powers are narrowly scoped and expire. Public deliverables must remain accessible.'
```

- Network: `testnet-bradbury`, chain ID `4221`
- Deployer: `0xe78def025ce53c9b46ac56cf19f720391119fa5b`
- Contract: `0x9e96022Fe428C3783135902029ED019a59e542EC`
- Deployment transaction: `0xbd414bf797ff6095a3122fe06926b0f38f11bbf2e381c9600f76f2681fab6fc5`
- Deployment result: `FINALIZED / FINISHED_WITH_RETURN`
- P-1 review: `0xe8bc7afb775eba0d62a3bbe30aea6d758eded8a9332d82b0e2cd35c3c8531622`
- P-1 review result: `FINALIZED / AGREE / FINISHED_WITH_RETURN`

Schema, deployed source, and `get_dao` were verified for this candidate. It was later superseded by the v1.5 deployment recorded above; `deployments/bradbury.json` is authoritative.

### Bradbury remediations

1. Replaced CLI writes for address-shaped string ABI arguments with GenLayerJS.
2. Removed storage capture from nondeterministic callbacks.
3. Created one obligation per milestone instead of one aggregate record.
4. Used comparative consensus for material review fields.
5. Added nonce-aware gateway retry protection after observing an EVM revert following nonce advancement.
6. Added duplicate-review protection that reads the recorded in-flight receipt before any retry.
