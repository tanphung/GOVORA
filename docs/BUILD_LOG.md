# Govora build log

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

### Submission deployment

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

Schema, deployed source, `get_dao`, and the frontend address were verified after deployment. The machine-readable record in `deployments/bradbury.json` is authoritative for the latest P-2 and smoke-test state.

### Bradbury remediations

1. Replaced CLI writes for address-shaped string ABI arguments with GenLayerJS.
2. Removed storage capture from nondeterministic callbacks.
3. Created one obligation per milestone instead of one aggregate record.
4. Used comparative consensus for material review fields.
5. Added nonce-aware gateway retry protection after observing an EVM revert following nonce advancement.
6. Added duplicate-review protection that reads the recorded in-flight receipt before any retry.
