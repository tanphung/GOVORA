# Govora test plan

The test strategy separates deterministic contract invariants, browser integration, nondeterministic consensus, and live Bradbury state. Every write test must check lifecycle and execution result; a hash or `ACCEPTED` status alone is not success.

| Area | Cases | Layer |
|---|---|---|
| DAO creation | valid initialization; invalid name; invalid constitution; founder roles; constitution version | direct |
| Membership and roles | founder-only mutation; malformed address; duplicate member; exact-role authorization | direct / frontend |
| Proposal input | required lengths; bounded type; milestone/amount consistency; recipient address; action truncation | direct |
| Constitutional review | compliant; needs revision; malformed JSON; prompt injection; validator disagreement; timeout | simulator / Bradbury |
| Voting | premature open; role gate; replay; immutable round snapshot; revoke-after-open behavior; long delegation cycle; quorum; threshold; two rounds | direct / Bradbury |
| Treasury | zero deposit; available balance; over-reservation; exact tranche sum; double execution | direct / Bradbury |
| Obligation claims | beneficiary gate; URL allow-list; duplicate claim; unavailable or contradictory evidence | direct / simulator |
| Evidence consensus | stable public source; injection inside evidence; malformed output; insufficient evidence; substantive validator comparison | simulator / Bradbury |
| Release | completion gate; evaluation finality lock; one-time state lock; finality-bound EOA transfer parent receipt | direct / Bradbury |
| Frontend | deployment config; no mock fallback; live read parsing; wallet/network errors; accepted/error receipt messaging | Vitest / live smoke |
| Deployment | network, account, balance, deploy receipt, schema, source, basic view, configured address | Bradbury |
| Security | no committed secrets; XSS-safe rendering; no fabricated validator prose; spend guard | static / live |

## Commands

```powershell
genvm-lint check contracts/govora.py --json
pytest tests/direct/ -v
npm test
npm run build
node scripts/check-bradbury.mjs
node scripts/smoke-bradbury.mjs
```

When a Studio service is available, add consensus fixtures for review and evidence:

```powershell
gltest tests/integration/ -v -s --network studionet
```

The constitutional StudioNet integration passes. The full StudioNet evidence path reached a network wait and was stopped without being marked successful; live Bradbury receipts provide the authoritative web/LLM consensus verification.

## Pass criteria

- All local lint, direct, frontend, and build commands exit zero.
- Deploy and write receipts are `ACCEPTED` or `FINALIZED` and `FINISHED_WITH_RETURN`.
- Schema, source, and expected state are observable at the recorded address.
- The smoke script sees three real signer members, the P-1 remediation trail, obligations-active P-2, two exact `0.001 GEN` tranches, a `0.003 GEN` treasury, and the substantive O-1 source-backed verdict.
- A release is never enabled before the evaluation receipt finalizes, and its parent receipt must show successful execution.
- Total observed test spend remains below `0.2 GEN`.
