import fs from "node:fs";
import path from "node:path";
import { createAccount, createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";
import { TransactionStatus } from "genlayer-js/types";

const MAX_TOTAL_SPEND = 200_000_000_000_000_000n;
const MAX_V17_INCREMENTAL_SPEND = 70_000_000_000_000_000n;
const TREASURY_DEPOSIT = 3_000_000_000_000_000n;
const GRANT_AMOUNT = 2_000_000_000_000_000n;
const EVIDENCE_URL = "https://raw.githubusercontent.com/genlayerlabs/genlayer-docs/main/pages/developers/intelligent-contracts/features/messages.mdx";

function loadEnv(file) {
  const values = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)\s*$/);
    if (match) values[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  return values;
}
function key(env, name) {
  if (!/^0x[0-9a-fA-F]{64}$/.test(env[name] || "")) throw new Error(`${name} is missing or invalid`);
  return env[name];
}
function parse(raw, fallback = {}) { try { return typeof raw === "string" ? JSON.parse(raw) : fallback; } catch { return fallback; } }
function fields(receipt) {
  return { lifecycle: receipt.statusName ?? receipt.status_name, execution: receipt.txExecutionResultName ?? receipt.tx_execution_result_name, consensus: receipt.resultName ?? receipt.result_name };
}
function genToAtto(value) {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * 10n ** 18n + BigInt(fraction.padEnd(18, "0").slice(0, 18));
}

const env = loadEnv(path.resolve(".env"));
const deploymentPath = path.resolve("deployments/bradbury.json");
const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
if (!deployment.version.startsWith("1.7.") || !/^0x[0-9a-fA-F]{40}$/.test(deployment.contractAddress || "")) throw new Error("Verified v1.7 deployment record required");
const CONTRACT = deployment.contractAddress;
const accounts = [1, 2, 3].map(index => createAccount(key(env, `ACCOUNT${index}_PRIVATE_KEY`)));
const [founder, builder, delegate] = accounts;
for (const [label, account] of [["founder", founder], ["builder", builder], ["delegate", delegate]]) {
  const expected = deployment.actors?.[label];
  if (!expected || account.address.toLowerCase() !== expected.toLowerCase()) {
    throw new Error(`${label} wallet does not match the verified deployment record`);
  }
}
const [founderClient, builderClient, delegateClient] = accounts.map(account => createClient({ chain: testnetBradbury, account }));
const originalBalance = genToAtto(deployment.budget.balanceBeforeAllBradburyWorkGEN);
const v17StartBalance = genToAtto(deployment.budget.balanceAfterV17DeploymentGEN);
const transactions = [];

async function budget() {
  const current = await founderClient.getBalance({ address: founder.address });
  const total = originalBalance > current ? originalBalance - current : 0n;
  const incremental = v17StartBalance > current ? v17StartBalance - current : 0n;
  if (total >= MAX_TOTAL_SPEND) throw new Error("0.2 GEN total Bradbury ceiling reached");
  if (incremental >= MAX_V17_INCREMENTAL_SPEND) throw new Error("0.07 GEN v1.7 incremental ceiling reached");
  return { total, incremental };
}
async function read(name, args = []) { return founderClient.readContract({ address: CONTRACT, functionName: name, args, stateStatus: "accepted" }); }
async function write(client, actor, name, args = [], value = 0n, label = name, relatedId = "") {
  await budget();
  const nonce = await client.getCurrentNonce({ address: actor.address });
  let hash;
  try { hash = await client.writeContract({ address: CONTRACT, functionName: name, args, value, consensusMaxRotations: 2 }); }
  catch (error) {
    if (String(error?.message || "").includes("Transaction reverted: EVM tx")) throw error;
    if (await client.getCurrentNonce({ address: actor.address }) !== nonce) throw new Error(`${name} may be submitted; refusing unsafe retry`, { cause: error });
    throw error;
  }
  let receipt;
  try { receipt = await client.waitForTransactionReceipt({ hash, status: TransactionStatus.ACCEPTED, interval: 1_000, retries: 420 }); }
  catch { receipt = await client.getTransaction({ hash }); }
  let result = fields(receipt);
  for (let poll = 0; poll < 180 && !["ACCEPTED", "FINALIZED", "UNDETERMINED", "CANCELED"].includes(result.lifecycle); poll += 1) {
    await new Promise(resolve => setTimeout(resolve, 5_000));
    receipt = await client.getTransaction({ hash });
    result = fields(receipt);
  }
  transactions.push({ hash, label, functionName: name, actor: actor.address, relatedId, ...result });
  console.log(JSON.stringify({ event: "WRITE", hash, label, actor: actor.address, ...result }));
  if (!["ACCEPTED", "FINALIZED"].includes(result.lifecycle) || result.execution !== "FINISHED_WITH_RETURN") throw new Error(`${name}: ${result.lifecycle} / ${result.execution}`);
  await budget();
  return hash;
}
async function waitFor(check, label, attempts = 60) {
  for (let i = 0; i < attempts; i += 1) { const value = await check(); if (value) return value; await new Promise(resolve => setTimeout(resolve, 2_000)); }
  throw new Error(`${label} did not become readable`);
}
async function finalized(client, hash, polls = 450) {
  for (let i = 0; i < polls; i += 1) {
    try {
      const result = fields(await client.getTransaction({ hash }));
      if (result.lifecycle === "FINALIZED") { if (result.execution !== "FINISHED_WITH_RETURN") throw new Error(`Finalized with ${result.execution}`); return result; }
      if (["UNDETERMINED", "CANCELED"].includes(result.lifecycle)) throw new Error(`Ended ${result.lifecycle}`);
    } catch (error) { if (i > 4) throw error; }
    await new Promise(resolve => setTimeout(resolve, 5_000));
  }
  throw new Error("Finalization timeout");
}

if (process.argv.includes("--preflight")) {
  const [balances, dao, members, proposals, obligations] = await Promise.all([
    Promise.all(accounts.map((account) => founderClient.getBalance({ address: account.address }))),
    read("get_dao").then(parse),
    read("get_ids", ["MEMBERS"]),
    read("get_ids", ["PROPOSALS"]),
    read("get_ids", ["OBLIGATIONS"]),
  ]);
  console.log(JSON.stringify({
    ok: true,
    network: "testnet-bradbury",
    chainId: 4221,
    contract: CONTRACT,
    balances: accounts.map((account, index) => ({ address: account.address, attoGEN: balances[index].toString() })),
    dao,
    counts: { members: members.length, proposals: proposals.length, obligations: obligations.length },
    budget: await budget(),
  }, (_, value) => typeof value === "bigint" ? value.toString() : value, 2));
  process.exit(0);
}

for (const [address, name, roles] of [[builder.address, "Anika Rao", "MEMBER|PROPOSER|VOTER"], [delegate.address, "Minh Tran", "MEMBER|VOTER|DELEGATE"]]) {
  if (await read("get_member", [address]) === "") await write(founderClient, founder, "add_member", [address, name, roles], 0n, `Add ${name}`);
}
let activity = Array.from(await read("get_activity"), item => parse(item));
if (!activity.some(item => item.kind === "DELEGATION_SET" && item.actor.toLowerCase() === builder.address.toLowerCase())) {
  await write(builderClient, builder, "set_delegation", [delegate.address], 0n, "Anika delegates future-round voting power to Minh");
}
let daoState = parse(await read("get_dao"));
if (BigInt(daoState.treasury.deposited) < TREASURY_DEPOSIT) {
  await write(founderClient, founder, "deposit", [], TREASURY_DEPOSIT - BigInt(daoState.treasury.deposited), "Fund the accountable release treasury");
}

const targetProposal = "P-2";
const title = "Stage and verify finality-safe GenLayer release guidance";
if ((await read("get_ids", ["PROPOSALS"])).length === 0) {
  await write(founderClient, founder, "create_proposal", [
    "Verify and fund finality-safe GenLayer release guidance",
    "Fund a contributor only after validators independently verify official GenLayer documentation describing how external EOA transfers are bound to parent transaction finality.",
    "GRANT", "Publish a reviewer-ready finality guidance note.", builder.address, GRANT_AMOUNT, 1n,
    JSON.stringify(["The official GenLayer Messages documentation must state that external messages can only execute on finalized parent transactions and cannot use accepted-state emission."]),
  ], 0n, "Founder drafts an initial single-milestone grant", "P-1");
  await waitFor(async () => (await read("get_ids", ["PROPOSALS"])).length === 1, "P-1");
}
let initialProposal = parse(await read("get_proposal", ["P-1"]));
if (initialProposal.status === "DRAFT") {
  await write(founderClient, founder, "submit_for_review", ["P-1"], 0n, "Founder triggers validator review of the initial P-1 design", "P-1");
  initialProposal = await waitFor(async () => { const state = parse(await read("get_proposal", ["P-1"])); return state.status !== "DRAFT" ? state : null; }, "P-1 review indexing");
}
if ((await read("get_ids", ["PROPOSALS"])).length === 1) {
  await write(founderClient, founder, "create_proposal", [
    title,
    "Fund two staged deliverables only after validators independently verify official GenLayer documentation about external-message finality and receipt execution semantics.",
    "GRANT",
    "Publish two reviewer-ready guidance notes backed by separate official GenLayer documentation checks.",
    builder.address,
    GRANT_AMOUNT,
    2n,
    JSON.stringify([
      "The official GenLayer Messages documentation must state that external messages can only execute on finalized parent transactions and cannot use accepted-state emission.",
      "The official GenLayer transaction documentation must distinguish lifecycle finality from successful contract execution results.",
    ]),
  ], 0n, "Founder remediates P-1 with a staged two-milestone grant", targetProposal);
  await waitFor(async () => (await read("get_ids", ["PROPOSALS"])).length === 2, targetProposal);
}
let proposalState = parse(await read("get_proposal", [targetProposal]));
let reviewHash = deployment.showcase?.p2?.reviewTransaction || "";
if (["DRAFT", "NEEDS_REVISION"].includes(proposalState.status)) {
  reviewHash = await write(founderClient, founder, "submit_for_review", [targetProposal], 0n, "Founder triggers constitutional consensus for remediated P-2", targetProposal);
  proposalState = await waitFor(async () => { const state = parse(await read("get_proposal", [targetProposal])); return state.status !== "DRAFT" ? state : null; }, "P-2 review indexing");
}
if (!["CONSTITUTION_COMPLIANT", "VOTING_ACTIVE", "PASSED", "OBLIGATIONS_ACTIVE"].includes(proposalState.status)) {
  throw new Error(`P-2 review requires further remediation: ${proposalState.status}`);
}
if (proposalState.status === "CONSTITUTION_COMPLIANT") {
  await write(founderClient, founder, "open_voting", [targetProposal], 0n, "Founder opens P-2 with a frozen voter snapshot", targetProposal);
  proposalState = await waitFor(async () => {
    const state = parse(await read("get_proposal", [targetProposal]));
    return state.status === "VOTING_ACTIVE" ? state : null;
  }, "P-2 voting-open indexing");
}
activity = Array.from(await read("get_activity"), item => parse(item));
if (proposalState.status === "VOTING_ACTIVE" && !activity.some(item => item.kind === "DELEGATION_REVOKED" && item.actor.toLowerCase() === builder.address.toLowerCase())) {
  await write(builderClient, builder, "revoke_delegation", [], 0n, "Anika revokes delegation for future rounds only", targetProposal);
}
if (proposalState.status === "VOTING_ACTIVE" && proposalState.for === "0") {
  await write(delegateClient, delegate, "cast_vote", [targetProposal, "FOR"], 0n, "Minh votes FOR with snapshotted delegated power", targetProposal);
  proposalState = await waitFor(async () => {
    const state = parse(await read("get_proposal", [targetProposal]));
    return BigInt(state.for || "0") >= 2n ? state : null;
  }, "P-2 delegated vote indexing");
}
if (proposalState.status === "VOTING_ACTIVE" && proposalState.for === "2") {
  await write(founderClient, founder, "cast_vote", [targetProposal, "FOR"], 0n, "Founder votes FOR P-2", targetProposal);
  proposalState = await waitFor(async () => {
    const state = parse(await read("get_proposal", [targetProposal]));
    return BigInt(state.for || "0") >= 3n ? state : null;
  }, "P-2 founder vote indexing");
}
if (proposalState.status === "VOTING_ACTIVE") {
  await write(founderClient, founder, "close_voting", [targetProposal], 0n, "Founder closes P-2 voting", targetProposal);
  proposalState = await waitFor(async () => {
    const state = parse(await read("get_proposal", [targetProposal]));
    return state.status !== "VOTING_ACTIVE" ? state : null;
  }, "P-2 close-voting indexing");
}
if (proposalState.status === "PASSED") {
  await write(founderClient, founder, "execute_proposal", [targetProposal], 0n, "Execute P-2 and reserve two staged obligations", targetProposal);
}
await waitFor(async () => (await read("get_ids", ["OBLIGATIONS"])).length === 2, "O-1 and O-2");
let obligationOuter = parse(await read("get_obligation", ["O-1"]));
let obligationState = parse(obligationOuter.obligation);
if (["PENDING", "NEEDS_EVIDENCE"].includes(obligationState.state)) {
  await write(builderClient, builder, "claim_obligation", ["O-1", EVIDENCE_URL], 0n, "Anika claims O-1 with official source evidence", "O-1");
  obligationOuter = await waitFor(async () => { const outer = parse(await read("get_obligation", ["O-1"])); return parse(outer.obligation).state === "CLAIMED" ? outer : null; }, "O-1 claim");
  obligationState = parse(obligationOuter.obligation);
}
let evaluationHash = deployment.showcase?.o1?.evaluationTransaction || "";
if (obligationState.state === "CLAIMED") {
  evaluationHash = await write(founderClient, founder, "evaluate_obligation", ["O-1"], 0n, "Founder triggers independent source-backed O-1 consensus", "O-1");
  await finalized(founderClient, evaluationHash);
  obligationOuter = await waitFor(async () => { const outer = parse(await read("get_obligation", ["O-1"])); return parse(outer.obligation).state === "COMPLETED_PENDING_FINALIZATION" ? outer : null; }, "O-1 completed verdict");
  obligationState = parse(obligationOuter.obligation);
}
if (obligationState.state === "COMPLETED_PENDING_FINALIZATION") {
  if (!/^0x[0-9a-fA-F]{64}$/.test(evaluationHash)) {
    throw new Error("Verified O-1 evaluation transaction hash is required before release");
  }
  await finalized(founderClient, evaluationHash);
}
let releaseHash = deployment.showcase?.o1?.releaseTransaction || "";
let releaseReceipt = { lifecycle: "", execution: "", consensus: "" };
if (obligationState.state === "COMPLETED_PENDING_FINALIZATION") {
  releaseHash = await write(founderClient, founder, "release_obligation", ["O-1"], 0n, "Founder commits the O-1 EOA transfer at finality", "O-1");
  releaseReceipt = await finalized(founderClient, releaseHash);
} else if (releaseHash) {
  releaseReceipt = fields(await founderClient.getTransaction({ hash: releaseHash }));
}
const finalObligation = parse(await read("get_obligation", ["O-1"]));
const finalDao = parse(await read("get_dao"));
const proposal = parse(await read("get_proposal", [targetProposal]));
const spend = await budget();
const evaluation = parse(finalObligation.evaluation);
if (proposal.eligible_snapshot !== "3" || BigInt(proposal.for) < 2n) throw new Error("Voting snapshot verification failed");
if (evaluation.outcome !== "COMPLETED" || evaluation.criterion_result !== "PASS" || !evaluation.evidence_excerpt) throw new Error("Source-backed evidence consensus verification failed");
if (parse(finalObligation.obligation).state !== "RELEASE_COMMITTED_ON_FINALIZATION") throw new Error("Release state verification failed");

console.log(`SEED_SUMMARY=${JSON.stringify({
  network: "testnet-bradbury", chainId: 4221, contract: CONTRACT,
  actors: { founder: founder.address, builder: builder.address, delegate: delegate.address },
  transactions, reviewHash, evaluationHash, releaseHash, releaseReceipt,
  proposal: { id: targetProposal, status: proposal.status, eligibleSnapshot: proposal.eligible_snapshot, votesFor: proposal.for },
  obligation: { id: "O-1", state: parse(finalObligation.obligation).state, outcome: evaluation.outcome, criterionResult: evaluation.criterion_result, evidenceExcerpt: evaluation.evidence_excerpt },
  treasury: finalDao.treasury,
  totalObservedOutflowAttoGEN: spend.total.toString(), incrementalV17OutflowAttoGEN: spend.incremental.toString(), withinTotalBudget: spend.total <= MAX_TOTAL_SPEND, withinV17Budget: spend.incremental <= MAX_V17_INCREMENTAL_SPEND,
})}`);
