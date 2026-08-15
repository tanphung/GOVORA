import fs from "node:fs";
import { createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";

const deployment = JSON.parse(fs.readFileSync("deployments/bradbury.json", "utf8"));
const contract = deployment.contractAddress;
const hashes = {
  deployment: deployment.deploymentTransaction,
  p1Review: deployment.showcase?.p1?.reviewTransaction,
  p2Review: deployment.showcase?.p2?.reviewTransaction,
  o1Evaluation: deployment.showcase?.o1?.evaluationTransaction,
  o1Release: deployment.showcase?.o1?.releaseTransaction,
};
const requiredHashes = Object.fromEntries(Object.entries(hashes).filter(([, hash]) => /^0x[0-9a-fA-F]{64}$/.test(hash ?? "")));
const client = createClient({ chain: testnetBradbury });
const parse = (raw) => JSON.parse(raw);
const assert = (condition, message) => { if (!condition) throw new Error(`SMOKE_ASSERTION_FAILED: ${message}`); };
const read = (functionName, args = []) => client.readContract({ address: contract, functionName, args, stateStatus: "accepted" });

const [daoRaw, memberIds, proposalIds, obligationIds, activityRaw, schema, code] = await Promise.all([
  read("get_dao"), read("get_ids", ["MEMBERS"]), read("get_ids", ["PROPOSALS"]), read("get_ids", ["OBLIGATIONS"]),
  read("get_activity"), client.getContractSchema(contract), client.getContractCode(contract),
]);
const dao = parse(daoRaw);
const [p1, p2] = await Promise.all([read("get_proposal", ["P-1"]).then(parse), read("get_proposal", ["P-2"]).then(parse)]);
const obligations = await Promise.all(obligationIds.map(async (id) => {
  const outer = parse(await read("get_obligation", [id]));
  return { id, obligation: parse(outer.obligation), evaluation: outer.evaluation ? parse(outer.evaluation) : {} };
}));
const receipts = Object.fromEntries(await Promise.all(Object.entries(requiredHashes).map(async ([name, hash]) => [name, await client.getTransaction({ hash })])));
const activity = activityRaw.map(parse);
const o1 = obligations.find((item) => item.id === "O-1");

assert(deployment.version === "1.7.4", "deployment record version");
assert(dao.name === "Govora Showcase", "DAO name");
assert(memberIds.length === 3, "three real showcase wallets");
assert(proposalIds.length === 2 && p1.status === "NEEDS_REVISION" && p2.status === "OBLIGATIONS_ACTIVE", "proposal lifecycle and remediation trail");
assert(p2.eligible_snapshot === "3" && p2.for === "3", "immutable snapshot and delegated votes");
assert(parse(p1.review).decision === "NEEDS_REVISION" && parse(p2.review).decision === "COMPLIANT", "real constitutional review state");
assert(BigInt(dao.treasury.deposited) === 3_000_000_000_000_000n, "small treasury deposit");
assert(obligations.length === 2 && obligations.reduce((sum, item) => sum + BigInt(item.obligation.amount), 0n) === 2_000_000_000_000_000n, "exact staged grant tranches");
assert(o1?.evaluation.outcome === "COMPLETED" && o1.evaluation.criterion_result === "PASS", "live fetched evidence verdict");
assert(o1.evaluation.consensus_fields === "outcome|criterion_result", "material evidence consensus fields");
assert(o1.evaluation.leader_analysis_fields === "evidence_excerpt|rationale" && o1.evaluation.evidence_excerpt.length >= 4, "source-backed leader analysis provenance");
assert(activity.some((item) => item.kind === "DELEGATION_REVOKED"), "post-snapshot revoke history");
assert(activity.some((item) => item.kind === "OBLIGATION_EVALUATED" && item.detail.includes("COMPLETED")), "completed evidence history");
assert(Object.values(receipts).every((receipt) => receipt.txExecutionResultName === "FINISHED_WITH_RETURN"), "all representative executions succeeded");
assert(receipts.deployment.statusName === "FINALIZED" && receipts.o1Evaluation.statusName === "FINALIZED", "deployment and evidence finalized");
if (requiredHashes.o1Release) {
  assert(o1.obligation.state === "RELEASE_COMMITTED_ON_FINALIZATION", "release lifecycle is contract-derived");
  assert(receipts.o1Release.txExecutionResultName === "FINISHED_WITH_RETURN", "release parent execution succeeded");
  assert(BigInt(dao.treasury.reserved) === 1_000_000_000_000_000n && BigInt(dao.treasury.released) === 1_000_000_000_000_000n, "one exact tranche released");
}
assert(Object.keys(schema.methods || {}).length === 21 && code.includes("class Govora") && code.includes("voting_snapshot_power"), "schema and source");

console.log(JSON.stringify({
  ok: true,
  network: "testnet-bradbury",
  chainId: 4221,
  contract,
  receipts: Object.fromEntries(Object.entries(receipts).map(([name, receipt]) => [name, {
    hash: requiredHashes[name], lifecycle: receipt.statusName, execution: receipt.txExecutionResultName, consensus: receipt.resultName,
  }])),
  state: {
    members: memberIds.length, proposals: proposalIds.length, obligations: obligationIds.length, events: activity.length,
    p1: p1.status, p2: p2.status, p2Snapshot: p2.eligible_snapshot, p2VotesFor: p2.for, o1, treasury: dao.treasury,
  },
}, null, 2));
process.exit(0);
