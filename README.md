# Govora

**AI-Native DAO Operating System** - from community decisions to accountable execution.

Govora lets a community operate under a natural-language constitution that GenLayer validators enforce. AI consensus decides constitutional compliance and public-evidence outcomes; deterministic contract code owns category routing, voting rules, treasury accounting, milestone obligations, authorization, and one-time state transitions.

## Why GenLayer

Conventional DAO software can count votes but cannot independently decide whether a proposal follows qualitative constitutional rules or whether promised public work was delivered. An off-chain AI still leaves one operator in control. Govora places those subjective decisions inside validator consensus and commits only bounded, verified outcomes to on-chain state.

## Included

- A pinned-runner Intelligent Contract with roles, delegation, proposals, deterministic governance routing, quorum, supermajority, multi-round voting, GEN accounting, and independently releasable milestone obligations.
- Independent validator re-evaluation of each constitutional compliance decision and public web/LLM evidence evaluation.
- A responsive React/GenLayerJS client backed only by the live Bradbury contract, with transaction and contract explorer links.
- Reproducible lint, direct tests, frontend tests/build, budget-guarded deploy/seed scripts, live smoke tests, threat model, validator design, deployment guide, and reviewer demo.

## Local verification

Requirements are Node.js, Python with `pytest` and `genlayer-test`, `genvm-lint`, and the GenLayer CLI.

```powershell
npm install
genvm-lint check contracts/govora.py --json
pytest tests/direct/ -v
npm test
npm run build
node scripts/smoke-bradbury.mjs
```

Only public browser configuration belongs in `.env.local`. Never place a private key in a `VITE_*` variable. The verified production artifact is `dist/`.

## Verified Bradbury deployment

- Network: `testnet-bradbury` (chain ID `4221`)
- Contract: `0x006A2a32D17D84FEDfB013Cd5A6952FC55AB4b79`
- Deploy transaction: `0x59030b61287d8447a01a7b0b43ea8b99ffb7308ef3c5e6bce3605fa7cd945ba4`
- P-1 constitutional review: `0x1b0aad264549efd84262aae638bc5a9ab95b272f827a4bbc616c6ad4746d7fbd`
- P-2 constitutional review: `0x4c10255b0612f5e7808678ea56c300811f53fed7cff4cbb79ce5a56fe6d6aba6`
- O-1 evidence evaluation: `0x029253d3d56d88d6e094ab14a3de8c7072572d83d9774334d35dfeab5ee5ae92`
- Deployment is `FINALIZED / AGREE / FINISHED_WITH_RETURN`; schema, deployed source, and `get_dao` are observable.

Explorer: [contract](https://explorer-bradbury.genlayer.com/address/0x006A2a32D17D84FEDfB013Cd5A6952FC55AB4b79), [deployment](https://explorer-bradbury.genlayer.com/tx/0x59030b61287d8447a01a7b0b43ea8b99ffb7308ef3c5e6bce3605fa7cd945ba4), [P-1 review](https://explorer-bradbury.genlayer.com/tx/0x1b0aad264549efd84262aae638bc5a9ab95b272f827a4bbc616c6ad4746d7fbd), [P-2 review](https://explorer-bradbury.genlayer.com/tx/0x4c10255b0612f5e7808678ea56c300811f53fed7cff4cbb79ce5a56fe6d6aba6), [O-1 evaluation](https://explorer-bradbury.genlayer.com/tx/0x029253d3d56d88d6e094ab14a3de8c7072572d83d9774334d35dfeab5ee5ae92).

The live showcase uses three real signing wallets. Anika delegates to Minh, the round snapshot freezes Minh's weight at two, Anika then revokes for future rounds, and the founder supplies the third vote. P-1 demonstrates validator-requested remediation; P-2 reserves two `0.001 GEN` obligations from a deliberately small `0.003 GEN` treasury. O-1's first validator evaluation correctly stored `NEEDS_EVIDENCE / INSUFFICIENT`; the official raw GenLayer source has been identified for the next remediation transaction, but no second evaluation or release is claimed in this checkpoint.

## Known limitations

- One deployed contract represents one DAO; a multi-DAO factory is roadmap work.
- Voting close is founder-triggered rather than time-enforced.
- Reputation records are visible, but automatic scoring is not activated.
- Three ignored local signing keys were used for the live multi-wallet showcase; no key is present in source, frontend variables, logs, or commits.
- The release parent must finalize successfully before its finality-bound EOA transfer is described as complete; Govora does not invent a child transaction.

## Review material

Start with [submission notes](docs/SUBMISSION_NOTES.md), [frontend data provenance](docs/FRONTEND_DATA_PROVENANCE.md), [demo script](docs/DEMO_SCRIPT.md), [build log](docs/BUILD_LOG.md), [architecture](docs/ARCHITECTURE.md), [validator design](docs/VALIDATOR_DESIGN.md), [threat model](docs/THREAT_MODEL.md), [test report](docs/TEST_REPORT.md), and [deployment guide](docs/DEPLOYMENT_GUIDE.md).

MIT licensed. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).
