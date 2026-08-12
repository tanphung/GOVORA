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
- Contract: `0x445BaC61B9F4aC611df2B5B2F7F0CcDe46C47940`
- Deploy transaction: `0x181c16f8d0f411daa9ebbf0a22b53f8799e45be890b1bfa796220a116f487d2f`
- P-1 AI review: `0xd65c11267d2b78fc1dd4c2f53ffa758ded8edb44a8f9e877403f793d48136fe3`
- P-2 AI review: `0x9db767e0d406fb57ea2f0909f7c73aa859785366c6ed776f9118d79ad68cdfef`
- Receipt result: `ACCEPTED / AGREE / FINISHED_WITH_RETURN`; schema, deployed source, and `get_dao` are observable.

Explorer: [contract](https://explorer-bradbury.genlayer.com/address/0x445BaC61B9F4aC611df2B5B2F7F0CcDe46C47940), [deployment](https://explorer-bradbury.genlayer.com/tx/0x181c16f8d0f411daa9ebbf0a22b53f8799e45be890b1bfa796220a116f487d2f), [P-1 review](https://explorer-bradbury.genlayer.com/tx/0xd65c11267d2b78fc1dd4c2f53ffa758ded8edb44a8f9e877403f793d48136fe3), [P-2 review](https://explorer-bradbury.genlayer.com/tx/0x9db767e0d406fb57ea2f0909f7c73aa859785366c6ed776f9118d79ad68cdfef).

The live showcase contains four members, executed P-1, obligations-active P-2, a `0.02 GEN` treasury, and two pending `0.005 GEN` milestone obligations reserving `0.01 GEN`. No automated payout was made. The post-deployment smoke test passes. Exact receipt and remediation history is in [deployments/bradbury.json](deployments/bradbury.json).

## Known limitations

- One deployed contract represents one DAO; a multi-DAO factory is roadmap work.
- Voting close is founder-triggered rather than time-enforced.
- Reputation records are visible, but automatic scoring is not activated.
- The local `.env` contains one signing key. Live Bradbury writes use that founder; distinct-sender authorization, delegation, and role behavior use separate direct-test accounts.
- A parent release receipt is not proof of payment; any triggered child transfer must be verified independently.
- No hosting credential is available in this workspace, so `dist/` is the verified frontend artifact rather than a public frontend URL.

## Review material

Start with [submission notes](docs/SUBMISSION_NOTES.md), [frontend data provenance](docs/FRONTEND_DATA_PROVENANCE.md), [demo script](docs/DEMO_SCRIPT.md), [build log](docs/BUILD_LOG.md), [architecture](docs/ARCHITECTURE.md), [validator design](docs/VALIDATOR_DESIGN.md), [threat model](docs/THREAT_MODEL.md), [test report](docs/TEST_REPORT.md), and [deployment guide](docs/DEPLOYMENT_GUIDE.md).

MIT licensed. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).
