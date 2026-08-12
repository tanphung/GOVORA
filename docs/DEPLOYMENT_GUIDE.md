# Bradbury deployment guide

Bradbury uses CLI network `testnet-bradbury`, chain ID `4221`, currency `GEN`, and explorer `https://explorer-bradbury.genlayer.com`.

Prerequisites:

- A user-authorized testnet private key kept only in local `.env`.
- A funded account from the official faucet.
- GenLayer CLI, GenVM linter, Python test dependencies, and Node dependencies.

Verify the CLI network, then use the repository deploy script. It loads the authorized signer from the ignored `.env`, verifies the expected address, limits consensus rotations, and enforces the total `0.2 GEN` budget:

```powershell
genlayer network testnet-bradbury
genlayer config get network
genlayer account
node scripts/deploy-bradbury.mjs
```

Require lifecycle `ACCEPTED` or `FINALIZED`, execution `FINISHED_WITH_RETURN`, and an observable contract address. Then verify:

```powershell
genlayer receipt <tx_hash> --stdout --stderr
genlayer schema <contract_address>
genlayer code <contract_address>
genlayer call <contract_address> get_dao
```

Only public settings belong in `.env.local`:

```text
VITE_GOVORA_CONTRACT_ADDRESS=<verified_address>
VITE_GOVORA_CHAIN=bradbury
VITE_GENLAYER_EXPLORER=https://explorer-bradbury.genlayer.com
```

Seed and smoke:

```powershell
node scripts/seed-bradbury.mjs
node scripts/smoke-bradbury.mjs
```

The JS seeder preserves string calldata that the CLI otherwise coerces to `Address`, is idempotent, retries transient EVM gateway reverts, verifies lifecycle plus execution result, and stops at `0.2 GEN` observed spend.

## Current submission deployment

- Contract: `0x820B8a56Da5481B9e024D02391af86129F07a64B`
- Deployment: `0xd1ee8d0a0244aded330633e985a589ffd030d6bdeb7eb37c67b50278ab90c3c3`
- P-1 review: `0xf91db57a2bb3a230ecebbfc1f5d07fadb80a2cfef72dfa7b82eba5305ab4d36c`
- P-2 review: `0x5fe146983a2900cb5cfe6428b36cad85140ed0faa0d71f62240a1b9ef6b5935b`
- O-1 completed evaluation: `0xdc60b9204c584f2840c8360ee78517c93d89f7939b894674437b437969648aad`

The authoritative machine-readable state, including superseded remediation deployments and pending finality, is [deployments/bradbury.json](../deployments/bradbury.json).

Never mark a payout complete from the parent receipt alone. Verify any triggered child transaction and wait for the adjudication finality required by the product before calling `release_obligation`.

## Showcase identities

The live founder/deployer is `0xe78def025ce53c9b46ac56cf19f720391119fa5b`; builder Anika is `0xDeBb2FF8cB7b55006336bD6F3525b4009b1535FC`; delegate Minh is `0x49A031EA660fbD74555466Cf99d35C135336AA17`. These are real Bradbury signers funded only to `0.003 GEN` targets. Their keys stay in ignored `.env` and must never be committed or exposed to the frontend.
