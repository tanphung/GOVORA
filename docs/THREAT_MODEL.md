# Threat model

| Threat | Mitigation |
|---|---|
| Prompt injection in constitution, proposal, or evidence | Fixed task instructions precede XML-like untrusted delimiters; outputs are enums; validators independently re-run material checks. |
| Malformed or oversized text | Constructor and proposal inputs are bounded; action content is capped; LLM/web outputs are schema-checked. |
| Arbitrary AI-created governance | Category is limited to five serialized templates; deterministic state controls the procedure. |
| Role escalation | Only founder may add members; writes emit activity records. |
| Vote replay or double execution | Vote key is proposal plus sender; state must be exactly `PASSED` before execution. |
| Delegation cycle or double influence | Reciprocal cycles are rejected and an outgoing delegator cannot vote directly. |
| Treasury overspend/double payout | Available balance subtracts reserved/released; each obligation has one transition into release initiation. |
| False or duplicate claims | Only the recorded beneficiary can claim; obligation state rejects repeat claims and premature releases. |
| Mutable or hostile evidence | Permit only named stable-source families; immutable commits/releases are recommended; unavailable evidence is non-success. |
| Fake finality/payment claims | UI checks execution result and models child transfers as pending until a child receipt succeeds. |
| Consensus timeout or stuck queue | Status remains visible; seed refuses duplicate in-flight reviews and does not invent a successful state. |
| Wrong network or stale deployment | Bradbury chain 4221 and the verified address are explicit in SDK config, scripts, `.env.local`, and deployment records. |
| XSS/secret leaks | React escapes rendered strings; no private-key env variables or back-end secrets are accepted. |

Current limitations: no automatic keeper, no on-chain child-receipt callback, and one contract represents one DAO. A production factory can deploy this audited single-DAO implementation once multi-contract lifecycle behavior is tested.
