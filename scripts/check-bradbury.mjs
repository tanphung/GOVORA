import fs from "node:fs";
import path from "node:path";
import { createAccount, createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";

const CONTRACT = "0x445BaC61B9F4aC611df2B5B2F7F0CcDe46C47940";
const DEPLOY_TX =
  "0x181c16f8d0f411daa9ebbf0a22b53f8799e45be890b1bfa796220a116f487d2f";
const P1_REVIEW_TX =
  "0xd65c11267d2b78fc1dd4c2f53ffa758ded8edb44a8f9e877403f793d48136fe3";
const P2_REVIEW_TX =
  "0x9db767e0d406fb57ea2f0909f7c73aa859785366c6ed776f9118d79ad68cdfef";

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

function receiptSummary(receipt) {
  return {
    status: receipt.statusName ?? receipt.status_name,
    statusCode: receipt.status,
    previousStatus: receipt.previousStatus ?? receipt.previous_status,
    consensus:
      receipt.resultName ??
      receipt.result_name ??
      receipt.consensusResultName ??
      receipt.consensus_result_name,
    execution:
      receipt.txExecutionResultName ?? receipt.tx_execution_result_name,
    activator: receipt.activator,
    timestamps: receipt.timestamps,
  };
}

async function safeQueuePosition(client, hash) {
  try {
    return await client.getTransactionQueuePosition({ hash });
  } catch {
    return null;
  }
}

async function dynamicStatus(hash) {
  const response = await fetch(testnetBradbury.rpcUrls.default.http[0], {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      method: "gen_getTransactionStatus",
      params: [{ txId: hash }],
      id: 1,
    }),
  });
  const payload = await response.json();
  return payload.result ?? { error: payload.error?.message ?? "unknown" };
}

async function recentAccountTransactions(address) {
  try {
    const response = await fetch(testnetBradbury.rpcUrls.default.http[0], {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "sim_getTransactionsForAddress",
        params: [address, "from"],
        id: 2,
      }),
    });
    const payload = await response.json();
    const rows = Array.isArray(payload.result) ? payload.result : [];
    return rows.slice(-8).map((row) => ({
      hash: row.hash ?? row.id,
      status: row.status_name ?? row.statusName ?? row.status,
      execution:
        row.tx_execution_result_name ??
        row.txExecutionResultName ??
        row.execution_result,
      createdAt: row.created_at ?? row.timestamps?.Created,
    }));
  } catch {
    return [];
  }
}

const env = loadEnv(path.resolve(".env"));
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
const [
  balance,
  currentNonce,
  deploy,
  p1Review,
  p2Review,
  p2DynamicStatus,
  p2QueuePosition,
  recentTransactions,
  daoRaw,
  proposalIds,
] =
  await Promise.all([
    client.getBalance({ address: account.address }),
    client.getCurrentNonce({ address: account.address }),
    client.getTransaction({ hash: DEPLOY_TX }),
    client.getTransaction({ hash: P1_REVIEW_TX }),
    client.getTransaction({ hash: P2_REVIEW_TX }),
    dynamicStatus(P2_REVIEW_TX),
    safeQueuePosition(client, P2_REVIEW_TX),
    recentAccountTransactions(account.address),
    client.readContract({
      address: CONTRACT,
      functionName: "get_dao",
      args: [],
      stateStatus: "accepted",
    }),
    client.readContract({
      address: CONTRACT,
      functionName: "get_ids",
      args: ["PROPOSALS"],
      stateStatus: "accepted",
    }),
  ]);

const proposals = [];
for (const id of Array.from(proposalIds, String)) {
  const raw = await client.readContract({
    address: CONTRACT,
    functionName: "get_proposal",
    args: [id],
    stateStatus: "accepted",
  });
  proposals.push(parseJson(raw, { id }));
}

console.log(
  JSON.stringify(
    {
      network: "testnet-bradbury",
      chainId: 4221,
      account: account.address,
      balanceAttoGEN: balance.toString(),
      currentNonce,
      contract: CONTRACT,
      deploy: receiptSummary(deploy),
      p1Review: receiptSummary(p1Review),
      p2Review: receiptSummary(p2Review),
      p2DynamicStatus,
      p2QueuePosition,
      recentTransactions,
      dao: parseJson(daoRaw, {}),
      proposals,
    },
    null,
    2,
  ),
);
