# Govora test plan

The test strategy separates deterministic contract invariants, browser integration, nondeterministic consensus, and live Bradbury state. Every write test must check lifecycle and execution result; a hash or `ACCEPTED` status alone is not success.

| Area | Cases | Layer |
|---|---|---|
| DAO creation | valid initialization; invalid name; invalid constitution; founder roles; constitution version | direct |
| Membership and roles | founder-only mutation; malformed address; duplicate member; exact-role authorization | direct / frontend |
| Proposal input | required lengths; bounded type; milestone/amount consistency; recipient address; action truncation | direct |
| Constitutional review | compliant; needs revision; malformed JSON; prompt injection; validator disagreement; timeout | simulator / Bradbury |
| Voting | premature open; role gate; replay; delegation weight; direct-vote guard; cycle; quorum; threshold; two rounds | direct |
| Treasury | zero deposit; available balance; over-reservation; exact tranche sum; double execution | direct / Bradbury |
| Obligation claims | beneficiary gate; URL allow-list; duplicate claim; unavailable or contradictory evidence | direct / simulator |
| Evidence consensus | stable public source; injection inside evidence; malformed output; insufficient evidence; substantive validator comparison | simulator / Bradbury |
| Release | completion gate; accepted-versus-finalized operator rule; one-time state lock; child receipt verification | direct / Bradbury |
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

The repository currently has no reachable Studio service or deterministic validator fixture, so it does not pretend that a simulator run occurred. Live Bradbury receipts provide the real nondeterministic review evidence; deterministic invariants remain covered in direct mode.

## Pass criteria

- All local lint, direct, frontend, and build commands exit zero.
- Deploy and write receipts are `ACCEPTED` or `FINALIZED` and `FINISHED_WITH_RETURN`.
- Schema, source, and expected state are observable at the recorded address.
- The smoke script sees three real signer members, executed P-1, obligations-active P-2, two exact `0.002 GEN` tranches, a `0.006 GEN` treasury, and the substantive O-1 web verdict.
- Any child transfer is checked independently before a payout is reported complete.
- Total observed test spend remains below `0.2 GEN`.
