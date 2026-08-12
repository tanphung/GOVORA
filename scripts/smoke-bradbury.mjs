import { createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";

const contract = "0x820B8a56Da5481B9e024D02391af86129F07a64B";
const hashes = {
  deployment: "0xd1ee8d0a0244aded330633e985a589ffd030d6bdeb7eb37c67b50278ab90c3c3",
  p1Review: "0xf91db57a2bb3a230ecebbfc1f5d07fadb80a2cfef72dfa7b82eba5305ab4d36c",
  p2Review: "0x5fe146983a2900cb5cfe6428b36cad85140ed0faa0d71f62240a1b9ef6b5935b",
  insufficientEvaluation: "0x26c97bb1539f25d0a3d71444ef7daec1c8e726468b0288930c725bb9b3c9d8ac",
  completedEvaluation: "0xdc60b9204c584f2840c8360ee78517c93d89f7939b894674437b437969648aad",
  release: "0x41bfee9858a5641163d537e90336421f466f535d22bd3bcc3f8282ab84457459",
};
const client = createClient({ chain: testnetBradbury });
const parse = raw => JSON.parse(raw);
const assert = (condition, message) => { if (!condition) throw new Error(`SMOKE_ASSERTION_FAILED: ${message}`); };
const read = (functionName, args = []) => client.readContract({ address: contract, functionName, args, stateStatus: "accepted" });

const [daoRaw, memberIds, proposalIds, obligationIds, activityRaw, schema, code] = await Promise.all([
  read("get_dao"), read("get_ids", ["MEMBERS"]), read("get_ids", ["PROPOSALS"]), read("get_ids", ["OBLIGATIONS"]),
  read("get_activity"), client.getContractSchema(contract), client.getContractCode(contract),
]);
const dao = parse(daoRaw);
const [p1, p2] = await Promise.all([read("get_proposal", ["P-1"]).then(parse), read("get_proposal", ["P-2"]).then(parse)]);
const obligations = await Promise.all(obligationIds.map(async id => { const outer = parse(await read("get_obligation", [id])); return { id, obligation: parse(outer.obligation), evaluation: outer.evaluation ? parse(outer.evaluation) : {} }; }));
const receipts = Object.fromEntries(await Promise.all(Object.entries(hashes).map(async ([name, hash]) => [name, await client.getTransaction({ hash })])));
const activity = activityRaw.map(parse);

assert(dao.name === "Govora Showcase", "DAO name");
assert(memberIds.length === 3, "three real showcase wallets");
assert(proposalIds.length === 2 && p1.status === "EXECUTED" && p2.status === "OBLIGATIONS_ACTIVE", "proposal lifecycle");
assert(p1.for === "3" && p2.for === "3", "delegated and founder votes");
assert(parse(p1.review).decision === "COMPLIANT" && parse(p2.review).decision === "COMPLIANT", "real review state");
assert(BigInt(dao.treasury.deposited) === 6_000_000_000_000_000n, "small treasury deposit");
assert(BigInt(dao.treasury.reserved) === 2_000_000_000_000_000n && BigInt(dao.treasury.released) === 2_000_000_000_000_000n, "release accounting moved one tranche while child finality remains explicit");
assert(obligations.length === 2 && obligations.reduce((sum, item) => sum + BigInt(item.obligation.amount), 0n) === 4_000_000_000_000_000n, "exact grant tranches");
assert(obligations[0].evaluation.outcome === "COMPLETED" && obligations[0].evaluation.criterion_result === "PASS", "live fetched evidence verdict");
assert(["RELEASE_PENDING_CHILD_TX", "RELEASED"].includes(obligations[0].obligation.state), "release lifecycle is contract-derived");
assert(activity.some(item => item.kind === "OBLIGATION_EVALUATED" && item.detail.includes("NEEDS_EVIDENCE")), "insufficient evidence history retained");
assert(activity.some(item => item.kind === "OBLIGATION_EVALUATED" && item.detail.includes("COMPLETED")), "remediated evidence history retained");
assert(Object.values(receipts).every(receipt => receipt.txExecutionResultName === "FINISHED_WITH_RETURN"), "all representative successful executions");
assert(receipts.deployment.statusName === "FINALIZED", "deployment finalized");
assert(Object.keys(schema.methods || {}).length === 20 && code.includes("class Govora"), "schema and source");

console.log(JSON.stringify({
  ok: true, network: "testnet-bradbury", chainId: 4221, contract,
  receipts: Object.fromEntries(Object.entries(receipts).map(([name, receipt]) => [name, { hash: hashes[name], lifecycle: receipt.statusName, execution: receipt.txExecutionResultName, consensus: receipt.resultName }])),
  state: { members: memberIds.length, proposals: proposalIds.length, obligations: obligationIds.length, events: activity.length, p1: p1.status, p2: p2.status, o1: obligations[0], treasury: dao.treasury },
}, null, 2));
