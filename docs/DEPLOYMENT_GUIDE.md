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
node scripts/seed-bradbury-v17.mjs --preflight
node scripts/seed-bradbury-v17.mjs
node scripts/smoke-bradbury.mjs
```

The JS seeder preserves string calldata that the CLI otherwise coerces to `Address`, is idempotent, refuses unsafe retries after nonce movement, verifies lifecycle plus execution result, and stops at `0.2 GEN` observed founder outflow. Its showcase treasury is only `0.003 GEN`.

## Current submission deployment

- Contract: `0x006A2a32D17D84FEDfB013Cd5A6952FC55AB4b79`
- Deployment: `0x59030b61287d8447a01a7b0b43ea8b99ffb7308ef3c5e6bce3605fa7cd945ba4`
- P-1 review: `0x1b0aad264549efd84262aae638bc5a9ab95b272f827a4bbc616c6ad4746d7fbd`
- P-2 review: `0x4c10255b0612f5e7808678ea56c300811f53fed7cff4cbb79ce5a56fe6d6aba6`
- O-1 initial insufficient evaluation: `0x029253d3d56d88d6e094ab14a3de8c7072572d83d9774334d35dfeab5ee5ae92`

The authoritative machine-readable state, including superseded remediation deployments and pending finality, is [deployments/bradbury.json](../deployments/bradbury.json).

Never call `release_obligation` before the evidence evaluation receipt is finalized. The release emits a finality-bound EOA transfer and records `RELEASE_COMMITTED_ON_FINALIZATION`; report the real release parent lifecycle/execution result and never fabricate a child transaction.

## Showcase identities

The live founder/deployer is `0xe78def025ce53c9b46ac56cf19f720391119fa5b`; builder Anika is `0xDeBb2FF8cB7b55006336bD6F3525b4009b1535FC`; delegate Minh is `0x49A031EA660fbD74555466Cf99d35C135336AA17`. These are real Bradbury signers funded only to `0.003 GEN` targets. Their keys stay in ignored `.env` and must never be committed or exposed to the frontend.
