import { describe, expect, it } from "vitest";
import { BRADBURY_CHAIN_ID, configuredDeployment } from "./config";

describe("production network configuration", () => {
  it("pins Govora to Bradbury", () => expect(BRADBURY_CHAIN_ID).toBe(4221));
  it("accepts only a complete contract address", () => {
    expect(configuredDeployment("0x1111111111111111111111111111111111111111")).toBe(true);
    expect(configuredDeployment("mock-contract")).toBe(false);
    expect(configuredDeployment(undefined)).toBe(false);
  });
});
