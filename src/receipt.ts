export type ReceiptLike = {
  statusName?: string;
  status_name?: string;
  txExecutionResultName?: string;
  tx_execution_result_name?: string;
};

export type ReceiptOutcome = {
  lifecycle: string;
  execution: string;
  kind: "finalized" | "accepted" | "failed" | "unresolved" | "pending";
};

export function classifyReceipt(receipt: ReceiptLike): ReceiptOutcome {
  const lifecycle = String(
    receipt.statusName ?? receipt.status_name ?? "UNKNOWN",
  ).toUpperCase();
  const execution = String(
    receipt.txExecutionResultName ??
      receipt.tx_execution_result_name ??
      "NOT_VOTED",
  ).toUpperCase();

  if (execution === "FINISHED_WITH_ERROR") {
    return { lifecycle, execution, kind: "failed" };
  }
  if (lifecycle === "FINALIZED" && execution === "FINISHED_WITH_RETURN") {
    return { lifecycle, execution, kind: "finalized" };
  }
  if (lifecycle === "ACCEPTED" && execution === "FINISHED_WITH_RETURN") {
    return { lifecycle, execution, kind: "accepted" };
  }
  if (
    [
      "UNDETERMINED",
      "CANCELED",
      "VALIDATORS_TIMEOUT",
      "LEADER_TIMEOUT",
    ].includes(lifecycle)
  ) {
    return { lifecycle, execution, kind: "unresolved" };
  }
  return { lifecycle, execution, kind: "pending" };
}
