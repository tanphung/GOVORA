# Architecture

The frontend is a Vite/React browser client. It reads the configured Bradbury contract with `genlayer-js`, uses a browser wallet only for writes, explicitly requests `testnetBradbury`, and checks both lifecycle and execution result. `ACCEPTED / FINISHED_WITH_RETURN` is displayed as accepted and still awaiting finality; it is never presented as finalized. The client intentionally displays no mocked chain records when an address is unavailable.

`contracts/govora.py` is the single deployable Intelligent Contract. It persists typed scalar fields plus `TreeMap`/`DynArray` indexes and JSON-encoded human records. Deterministic methods own authorization, canonical address handling, membership, delegation cycle prevention, proposal category and obligation routing, vote counting, duplicate prevention, treasury accounting, reservation, and one-time state changes. Constitutional validators independently re-evaluate the material compliance decision. Evidence evaluation independently fetches allow-listed web evidence and compares bounded material fields before any state transition.

The release path emits an EOA transfer through the contract's ghost contract. Such messages execute only on finalization. The contract marks release initiation but cannot observe the eventual child transaction result synchronously; the UI/operator must inspect the child receipt before saying payment completed.

## Responsibilities and boundaries

| Component | Owns | Must not claim |
|---|---|---|
| React client | Public reads, wallet prompts, receipt links, lifecycle/execution messaging, responsive presentation | Validator decisions, finality, or child-transfer success without receipts |
| Govora contract | Roles, proposal records, vote weights, procedure enforcement, treasury arithmetic, obligations, activity | Off-chain evidence truth without validator consensus |
| GenLayer validators | Constitutional interpretation and bounded public-evidence adjudication | Authorization, arbitrary governance rules, or direct state mutation inside callbacks |
| Bradbury / explorer | Transaction ordering, consensus lifecycle, finality, triggered transaction records | Product-specific completion semantics |

## Transaction flows

1. A proposer writes an immutable draft tied to the active constitution version.
2. `submit_for_review` asks independent validators for a structured, bounded routing decision.
3. Only a compliant result enables deterministic voting. Code enforces quorum, approval threshold, round count, duplicate-vote prevention, and delegation weight.
4. Executing a passed grant reserves GEN and creates one obligation per milestone.
5. The named beneficiary attaches an allow-listed evidence URL. Validators fetch and assess the same criterion independently.
6. A completed evaluation must pass the product’s finality check before the founder initiates release.
7. The parent marks the tranche as release-pending and emits a child transfer. An operator verifies the child transaction before reporting payment complete.

Bradbury is selected explicitly as `testnet-bradbury` / chain ID `4221` in scripts and SDK configuration. The public address is injected only after schema, source, and a basic view succeed.
