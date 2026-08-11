import { createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";

const contract = "0x445BaC61B9F4aC611df2B5B2F7F0CcDe46C47940";
const deployment = "0x181c16f8d0f411daa9ebbf0a22b53f8799e45be890b1bfa796220a116f487d2f";
const p1Review = "0xd65c11267d2b78fc1dd4c2f53ffa758ded8edb44a8f9e877403f793d48136fe3";
const p2Review = "0x9db767e0d406fb57ea2f0909f7c73aa859785366c6ed776f9118d79ad68cdfef";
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
const [p1ReviewReceipt, p2ReviewReceipt] = await Promise.all([
  client.getTransaction({ hash: p1Review }),
  client.getTransaction({ hash: p2Review }),
]);

assert(dao.name === "Govora Showcase", "DAO name");
assert(dao.constitution_version === "1", "constitution version");
assert(memberIds.length === 4, "four showcase members");
assert(proposalIds.length === 2, "two showcase proposals");
assert(p1.status === "EXECUTED", "P-1 executed");
assert(parse(p1.review).procedure.quorum_bps === 2000, "P-1 bounded quorum");
assert(parse(p1.review).category === "STANDARD", "P-1 deterministic category");
assert(dao.treasury.deposited === "20000000000000000", "0.02 GEN treasury deposit");
assert(dao.treasury.reserved === "10000000000000000", "0.01 GEN treasury reserved");
assert(p2.status === "OBLIGATIONS_ACTIVE", "P-2 obligations active");
assert(parse(p2.review).category === "STANDARD", "P-2 deterministic category");
assert(parse(p2.review).requires_obligations === true, "P-2 deterministic obligations routing");
assert(obligationIds.length === 2, "two milestone obligations");
const obligations = await Promise.all(obligationIds.map(async id => parse(parse(await client.readContract({ address: contract, functionName: "get_obligation", args: [id] })).obligation)));
assert(obligations.reduce((sum, item) => sum + BigInt(item.amount), 0n) === 10_000_000_000_000_000n, "tranches sum to 0.01 GEN");
assert(deployReceipt.txExecutionResultName === "FINISHED_WITH_RETURN", "deployment execution");
assert(p1ReviewReceipt.txExecutionResultName === "FINISHED_WITH_RETURN", "P-1 AI review execution");
assert(p2ReviewReceipt.txExecutionResultName === "FINISHED_WITH_RETURN", "P-2 AI review execution");

console.log(JSON.stringify({
  ok: true,
  network: "testnet-bradbury",
  chainId: 4221,
  contract,
  deployment: { hash: deployment, status: deployReceipt.statusName, execution: deployReceipt.txExecutionResultName },
  reviews: {
    p1: { hash: p1Review, status: p1ReviewReceipt.statusName, execution: p1ReviewReceipt.txExecutionResultName, result: p1ReviewReceipt.resultName },
    p2: { hash: p2Review, status: p2ReviewReceipt.statusName, execution: p2ReviewReceipt.txExecutionResultName, result: p2ReviewReceipt.resultName },
  },
  state: { members: memberIds.length, proposals: proposalIds.length, obligations: obligationIds.length, p1: p1.status, p2: p2.status, treasury: dao.treasury },
}, null, 2));
