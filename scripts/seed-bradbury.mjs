import fs from "node:fs";
import path from "node:path";
import { createAccount, createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";
import { TransactionStatus } from "genlayer-js/types";
import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";

const CONTRACT = "0x820B8a56Da5481B9e024D02391af86129F07a64B";
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const MAX_TOTAL_SPEND_ATTO = 200_000_000_000_000_000n;
const DEMO_WALLET_REFILL_THRESHOLD = 1_000_000_000_000_000n; // refill only below 0.001 GEN
const DEMO_WALLET_TARGET = 3_000_000_000_000_000n; // 0.003 GEN each
const TREASURY_DEPOSIT = 6_000_000_000_000_000n; // 0.006 GEN
const GRANT_AMOUNT = 4_000_000_000_000_000n; // two 0.002 GEN tranches

function loadEnv(file) {
  const values = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)\s*$/);
    if (match) values[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  return values;
}
function parse(raw, fallback = {}) {
  try { return typeof raw === "string" ? JSON.parse(raw) : fallback; } catch { return fallback; }
}
function genToAtto(value) {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * 10n ** 18n + BigInt(fraction.padEnd(18, "0").slice(0, 18));
}
function receiptFields(receipt) {
  return {
    lifecycle: receipt.statusName ?? receipt.status_name,
    execution: receipt.txExecutionResultName ?? receipt.tx_execution_result_name,
    consensus: receipt.resultName ?? receipt.result_name,
  };
}
function requireKey(env, name) {
  const key = env[name];
  if (!/^0x[0-9a-fA-F]{64}$/.test(key || "")) throw new Error(`${name} is missing or invalid`);
  return key;
}

const env = loadEnv(path.resolve(".env"));
const deployment = JSON.parse(fs.readFileSync(path.resolve("deployments/bradbury.json"), "utf8"));
const keys = [1, 2, 3].map(index => requireKey(env, `ACCOUNT${index}_PRIVATE_KEY`));
const accounts = keys.map(key => createAccount(key));
const [founder, builder, delegate] = accounts;
if (env.EXPECTED_WALLET_ADDRESS && founder.address.toLowerCase() !== env.EXPECTED_WALLET_ADDRESS.toLowerCase()) throw new Error("Founder key does not match EXPECTED_WALLET_ADDRESS");

const clients = accounts.map(account => createClient({ chain: testnetBradbury, account }));
const [founderClient, builderClient, delegateClient] = clients;
const originalFounderBalance = genToAtto(deployment.budget.balanceBeforeAllBradburyWorkGEN);
const transactions = [];
const fundingTransactions = [];

async function enforceBudget() {
  const current = await founderClient.getBalance({ address: founder.address });
  const outflow = originalFounderBalance > current ? originalFounderBalance - current : 0n;
  if (outflow >= MAX_TOTAL_SPEND_ATTO) throw new Error("0.2 GEN total Bradbury budget reached");
  return outflow;
}
async function read(functionName, args = []) {
  return founderClient.readContract({ address: CONTRACT, functionName, args, stateStatus: "accepted" });
}
async function readProposal(id) { return parse(await read("get_proposal", [id])); }
async function readObligation(id) { return parse(await read("get_obligation", [id])); }

async function writeAs(client, actor, functionName, args = [], value = 0n, label = functionName, relatedId = "") {
  await enforceBudget();
  const nonceBefore = await client.getCurrentNonce({ address: actor.address });
  let hash;
  try {
    hash = await client.writeContract({ address: CONTRACT, functionName, args, value, consensusMaxRotations: 2 });
  } catch (error) {
    const nonceAfter = await client.getCurrentNonce({ address: actor.address });
    if (nonceAfter !== nonceBefore) throw new Error(`${functionName} may be submitted; nonce advanced, refusing retry`, { cause: error });
    throw error;
  }
  let receipt;
  try { receipt = await client.waitForTransactionReceipt({ hash, status: TransactionStatus.ACCEPTED, interval: 1_000, retries: 360 }); }
  catch { receipt = await client.getTransaction({ hash }); }
  const result = receiptFields(receipt);
  transactions.push({ hash, label, functionName, actor: actor.address, relatedId, ...result });
  console.log(JSON.stringify({ event: "WRITE", hash, label, actor: actor.address, ...result }));
  if (!["ACCEPTED", "FINALIZED"].includes(result.lifecycle) || result.execution !== "FINISHED_WITH_RETURN") throw new Error(`${functionName} ended with ${result.lifecycle} / ${result.execution}`);
  await enforceBudget();
  return hash;
}
async function waitForState(check, label, attempts = 30) {
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const value = await check();
    if (value) return value;
    await new Promise(resolve => setTimeout(resolve, 2_000));
  }
  throw new Error(`${label} did not become readable`);
}
async function waitForFinalized(client, hash, maxPolls = 120) {
  let consecutiveErrors = 0;
  for (let poll = 0; poll < maxPolls; poll += 1) {
    try {
      const receipt = await client.getTransaction({ hash });
      const result = receiptFields(receipt);
      consecutiveErrors = 0;
      if (result.lifecycle === "FINALIZED") {
        if (result.execution !== "FINISHED_WITH_RETURN") throw new Error(`Finalized with ${result.execution}`);
        return result;
      }
      if (["UNDETERMINED", "CANCELED"].includes(result.lifecycle)) throw new Error(`Transaction ended ${result.lifecycle}`);
    } catch (error) {
      consecutiveErrors += 1;
      if (consecutiveErrors >= 5) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 5_000));
  }
  return null;
}
async function findProposal(title) {
  const ids = Array.from(await read("get_ids", ["PROPOSALS"]), String);
  for (const id of ids) {
    const outer = await readProposal(id);
    if (parse(outer.proposal).title === title) return id;
  }
  return "";
}

// Native EVM transfers fund only the minimum needed for the two demo actors.
const publicClient = createPublicClient({ chain: testnetBradbury, transport: http(testnetBradbury.rpcUrls.default.http[0]) });
const founderWallet = createWalletClient({ account: privateKeyToAccount(keys[0]), chain: testnetBradbury, transport: http(testnetBradbury.rpcUrls.default.http[0]) });
for (const actor of [builder, delegate]) {
  const balance = await publicClient.getBalance({ address: actor.address });
  if (balance < DEMO_WALLET_REFILL_THRESHOLD) {
    await enforceBudget();
    const value = DEMO_WALLET_TARGET - balance;
    const hash = await founderWallet.sendTransaction({ to: actor.address, value });
    const receipt = await publicClient.waitForTransactionReceipt({ hash, confirmations: 1, timeout: 120_000 });
    if (receipt.status !== "success") throw new Error(`Funding ${actor.address} failed`);
    fundingTransactions.push({ hash, actor: founder.address, recipient: actor.address, valueAttoGEN: value.toString(), status: receipt.status });
    console.log(JSON.stringify({ event: "DEMO_WALLET_FUNDED", hash, recipient: actor.address, valueAttoGEN: value.toString() }));
  }
}

const memberProfiles = [
  [builder.address, "Anika Rao", "MEMBER|PROPOSER|VOTER"],
  [delegate.address, "Minh Tran", "MEMBER|VOTER|DELEGATE"],
];
for (const profile of memberProfiles) {
  if (await read("get_member", [profile[0]]) === "") await writeAs(founderClient, founder, "add_member", profile, 0n, `Add ${profile[1]}`);
}
const currentActivity = Array.from(await read("get_activity"), item => parse(item));
const delegationAlreadySet = currentActivity.some(item => item.kind === "DELEGATION_SET" && item.actor.toLowerCase() === builder.address.toLowerCase());
if (!delegationAlreadySet) await writeAs(builderClient, builder, "set_delegation", [delegate.address], 0n, "Delegate Anika's vote to Minh");

const handbookTitle = "Adopt the evidence-first contributor handbook";
let p1 = await findProposal(handbookTitle);
if (!p1) {
  await writeAs(builderClient, builder, "create_proposal", [
    handbookTitle,
    "Adopt an evidence-first handbook that explains how Govora separates validator judgment from deterministic voting, treasury accounting, and frontend rendering.",
    "GENERAL",
    "Adopt the reviewer-facing Govora contributor handbook as the DAO operating reference.",
    ZERO_ADDRESS, 0n, 0n, "[]",
  ], 0n, "Anika drafts contributor handbook proposal");
  p1 = await waitForState(() => findProposal(handbookTitle), "P-1");
}
let p1State = await readProposal(p1);
if (["DRAFT", "NEEDS_REVISION"].includes(p1State.status)) {
  await writeAs(builderClient, builder, "submit_for_review", [p1], 0n, "Anika submits P-1 constitutional review", p1);
  p1State = await waitForState(async () => { const state = await readProposal(p1); return state.status !== "DRAFT" ? state : null; }, "P-1 review state");
}
if (p1State.status === "CONSTITUTION_COMPLIANT") { await writeAs(founderClient, founder, "open_voting", [p1], 0n, "Founder opens P-1 voting", p1); p1State = await readProposal(p1); }
if (p1State.status === "VOTING_ACTIVE" && p1State.for === "0") {
  await writeAs(delegateClient, delegate, "cast_vote", [p1, "FOR"], 0n, "Minh votes FOR with delegated weight", p1);
  p1State = await readProposal(p1);
}
if (p1State.status === "VOTING_ACTIVE" && p1State.for === "2") { await writeAs(founderClient, founder, "cast_vote", [p1, "FOR"], 0n, "Founder votes FOR", p1); p1State = await readProposal(p1); }
if (p1State.status === "VOTING_ACTIVE") { await writeAs(founderClient, founder, "close_voting", [p1], 0n, "Founder closes P-1 voting", p1); p1State = await readProposal(p1); }
if (p1State.status === "PASSED") { await writeAs(founderClient, founder, "execute_proposal", [p1], 0n, "Execute P-1", p1); p1State = await readProposal(p1); }

let dao = parse(await read("get_dao"));
if (BigInt(dao.treasury.deposited) < TREASURY_DEPOSIT) {
  await writeAs(founderClient, founder, "deposit", [], TREASURY_DEPOSIT - BigInt(dao.treasury.deposited), "Fund accountable grant treasury");
  dao = parse(await read("get_dao"));
}

const grantTitle = "Curate two authoritative Bradbury onboarding checks";
let p2 = await findProposal(grantTitle);
const criteria = [
  "Milestone 1 is complete only if the submitted official GenLayer documentation states that Testnet Bradbury accounts are funded through the official GenLayer testnet faucet.",
  "Milestone 2 is complete only if the submitted official GenLayer documentation describes Accepted and Finalized as distinct transaction lifecycle states.",
];
if (!p2) {
  await writeAs(builderClient, builder, "create_proposal", [
    grantTitle,
    "Compensate a contributor for curating two falsifiable onboarding checks against authoritative GenLayer sources. Each tranche is independently claimable and validator-adjudicated.",
    "GRANT",
    "Curate authoritative funding and transaction-finality references for Bradbury contributors.",
    builder.address, GRANT_AMOUNT, 2n, JSON.stringify(criteria),
  ], 0n, "Anika drafts two-milestone research grant");
  p2 = await waitForState(() => findProposal(grantTitle), "P-2");
}
let p2State = await readProposal(p2);
if (["DRAFT", "NEEDS_REVISION"].includes(p2State.status)) {
  await writeAs(delegateClient, delegate, "submit_for_review", [p2], 0n, "Minh submits P-2 constitutional review", p2);
  p2State = await waitForState(async () => { const state = await readProposal(p2); return state.status !== "DRAFT" ? state : null; }, "P-2 review state");
}
if (p2State.status === "CONSTITUTION_COMPLIANT") { await writeAs(founderClient, founder, "open_voting", [p2], 0n, "Founder opens P-2 voting", p2); p2State = await readProposal(p2); }
if (p2State.status === "VOTING_ACTIVE" && p2State.for === "0") {
  await writeAs(delegateClient, delegate, "cast_vote", [p2, "FOR"], 0n, "Minh votes FOR with delegated weight", p2);
  p2State = await readProposal(p2);
}
if (p2State.status === "VOTING_ACTIVE" && p2State.for === "2") { await writeAs(founderClient, founder, "cast_vote", [p2, "FOR"], 0n, "Founder votes FOR", p2); p2State = await readProposal(p2); }
if (p2State.status === "VOTING_ACTIVE") { await writeAs(founderClient, founder, "close_voting", [p2], 0n, "Founder closes P-2 voting", p2); p2State = await readProposal(p2); }
if (p2State.status === "PASSED") { await writeAs(founderClient, founder, "execute_proposal", [p2], 0n, "Execute P-2 and create obligations", p2); p2State = await readProposal(p2); }

const obligationIds = Array.from(await read("get_ids", ["OBLIGATIONS"]), String);
const o1 = obligationIds[0];
let o1State = o1 ? await readObligation(o1) : null;
let evaluationFinalized = false;
let releaseHash = "";
let childTransactions = [];
if (o1State) {
  let obligation = parse(o1State.obligation);
  if (["PENDING", "NEEDS_EVIDENCE"].includes(obligation.state)) {
    await writeAs(builderClient, builder, "claim_obligation", [o1, "https://raw.githubusercontent.com/genlayerlabs/genlayer-docs/main/pages/developers/intelligent-contracts/features/value-transfers.mdx"], 0n, "Anika remediates O-1 with raw official evidence", o1);
    o1State = await waitForState(async () => { const state = await readObligation(o1); return parse(state.obligation).state === "CLAIMED" ? state : null; }, "O-1 remediated claim"); obligation = parse(o1State.obligation);
  }
  if (obligation.state === "CLAIMED") {
    const evaluationHash = await writeAs(delegateClient, delegate, "evaluate_obligation", [o1], 0n, "Minh triggers independent O-1 web evaluation", o1);
    const finalized = await waitForFinalized(delegateClient, evaluationHash, 120);
    evaluationFinalized = Boolean(finalized);
    o1State = await readObligation(o1); obligation = parse(o1State.obligation);
  }
  if (obligation.state === "COMPLETED_PENDING_FINALIZATION") {
    const completedEvaluationHash = deployment.showcase?.o1?.completedEvaluation;
    if (completedEvaluationHash) {
      const receipt = await delegateClient.getTransaction({ hash: completedEvaluationHash });
      const result = receiptFields(receipt);
      evaluationFinalized = result.lifecycle === "FINALIZED" && result.execution === "FINISHED_WITH_RETURN";
    }
  }
  if (evaluationFinalized && obligation.state === "COMPLETED_PENDING_FINALIZATION") {
    releaseHash = await writeAs(founderClient, founder, "release_obligation", [o1], 0n, "Founder releases finalized O-1 tranche", o1);
    const releaseFinalized = await waitForFinalized(founderClient, releaseHash, 120);
    if (releaseFinalized) {
      childTransactions = await founderClient.getTriggeredTransactionIds({ hash: releaseHash });
      for (const hash of childTransactions) {
        const childReceipt = await founderClient.getTransaction({ hash });
        const child = receiptFields(childReceipt);
        if (child.lifecycle !== "FINALIZED" || child.execution !== "FINISHED_WITH_RETURN") throw new Error(`Child transfer ${hash} not successful`);
      }
    }
  }
}

const finalFounderBalance = await founderClient.getBalance({ address: founder.address });
const totalOutflow = originalFounderBalance > finalFounderBalance ? originalFounderBalance - finalFounderBalance : 0n;
const balances = await Promise.all(accounts.map(async account => ({ address: account.address, balanceAttoGEN: (await founderClient.getBalance({ address: account.address })).toString() })));
const finalObligations = await Promise.all(obligationIds.map(async id => { const outer = await readObligation(id); return { id, obligation: parse(outer.obligation), evaluation: parse(outer.evaluation) }; }));
console.log(`SEED_SUMMARY=${JSON.stringify({
  network: "testnet-bradbury", chainId: 4221, contract: CONTRACT,
  actors: { founder: founder.address, builder: builder.address, delegate: delegate.address },
  balances, fundingTransactions, transactions, p1: { id: p1, status: p1State.status }, p2: { id: p2, status: p2State.status },
  obligations: finalObligations, evaluationFinalized, releaseHash, childTransactions,
  totalObservedOutflowAttoGEN: totalOutflow.toString(), totalObservedOutflowGEN: Number(totalOutflow) / 1e18,
  withinBudget: totalOutflow <= MAX_TOTAL_SPEND_ATTO,
})}`);
