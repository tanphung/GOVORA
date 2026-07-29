import { createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";

const contract = "0x9e96022Fe428C3783135902029ED019a59e542EC";
const deployment = "0xbd414bf797ff6095a3122fe06926b0f38f11bbf2e381c9600f76f2681fab6fc5";
const review = "0xe8bc7afb775eba0d62a3bbe30aea6d758eded8a9332d82b0e2cd35c3c8531622";
const client = createClient({ chain: testnetBradbury });

function parse(raw) {
  return JSON.parse(raw);
}
function assert(condition, message) {
  if (!condition) throw new Error(`SMOKE_ASSERTION_FAILED: ${message}`);
}

const dao = parse(await client.readContract({ address: contract, functionName: "get_dao", args: [] }));
const memberIds = await client.readContract({ address: contract, functionName: "get_ids", args: ["MEMBERS"] });
const proposalIds = await client.readContract({ address: contract, functionName: "get_ids", args: ["PROPOSALS"] });
const obligationIds = await client.readContract({ address: contract, functionName: "get_ids", args: ["OBLIGATIONS"] });
const p1 = parse(await client.readContract({ address: contract, functionName: "get_proposal", args: ["P-1"] }));
const p2 = parse(await client.readContract({ address: contract, functionName: "get_proposal", args: ["P-2"] }));
const deployReceipt = await client.getTransaction({ hash: deployment });
const reviewReceipt = await client.getTransaction({ hash: review });

assert(dao.name === "Govora Showcase", "DAO name");
assert(dao.constitution_version === "1", "constitution version");
assert(memberIds.length === 4, "four showcase members");
assert(proposalIds.length === 2, "two showcase proposals");
assert(p1.status === "EXECUTED", "P-1 executed");
assert(parse(p1.review).procedure.quorum_bps === 2000, "P-1 bounded quorum");
assert(dao.treasury.deposited === "20000000000000000", "0.02 GEN treasury deposit");
assert(p2.status === "OBLIGATIONS_ACTIVE", "P-2 obligations active");
assert(obligationIds.length === 2, "two milestone obligations");
const obligations = await Promise.all(obligationIds.map(async id => parse(parse(await client.readContract({ address: contract, functionName: "get_obligation", args: [id] })).obligation)));
assert(obligations.reduce((sum, item) => sum + BigInt(item.amount), 0n) === 10_000_000_000_000_000n, "tranches sum to 0.01 GEN");
assert(deployReceipt.txExecutionResultName === "FINISHED_WITH_RETURN", "deployment execution");
assert(reviewReceipt.txExecutionResultName === "FINISHED_WITH_RETURN", "AI review execution");

console.log(JSON.stringify({
  ok: true,
  network: "testnet-bradbury",
  chainId: 4221,
  contract,
  deployment: { hash: deployment, status: deployReceipt.statusName, execution: deployReceipt.txExecutionResultName },
  review: { hash: review, status: reviewReceipt.statusName, execution: reviewReceipt.txExecutionResultName, result: reviewReceipt.resultName },
  state: { members: memberIds.length, proposals: proposalIds.length, obligations: obligationIds.length, p1: p1.status, p2: p2.status, treasury: dao.treasury },
}, null, 2));
