# Govora

**AI-Native DAO Operating System** — *From community decisions to accountable execution.*

Govora lets a community operate under a natural-language constitution that GenLayer validators actively enforce. AI review changes proposal state and selects a bounded governance procedure; evidence adjudication controls whether reserved milestone GEN may be released.

## The trust problem

Conventional DAO software can count votes and execute calls, but it cannot independently decide whether a proposal follows qualitative constitutional rules or whether promised public work was actually delivered. Off-chain AI does not solve that problem because one operator still controls the model and result. Govora puts those subjective decisions into GenLayer validator consensus, then lets deterministic contract code enforce only the agreed, bounded outcome.

## What is included

- A pinned-runner Intelligent Contract with roles, weighted delegation, bounded proposal routing, quorum, supermajority, multi-round voting, GEN accounting, and one independently releasable obligation per milestone.
- Comparative validator consensus for constitutional review and independent web/LLM verification for public evidence.
- A responsive React/GenLayerJS client that reads the real Bradbury deployment, renders live proposals, rules, roles, treasury, obligations, and activity, and has no mock fallback.
- Reproducible lint, direct tests, frontend tests/build, Bradbury seed/smoke scripts, threat model, validator design, deployment guide, user guide, and reviewer demo.

## Architecture

The browser client reads the public Bradbury contract directly and uses a connected wallet only for writes. The single Intelligent Contract owns membership, delegation, voting, proposal state, treasury reservation, milestone obligations, and activity history. GenLayer's Equivalence Principle performs constitutional routing; independent web/LLM evaluation handles public evidence. No backend or private API decides governance outcomes.

## Local setup and verification

Requirements are Node.js, Python with `pytest` and `genlayer-test`, GenVM lint, and the GenLayer CLI. Install the frontend packages and configure only public browser values:

```powershell
npm install
Copy-Item .env.example .env.local
```

Set `VITE_GOVORA_CONTRACT_ADDRESS` in `.env.local` to the verified Bradbury address below. Do not put a private key in `.env.local` or any `VITE_*` variable.

```powershell
genvm-lint check contracts/govora.py --json
pytest tests/direct/ -v
npm test
npm run build
node scripts/smoke-bradbury.mjs
```

The verified production build is in `dist/`.

## Bradbury deployment

- Network: `testnet-bradbury` (chain ID `4221`)
- Submission contract: `0x9e96022Fe428C3783135902029ED019a59e542EC`
- Deploy transaction: `0xbd414bf797ff6095a3122fe06926b0f38f11bbf2e381c9600f76f2681fab6fc5`
- P-1 AI review: `0xe8bc7afb775eba0d62a3bbe30aea6d758eded8a9332d82b0e2cd35c3c8531622`

Links: [contract explorer](https://explorer-bradbury.genlayer.com/address/0x9e96022Fe428C3783135902029ED019a59e542EC), [deployment receipt](https://explorer-bradbury.genlayer.com/tx/0xbd414bf797ff6095a3122fe06926b0f38f11bbf2e381c9600f76f2681fab6fc5), and [P-1 consensus receipt](https://explorer-bradbury.genlayer.com/tx/0xe8bc7afb775eba0d62a3bbe30aea6d758eded8a9332d82b0e2cd35c3c8531622).

Schema, deployed source, `get_dao`, funded treasury, four members, and executed P-1 are observable on Bradbury. The v1.4 deployment and P-1 review are finalized with successful execution. Exact lifecycle state and the audit trail of superseded remediation deployments are recorded in [deployments/bradbury.json](deployments/bradbury.json).

**NOT FULLY VERIFIED — the P-2 milestone lifecycle and final post-seed smoke still need verification.**

## Showcase data

- **P-1:** public governance handbook, reviewed by validators and executed.
- **P-2:** two-milestone onboarding grant requesting `0.01 GEN`.
- **Treasury:** `0.02 GEN` deposited; the automated seed never releases funds.
- **Members:** founder plus three role-bearing showcase members.

## Known limitations

- One deployed contract represents one DAO; a multi-DAO factory is roadmap work.
- Voting close is founder-triggered rather than time-enforced.
- Reputation records are visible but automatic scoring is not activated.
- Only one signer is available in the local `.env`; distinct-wallet authorization and delegation behavior are covered with separate direct-test accounts.
- A release is only initiated by the parent contract; the child transfer receipt must be verified separately.
- No hosting credential is available in this workspace, so `dist/` is the verified frontend artifact rather than a public frontend URL.
- Bradbury P-2 has produced undetermined validator rounds. The seed script refuses duplicate or premature review transactions and resumes only after the prior round is finalized.

## Review material

Start with [submission notes](docs/SUBMISSION_NOTES.md), [demo script](docs/DEMO_SCRIPT.md), [build log](docs/BUILD_LOG.md), [architecture](docs/ARCHITECTURE.md), [validator design](docs/VALIDATOR_DESIGN.md), [threat model](docs/THREAT_MODEL.md), [test report](docs/TEST_REPORT.md), and [deployment guide](docs/DEPLOYMENT_GUIDE.md).

MIT licensed. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).
