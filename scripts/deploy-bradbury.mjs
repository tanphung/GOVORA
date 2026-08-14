import fs from "node:fs";
import path from "node:path";
import { createAccount, createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";
import { TransactionStatus } from "genlayer-js/types";

const MAX_TOTAL_SPEND_ATTO = 200_000_000_000_000_000n;
const constructorArgs = [
  "Govora Showcase",
  "GOV",
  "A public Bradbury DAO demonstrating constitution-driven accountable execution.",
  "Govora Showcase Constitution v1.7. Clause 1: funded grants must use staged milestone payments and independently verifiable public evidence. Clause 2: validator judgments never replace deterministic member voting or treasury controls. Clause 3: constitution amendments require a supermajority and two voting rounds. Clause 4: emergency powers are narrowly scoped and expire. Clause 5: public deliverables must remain accessible.",
];

function loadEnv(file) {
  const values = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)\s*$/);
    if (!match) continue;
    values[match[1]] = match[2].trim().replace(/^(['"])(.*)\1$/, "$2");
  }
  return values;
}

function receiptSummary(receipt) {
  return {
    status: receipt.statusName ?? receipt.status_name,
    execution:
      receipt.txExecutionResultName ?? receipt.tx_execution_result_name,
    consensus: receipt.resultName ?? receipt.result_name,
    contractAddress: receipt.contractAddress ?? receipt.recipient,
  };
}

function genToAtto(value) {
  const [whole, fraction = ""] = String(value).split(".");
  return BigInt(whole) * 10n ** 18n + BigInt(fraction.padEnd(18, "0").slice(0, 18));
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

const record = JSON.parse(
  fs.readFileSync(path.resolve("deployments/bradbury.json"), "utf8"),
);
const originalBalance = genToAtto(record.budget.balanceBeforeAllBradburyWorkGEN);
const client = createClient({ chain: testnetBradbury, account });
const balanceBefore = await client.getBalance({ address: account.address });
const priorSpend = originalBalance > balanceBefore ? originalBalance - balanceBefore : 0n;
if (priorSpend >= MAX_TOTAL_SPEND_ATTO) {
  throw new Error("0.2 GEN total Bradbury budget already reached");
}

const code = fs.readFileSync(path.resolve("contracts/govora.py"), "utf8");
if (!code.startsWith('# { "Depends": "py-genlayer:')) {
  throw new Error("Pinned GenVM dependency header is not on line 1");
}

const nonceBefore = await client.getCurrentNonce({ address: account.address });
const hash = await client.deployContract({
  code,
  args: constructorArgs,
  consensusMaxRotations: 2,
});
console.log(JSON.stringify({ event: "DEPLOY_SUBMITTED", hash, deployer: account.address }));

const nonceAfter = await client.getCurrentNonce({ address: account.address });
if (nonceAfter <= nonceBefore) {
  console.warn(JSON.stringify({ event: "NONCE_INDEX_PENDING", hash, nonceBefore, nonceAfter }));
}

let receipt = await client.waitForTransactionReceipt({
  hash,
  status: TransactionStatus.ACCEPTED,
  interval: 1_000,
  retries: 300,
});
for (let poll = 0; poll < 120; poll += 1) {
  const status = receipt.statusName ?? receipt.status_name;
  if (["FINALIZED", "UNDETERMINED", "CANCELED"].includes(status)) break;
  await new Promise((resolve) => setTimeout(resolve, 1_000));
  receipt = await client.getTransaction({ hash });
}

const summary = receiptSummary(receipt);
if (
  !["ACCEPTED", "FINALIZED"].includes(summary.status) ||
  summary.execution !== "FINISHED_WITH_RETURN" ||
  !/^0x[0-9a-fA-F]{40}$/.test(summary.contractAddress)
) {
  throw new Error(`Deployment ended with ${summary.status} / ${summary.execution}`);
}

const [schema, deployedCode, daoRaw, balanceAfter] = await Promise.all([
  client.getContractSchema(summary.contractAddress),
  client.getContractCode(summary.contractAddress),
  client.readContract({
    address: summary.contractAddress,
    functionName: "get_dao",
    args: [],
    stateStatus: "accepted",
  }),
  client.getBalance({ address: account.address }),
]);
const totalSpend = originalBalance > balanceAfter ? originalBalance - balanceAfter : 0n;
if (totalSpend > MAX_TOTAL_SPEND_ATTO) {
  throw new Error("Deployment pushed total Bradbury spend over 0.2 GEN");
}
const dao = JSON.parse(daoRaw);
if (dao.name !== "Govora Showcase" || !deployedCode.includes("class Govora")) {
  throw new Error("Deployed source or basic view verification failed");
}

console.log(
  `DEPLOY_SUMMARY=${JSON.stringify({
    network: "testnet-bradbury",
    chainId: 4221,
    deployer: account.address,
    hash,
    ...summary,
    schemaMethodCount: Object.keys(schema.methods ?? {}).length,
    sourceVerified: true,
    viewVerified: true,
    balanceBeforeAttoGEN: balanceBefore.toString(),
    balanceAfterAttoGEN: balanceAfter.toString(),
    totalObservedSpendAttoGEN: totalSpend.toString(),
  })}`,
);
