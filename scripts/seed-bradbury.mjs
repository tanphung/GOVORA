import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { createAccount, createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";
import { TransactionStatus } from "genlayer-js/types";

const CONTRACT = "0x445BaC61B9F4aC611df2B5B2F7F0CcDe46C47940";
const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";
const MAX_TOTAL_SPEND_ATTO = 200_000_000_000_000_000n;

function loadEnv(file) {
  const values = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)\s*$/);
    if (!match) continue;
    values[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  return values;
}

function parseJson(raw, fallback) {
  try {
    return typeof raw === "string" ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function genToAtto(value) {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * 10n ** 18n + BigInt(fraction.padEnd(18, "0").slice(0, 18));
}

const env = loadEnv(path.resolve(".env"));
const deploymentRecord = JSON.parse(
  fs.readFileSync(path.resolve("deployments/bradbury.json"), "utf8"),
);
const key = env.ACCOUNT1_PRIVATE_KEY;
if (!key || !/^0x[0-9a-fA-F]{64}$/.test(key)) {
  throw new Error("ACCOUNT1_PRIVATE_KEY is missing or invalid in .env");
}

const account = createAccount(key);
if (
  env.EXPECTED_WALLET_ADDRESS &&
  account.address.toLowerCase() !== env.EXPECTED_WALLET_ADDRESS.toLowerCase()
) {
  throw new Error("ACCOUNT1_PRIVATE_KEY does not match EXPECTED_WALLET_ADDRESS");
}

const client = createClient({ chain: testnetBradbury, account });
const startBalance = await client.getBalance({ address: account.address });
const originalBalance = genToAtto(
  deploymentRecord.budget.balanceBeforeAllBradburyWorkGEN,
);
const transactions = [];

async function totalSpendSoFar() {
  const current = await client.getBalance({ address: account.address });
  return originalBalance > current ? originalBalance - current : 0n;
}

async function write(functionName, args, value = 0n) {
  if ((await totalSpendSoFar()) >= MAX_TOTAL_SPEND_ATTO) {
    throw new Error("0.2 GEN total Bradbury budget reached; refusing another transaction");
  }

  let hash;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const nonceBefore = await client.getCurrentNonce({ address: account.address });
    try {
      hash = await client.writeContract({
        address: CONTRACT,
        functionName,
        args,
        value,
        consensusMaxRotations: 2,
      });
      break;
    } catch (error) {
      const nonceAfter = await client.getCurrentNonce({ address: account.address });
      if (nonceAfter !== nonceBefore) {
        throw new Error(
          `${functionName} may have been submitted because the account nonce advanced; refusing an automatic retry`,
          { cause: error },
        );
      }
      if (attempt === 4) throw error;
      console.log(JSON.stringify({ functionName, gatewayRetry: attempt }));
      await new Promise((resolve) => setTimeout(resolve, 8_000));
    }
  }
  let receipt;
  try {
    receipt = await client.waitForTransactionReceipt({
      hash,
      status: TransactionStatus.ACCEPTED,
      interval: 1_000,
      retries: 240,
    });
  } catch {
    receipt = await client.getTransaction({ hash });
  }
  for (let poll = 0; poll < 240; poll += 1) {
    const lifecycle = receipt.statusName ?? receipt.status_name;
    if (["ACCEPTED", "FINALIZED", "UNDETERMINED", "CANCELED"].includes(lifecycle)) {
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 1_000));
    receipt = await client.getTransaction({ hash });
  }
  const execution =
    receipt.txExecutionResultName ?? receipt.tx_execution_result_name;
  const status = receipt.statusName ?? receipt.status_name;
  transactions.push({ functionName, hash, status, execution });
  console.log(JSON.stringify({ functionName, hash, status, execution }));

  if (!["ACCEPTED", "FINALIZED"].includes(status) || execution !== "FINISHED_WITH_RETURN") {
    throw new Error(`${functionName} ended with ${status} / ${execution}`);
  }
  if ((await totalSpendSoFar()) > MAX_TOTAL_SPEND_ATTO) {
    throw new Error("Total Bradbury spend exceeded the 0.2 GEN safety budget");
  }
  return hash;
}

async function read(functionName, args = []) {
  return client.readContract({
    address: CONTRACT,
    functionName,
    args,
    stateStatus: "accepted",
  });
}

async function guardKnownReview(hash, proposalId) {
  if (!hash) return false;
  const receipt = await client.getTransaction({ hash });
  const status = receipt.statusName ?? receipt.status_name;
  const execution =
    receipt.txExecutionResultName ?? receipt.tx_execution_result_name;
  const active = [
    "PENDING",
    "PROPOSING",
    "COMMITTING",
    "REVEALING",
    "APPEAL_COMMITTING",
    "APPEAL_REVEALING",
    "READY_TO_FINALIZE",
    "VALIDATORS_TIMEOUT",
    "LEADER_TIMEOUT",
  ];
  console.log(
    JSON.stringify({
      functionName: "submit_for_review",
      proposalId,
      existingHash: hash,
      status,
      execution,
    }),
  );
  if (active.includes(status)) {
    throw new Error(
      `Existing ${proposalId} review is still ${status}; refusing a duplicate transaction`,
    );
  }
  if (
    ["ACCEPTED", "FINALIZED"].includes(status) &&
    execution === "FINISHED_WITH_RETURN"
  ) {
    for (let attempt = 0; attempt < 12; attempt += 1) {
      const proposal = parseJson(await read("get_proposal", [proposalId]), {});
      if (!["DRAFT", "NEEDS_REVISION"].includes(proposal.status)) return true;
      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }
    if (status === "FINALIZED") {
      console.log(
        JSON.stringify({
          proposalId,
          finalizedWithoutStateChange: true,
          action: "submit_new_review",
        }),
      );
      return false;
    }
    throw new Error(
      `Existing ${proposalId} review succeeded but accepted state is not indexed yet`,
    );
  }
  return false;
}

async function findProposalByTitle(title) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const ids = Array.from(await read("get_ids", ["PROPOSALS"]), String);
    for (const id of ids) {
      const record = parseJson(await read("get_proposal", [id]), {});
      const proposal = parseJson(record.proposal, {});
      if (proposal.title === title) return id;
    }
    if (attempt < 11) {
      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }
  }
  return "";
}

const members = [
  ["0x1111111111111111111111111111111111111111", "Mira Patel", "MEMBER|PROPOSER|VOTER"],
  ["0x2222222222222222222222222222222222222222", "Jon Bell", "MEMBER|VOTER|DELEGATE"],
  ["0x3333333333333333333333333333333333333333", "Sora Chen", "MEMBER|TREASURY_STEWARD|VOTER"],
];

for (const member of members) {
  const current = await read("get_member", [member[0]]);
  if (current === "") {
    await write("add_member", member);
  }
}

const showcaseTitle = "Publish the Govora public governance handbook";
let proposalIds = Array.from(await read("get_ids", ["PROPOSALS"]), String);
let showcaseId = await findProposalByTitle(showcaseTitle);

if (!showcaseId) {
  await write("create_proposal", [
    showcaseTitle,
    "Publish a reviewer-ready governance handbook explaining Govora's constitutional review, voting, treasury, and evidence accountability flow.",
    "GENERAL",
    "Publish the handbook in the project documentation and keep it publicly reviewable.",
    ZERO_ADDRESS,
    0n,
    0n,
  ]);
  showcaseId = await findProposalByTitle(showcaseTitle);
  if (!showcaseId) throw new Error("P-1 was accepted but is not readable");
}

let showcase = parseJson(await read("get_proposal", [showcaseId]), {});
if (["DRAFT", "NEEDS_REVISION"].includes(showcase.status)) {
  await write("submit_for_review", [showcaseId]);
  showcase = parseJson(await read("get_proposal", [showcaseId]), {});
}
if (showcase.status === "CONSTITUTION_COMPLIANT") {
  await write("open_voting", [showcaseId]);
  showcase = parseJson(await read("get_proposal", [showcaseId]), {});
}
if (showcase.status === "VOTING_ACTIVE" && showcase.for === "0") {
  await write("cast_vote", [showcaseId, "FOR"]);
  showcase = parseJson(await read("get_proposal", [showcaseId]), {});
}
if (showcase.status === "VOTING_ACTIVE") {
  await write("close_voting", [showcaseId]);
  showcase = parseJson(await read("get_proposal", [showcaseId]), {});
}
if (showcase.status === "PASSED") {
  await write("execute_proposal", [showcaseId]);
  showcase = parseJson(await read("get_proposal", [showcaseId]), {});
}

const grantTitle = "Fund a two-milestone Govora onboarding pilot";
let grantId = await findProposalByTitle(grantTitle);
if (!grantId) {
  await write("create_proposal", [
    grantTitle,
    "Demonstrate milestone-bound accountability for a small onboarding pilot without releasing treasury funds during automated seeding.",
    "GRANT",
    "Deliver a public onboarding guide and a reviewer checklist in two independently verifiable milestones.",
    account.address,
    10_000_000_000_000_000n,
    2n,
  ]);
  grantId = await findProposalByTitle(grantTitle);
  if (!grantId) throw new Error("Grant proposal was accepted but is not readable");
}

let dao = parseJson(await read("get_dao"), {});
if (BigInt(dao.treasury?.deposited ?? "0") < 20_000_000_000_000_000n) {
  await write("deposit", [], 20_000_000_000_000_000n);
  dao = parseJson(await read("get_dao"), {});
}

let grant = parseJson(await read("get_proposal", [grantId]), {});
if (["DRAFT", "NEEDS_REVISION"].includes(grant.status)) {
  const knownReview =
    deploymentRecord.showcase?.p2?.id === grantId
      ? deploymentRecord.showcase.p2.reviewTransaction
      : "";
  const alreadyReviewed = await guardKnownReview(knownReview, grantId);
  if (!alreadyReviewed) await write("submit_for_review", [grantId]);
  grant = parseJson(await read("get_proposal", [grantId]), {});
}
if (grant.status === "CONSTITUTION_COMPLIANT") {
  await write("open_voting", [grantId]);
  grant = parseJson(await read("get_proposal", [grantId]), {});
}
if (grant.status === "VOTING_ACTIVE" && grant.for === "0") {
  await write("cast_vote", [grantId, "FOR"]);
  grant = parseJson(await read("get_proposal", [grantId]), {});
}
if (grant.status === "VOTING_ACTIVE") {
  await write("close_voting", [grantId]);
  grant = parseJson(await read("get_proposal", [grantId]), {});
}
if (grant.status === "PASSED") {
  await write("execute_proposal", [grantId]);
  grant = parseJson(await read("get_proposal", [grantId]), {});
}

const obligationIds = Array.from(await read("get_ids", ["OBLIGATIONS"]), String);
const finalBalance = await client.getBalance({ address: account.address });
const spent = startBalance > finalBalance ? startBalance - finalBalance : 0n;
const summary = {
  network: "testnet-bradbury",
  chainId: 4221,
  account: account.address,
  contract: CONTRACT,
  startBalanceAttoGEN: startBalance.toString(),
  finalBalanceAttoGEN: finalBalance.toString(),
  observedSpendAttoGEN: spent.toString(),
  observedSpendGEN: Number(spent) / 1e18,
  totalObservedSpendAttoGEN: (originalBalance > finalBalance ? originalBalance - finalBalance : 0n).toString(),
  showcaseId,
  showcaseStatus: showcase.status,
  grantId,
  grantStatus: grant.status,
  obligationIds,
  transactions,
};
console.log(`SEED_SUMMARY=${JSON.stringify(summary)}`);
