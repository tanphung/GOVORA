import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { spawn } from "node:child_process";
import { createAccount, createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";

const REVIEW_TX =
  "0x13e11d8d2de8088e3fd2d9cf034934281b83aad760bd7fc82d08a4ccf519cd23";
const POLL_MS = 15_000;
const DEADLINE_MS = 45 * 60 * 1_000;

function loadEnv(file) {
  const values = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)\s*$/);
    if (!match) continue;
    values[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  return values;
}

async function status(hash) {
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
  if (!payload.result) {
    throw new Error(payload.error?.message ?? "Unable to read transaction status");
  }
  return payload.result;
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

const startedAt = Date.now();
let finalizeHash = "";
let finalizeAttempts = 0;
let nextFinalizeAttemptAt = 0;
let lastStatus = "";
while (Date.now() - startedAt < DEADLINE_MS) {
  const current = await status(REVIEW_TX);
  const normalized = String(current.status)
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .replaceAll(" ", "_")
    .toUpperCase();
  if (normalized !== lastStatus) {
    console.log(
      JSON.stringify({
        reviewTransaction: REVIEW_TX,
        status: current.status,
        statusCode: current.statusCode,
      }),
    );
    lastStatus = normalized;
  }
  if (normalized === "FINALIZED") break;
  if (
    normalized === "READY_TO_FINALIZE" &&
    !finalizeHash &&
    finalizeAttempts < 3 &&
    Date.now() >= nextFinalizeAttemptAt
  ) {
    finalizeAttempts += 1;
    try {
      finalizeHash = await client.finalizeTransaction({
        account,
        txId: REVIEW_TX,
      });
      console.log(
        JSON.stringify({
          action: "finalize_undetermined_review",
          reviewTransaction: REVIEW_TX,
          finalizeHash,
          attempt: finalizeAttempts,
        }),
      );
    } catch (error) {
      nextFinalizeAttemptAt = Date.now() + 30_000;
      console.log(
        JSON.stringify({
          action: "finalize_retry",
          reviewTransaction: REVIEW_TX,
          attempt: finalizeAttempts,
          error: error instanceof Error ? error.message : "unknown error",
        }),
      );
    }
  }
  await new Promise((resolve) => setTimeout(resolve, POLL_MS));
}

const finalStatus = await status(REVIEW_TX);
if (String(finalStatus.status).toUpperCase() !== "FINALIZED") {
  throw new Error(
    `Review did not finalize before the monitor deadline: ${finalStatus.status}`,
  );
}

console.log(
  JSON.stringify({
    action: "resume_idempotent_seed",
    reviewTransaction: REVIEW_TX,
  }),
);

const child = spawn(process.execPath, ["scripts/seed-bradbury.mjs"], {
  cwd: process.cwd(),
  stdio: "inherit",
});
const exitCode = await new Promise((resolve) => {
  child.on("exit", (code) => resolve(code ?? 1));
  child.on("error", () => resolve(1));
});
if (exitCode !== 0) {
  throw new Error(`Idempotent seed exited with code ${exitCode}`);
}
