export const BRADBURY_CHAIN_ID = 4221;
export const BRADBURY_EXPLORER = "https://explorer-bradbury.genlayer.com";

export function configuredDeployment(value: string | undefined): value is `0x${string}` {
  return Boolean(value && /^0x[a-fA-F0-9]{40}$/.test(value));
}
