import fs from "node:fs";
import path from "node:path";
import { createAccount, generatePrivateKey } from "genlayer-js";

const envPath = path.resolve(".env");
if (!fs.existsSync(envPath)) throw new Error(".env is required");
let content = fs.readFileSync(envPath, "utf8");

function readKey(name) {
  const match = content.match(new RegExp(`^\\s*${name}=(.*)$`, "m"));
  return match?.[1]?.trim().replace(/^(['"])(.*)\1$/, "$2") || "";
}

for (const name of ["ACCOUNT2_PRIVATE_KEY", "ACCOUNT3_PRIVATE_KEY"]) {
  let key = readKey(name);
  if (!/^0x[0-9a-fA-F]{64}$/.test(key)) {
    key = generatePrivateKey();
    content = `${content.trimEnd()}\n${name}=${key}\n`;
  }
}

fs.writeFileSync(envPath, content, { encoding: "utf8", mode: 0o600 });
const accounts = [1, 2, 3].map(index => {
  const key = readKey(`ACCOUNT${index}_PRIVATE_KEY`);
  if (!/^0x[0-9a-fA-F]{64}$/.test(key)) throw new Error(`ACCOUNT${index}_PRIVATE_KEY is missing or invalid`);
  return { slot: index, address: createAccount(key).address };
});
console.log(JSON.stringify({ prepared: true, accounts }, null, 2));
