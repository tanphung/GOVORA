param(
  [Parameter(Mandatory = $true)][string]$Name,
  [Parameter(Mandatory = $true)][string]$Symbol,
  [Parameter(Mandatory = $true)][string]$Description,
  [Parameter(Mandatory = $true)][string]$Constitution
)

$ErrorActionPreference = 'Stop'
genvm-lint check contracts/govora.py --json
pytest tests/direct/ -v
npm run build
$networkHelp = genlayer network --help | Out-String
if ($networkHelp -match 'set \[network\]') {
  genlayer network set testnet-bradbury
} else {
  genlayer network testnet-bradbury
}
genlayer config get network
genlayer account
genlayer deploy --contract contracts/govora.py --fee-value 50000000000000000 --args $Name $Symbol $Description $Constitution

# Copy the actual CLI output, verify the receipt is FINISHED_WITH_RETURN, then
# record its address/hash in deployments/bradbury.json and .env.local manually.
# Do not place a private key in either file.
