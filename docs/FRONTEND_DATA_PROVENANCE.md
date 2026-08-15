# Frontend data provenance

Govora's frontend is a renderer of GenLayer data. It does not run an LLM, generate validator commentary, infer an evidence conclusion, or turn a short status into explanatory prose.

## Constitutional review

The proposal panel reads `get_proposal(proposal_id)` from the configured Bradbury contract and renders these stored fields verbatim when present:

- `decision`
- `rationale`
- `applied_clauses`
- `blocking_issues`

The contract computes `category`, `requires_obligations`, and `procedure` deterministically. The UI labels them as contract routing, not validator analysis.

The stored rationale is the leader output accepted into contract state after validators independently agreed on the material `decision`. It is not individual validator prose, and the interface never labels it as such. Known showcase reviews link directly to their Bradbury receipts.

## Evidence evaluation

The obligation panel reads `get_obligation(obligation_id)` and renders the stored evaluation fields verbatim:

- `outcome`
- `criterion_result`
- `evidence_excerpt`
- `rationale`

The UI never creates `evidence_excerpt` or `rationale` from `PASS`, `FAIL`, `COMPLETED`, or any other short result. If the contract has no evaluation, no evidence conclusion is displayed.

Validator consensus independently compares the material `outcome` and `criterion_result`. The excerpt and rationale are stored leader output. The contract rejects a leader excerpt that is not a verbatim substring of the leader-fetched page; validators independently refetch and derive the material result. The UI does not claim that every validator produced identical prose.

## Receipts and absent data

- Transaction lifecycle and execution messages come from GenLayer receipt fields processed by `classifyReceipt`.
- `ACCEPTED` and `FINALIZED` remain distinct.
- `FINISHED_WITH_ERROR`, `UNDETERMINED`, timeouts, and pending states are never presented as success.
- The frontend has no mock DAO fallback and no fabricated validator records.
- Missing analysis fields stay absent; the UI does not fill them with generated wording.
