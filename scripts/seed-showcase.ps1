$ErrorActionPreference = 'Stop'
$networkHelp = genlayer network --help | Out-String
if ($networkHelp -match 'set \[network\]') {
  genlayer network set testnet-bradbury
} else {
  genlayer network testnet-bradbury
}
genlayer config get network

# The CLI eagerly converts any 20-byte 0x argument into Address calldata, while
# Govora intentionally accepts address-shaped strings at this ABI boundary.
# The JS seeder preserves string calldata, checks every accepted execution
# result, is idempotent, and stops at a 0.2 GEN observed-spend ceiling.
node scripts/seed-bradbury.mjs
