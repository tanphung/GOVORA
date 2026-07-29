# Bradbury deployment guide

Bradbury uses CLI network `testnet-bradbury`, chain ID `4221`, currency `GEN`, and explorer `https://explorer-bradbury.genlayer.com`.

Prerequisites:

- A user-authorized testnet private key kept only in local `.env`.
- A funded account from the official faucet.
- GenLayer CLI, GenVM linter, Python test dependencies, and Node dependencies.

Run:

```powershell
genlayer network testnet-bradbury
genlayer config get network
genlayer account
.\scripts\deploy-bradbury.ps1 `
  -Name "Govora Showcase" `
  -Symbol "GOV" `
  -Description "A public Bradbury DAO demonstrating constitution-driven accountable execution." `
  -Constitution "<80+ character constitution>"
```

The current official documentation shows `genlayer network testnet-bradbury`. The CLI installed in this workspace exposes `genlayer network set testnet-bradbury` instead. Both repository PowerShell scripts detect the installed syntax from `genlayer network --help`, then verify the resulting configuration is exactly `testnet-bradbury`.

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
.\scripts\seed-showcase.ps1
node scripts/smoke-bradbury.mjs
```

The JS seeder preserves string calldata that the CLI otherwise coerces to `Address`, is idempotent, retries transient EVM gateway reverts, verifies lifecycle plus execution result, and stops at `0.2 GEN` observed spend.

## Current submission deployment

- Contract: `0x9e96022Fe428C3783135902029ED019a59e542EC`
- Deployment: `0xbd414bf797ff6095a3122fe06926b0f38f11bbf2e381c9600f76f2681fab6fc5`
- P-1 review: `0xe8bc7afb775eba0d62a3bbe30aea6d758eded8a9332d82b0e2cd35c3c8531622`

The authoritative machine-readable state, including superseded remediation deployments and pending finality, is [deployments/bradbury.json](../deployments/bradbury.json).

Never mark a payout complete from the parent receipt alone. Verify any triggered child transaction and wait for the adjudication finality required by the product before calling `release_obligation`.

## Showcase identities

The live founder/deployer is `0xe78def025ce53c9b46ac56cf19f720391119fa5b`. Three additional public role records use `0x1111111111111111111111111111111111111111`, `0x2222222222222222222222222222222222222222`, and `0x3333333333333333333333333333333333333333`. They are display-only showcase members; no private keys are included or implied. Separate-sender behavior is exercised with generated direct-test accounts.
