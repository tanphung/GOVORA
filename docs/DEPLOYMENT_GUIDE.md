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

- Contract: `0x445BaC61B9F4aC611df2B5B2F7F0CcDe46C47940`
- Deployment: `0x181c16f8d0f411daa9ebbf0a22b53f8799e45be890b1bfa796220a116f487d2f`
- P-1 review: `0xd65c11267d2b78fc1dd4c2f53ffa758ded8edb44a8f9e877403f793d48136fe3`
- P-2 review: `0x9db767e0d406fb57ea2f0909f7c73aa859785366c6ed776f9118d79ad68cdfef`

The authoritative machine-readable state, including superseded remediation deployments and pending finality, is [deployments/bradbury.json](../deployments/bradbury.json).

Never mark a payout complete from the parent receipt alone. Verify any triggered child transaction and wait for the adjudication finality required by the product before calling `release_obligation`.

## Showcase identities

The live founder/deployer is `0xe78def025ce53c9b46ac56cf19f720391119fa5b`. Three additional public role records use `0x1111111111111111111111111111111111111111`, `0x2222222222222222222222222222222222222222`, and `0x3333333333333333333333333333333333333333`. They are display-only showcase members; no private keys are included or implied. Separate-sender behavior is exercised with generated direct-test accounts.
