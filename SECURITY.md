# Security policy

Report suspected vulnerabilities privately to the repository maintainer. Do not publish private keys, full exploit instructions, or unredacted user evidence. Include reproduction steps, affected contract address (if deployed), and transaction hashes where safe.

The current `npm audit --omit=dev` report has upstream high-severity findings in the `genlayer-js` transitive ESLint dependency chain with no available npm fix. Do not suppress it; re-audit when upgrading the SDK.
