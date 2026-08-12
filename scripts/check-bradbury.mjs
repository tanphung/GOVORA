import fs from "node:fs";
import path from "node:path";
import { createAccount, createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";

const CONTRACT = "0x820B8a56Da5481B9e024D02391af86129F07a64B";
const DEPLOY_TX =
  "0xd1ee8d0a0244aded330633e985a589ffd030d6bdeb7eb37c67b50278ab90c3c3";
const P1_REVIEW_TX =
  "0xf91db57a2bb3a230ecebbfc1f5d07fadb80a2cfef72dfa7b82eba5305ab4d36c";
const P2_REVIEW_TX =
  "0x5fe146983a2900cb5cfe6428b36cad85140ed0faa0d71f62240a1b9ef6b5935b";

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
