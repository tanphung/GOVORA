import { createClient } from "genlayer-js";
import { testnetBradbury } from "genlayer-js/chains";

const [, , contract, deploymentTransaction] = process.argv;
if (!/^0x[0-9a-fA-F]{40}$/.test(contract ?? "")) {
  throw new Error("Usage: node scripts/verify-bradbury-deployment.mjs <contract> <deployment-tx>");
}
if (!/^0x[0-9a-fA-F]{64}$/.test(deploymentTransaction ?? "")) {
  throw new Error("A valid deployment transaction hash is required");
}

const client = createClient({ chain: testnetBradbury });
const withTimeout = (label, promise) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after 30 seconds`)), 30_000),
    ),
  ]);

const receipt = await withTimeout(
  "receipt",
  client.getTransaction({ hash: deploymentTransaction }),
);
const schema = await withTimeout("schema", client.getContractSchema(contract));
const code = await withTimeout("source", client.getContractCode(contract));
const daoRaw = await withTimeout(
  "get_dao",
  client.readContract({
    address: contract,
    functionName: "get_dao",
    args: [],
    stateStatus: "finalized",
  }),
);

const summary = {
  lifecycle: receipt.statusName ?? receipt.status_name,
  execution:
    receipt.txExecutionResultName ?? receipt.tx_execution_result_name,
  consensus: receipt.resultName ?? receipt.result_name,
  contractAddress: receipt.contractAddress ?? receipt.recipient,
};
const dao = JSON.parse(daoRaw);
const schemaMethodCount = Object.keys(schema.methods ?? {}).length;

if (summary.lifecycle !== "FINALIZED") {
  throw new Error(`Deployment is not finalized: ${summary.lifecycle}`);
}
if (summary.execution !== "FINISHED_WITH_RETURN") {
  throw new Error(`Deployment execution failed: ${summary.execution}`);
}
if (summary.contractAddress?.toLowerCase() !== contract.toLowerCase()) {
  throw new Error(`Receipt contract mismatch: ${summary.contractAddress}`);
}
if (!code.includes("class Govora") || !code.includes("voting_snapshot_power")) {
  throw new Error("Deployed source does not match the v1.7 contract shape");
}
if (dao.name !== "Govora Showcase" || schemaMethodCount !== 21) {
  throw new Error("Schema or get_dao verification failed");
}

console.log(
  JSON.stringify(
    {
      ok: true,
      network: "testnet-bradbury",
      chainId: 4221,
      contract,
      deploymentTransaction,
      ...summary,
      schemaMethodCount,
      sourceVerified: true,
      getDaoVerified: true,
      dao,
    },
    null,
    2,
  ),
);
process.exit(0);
