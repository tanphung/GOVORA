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
- Contract: `0x820B8a56Da5481B9e024D02391af86129F07a64B`
- Deploy transaction: `0xd1ee8d0a0244aded330633e985a589ffd030d6bdeb7eb37c67b50278ab90c3c3`
- P-1 constitutional review: `0xf91db57a2bb3a230ecebbfc1f5d07fadb80a2cfef72dfa7b82eba5305ab4d36c`
- P-2 constitutional review: `0x5fe146983a2900cb5cfe6428b36cad85140ed0faa0d71f62240a1b9ef6b5935b`
- O-1 evidence re-evaluation: `0xdc60b9204c584f2840c8360ee78517c93d89f7939b894674437b437969648aad`
- Deployment is `FINALIZED / AGREE / FINISHED_WITH_RETURN`; schema, deployed source, and `get_dao` are observable.

Explorer: [contract](https://explorer-bradbury.genlayer.com/address/0x820B8a56Da5481B9e024D02391af86129F07a64B), [deployment](https://explorer-bradbury.genlayer.com/tx/0xd1ee8d0a0244aded330633e985a589ffd030d6bdeb7eb37c67b50278ab90c3c3), [P-1 review](https://explorer-bradbury.genlayer.com/tx/0xf91db57a2bb3a230ecebbfc1f5d07fadb80a2cfef72dfa7b82eba5305ab4d36c), [P-2 review](https://explorer-bradbury.genlayer.com/tx/0x5fe146983a2900cb5cfe6428b36cad85140ed0faa0d71f62240a1b9ef6b5935b), [O-1 evaluation](https://explorer-bradbury.genlayer.com/tx/0xdc60b9204c584f2840c8360ee78517c93d89f7939b894674437b437969648aad).

The live showcase uses three real signing wallets. Anika proposes and delegates to Minh; Minh votes with weight two and triggers validator reviews; the founder supplies a third vote and executes. P-2 reserves two `0.002 GEN` obligations from a `0.006 GEN` treasury. O-1 first produced a real `NEEDS_EVIDENCE / INSUFFICIENT` verdict, then passed after its source was remediated to the official raw documentation. Its evaluation finalized, and the release parent is now accepted with the payout child transaction still pending.

## Known limitations

- One deployed contract represents one DAO; a multi-DAO factory is roadmap work.
- Voting close is founder-triggered rather than time-enforced.
- Reputation records are visible, but automatic scoring is not activated.
- Three ignored local signing keys were used for the live multi-wallet showcase; no key is present in source, frontend variables, logs, or commits.
- A parent release receipt is not proof of payment; any triggered child transfer must be verified independently.
- No hosting credential is available in this workspace, so `dist/` is the verified frontend artifact rather than a public frontend URL.

## Review material

Start with [submission notes](docs/SUBMISSION_NOTES.md), [frontend data provenance](docs/FRONTEND_DATA_PROVENANCE.md), [demo script](docs/DEMO_SCRIPT.md), [build log](docs/BUILD_LOG.md), [architecture](docs/ARCHITECTURE.md), [validator design](docs/VALIDATOR_DESIGN.md), [threat model](docs/THREAT_MODEL.md), [test report](docs/TEST_REPORT.md), and [deployment guide](docs/DEPLOYMENT_GUIDE.md).

MIT licensed. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).
