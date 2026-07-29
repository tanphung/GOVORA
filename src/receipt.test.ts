import { describe, expect, it } from "vitest";
import { classifyReceipt } from "./receipt";

describe("classifyReceipt", () => {
  it("distinguishes accepted execution from finality", () => {
    expect(
      classifyReceipt({
        statusName: "ACCEPTED",
        txExecutionResultName: "FINISHED_WITH_RETURN",
      }).kind,
    ).toBe("accepted");
  });

  it("recognizes finalized execution", () => {
    expect(
      classifyReceipt({
        status_name: "FINALIZED",
        tx_execution_result_name: "FINISHED_WITH_RETURN",
      }).kind,
    ).toBe("finalized");
  });

  it("does not treat finalized execution errors as success", () => {
    expect(
      classifyReceipt({
        statusName: "FINALIZED",
        txExecutionResultName: "FINISHED_WITH_ERROR",
      }).kind,
    ).toBe("failed");
  });

  it("surfaces undetermined consensus", () => {
    expect(
      classifyReceipt({
        statusName: "UNDETERMINED",
        txExecutionResultName: "FINISHED_WITH_RETURN",
      }).kind,
    ).toBe("unresolved");
  });

  it("keeps nonterminal receipts pending", () => {
    expect(classifyReceipt({ statusName: "COMMITTING" }).kind).toBe("pending");
  });
});
