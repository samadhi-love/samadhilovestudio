// Types for the stand-ins scripts/test-director.mjs puts in place of sign-in, storage and the AI provider.
declare module "director-stubs" {
  export const __stub: {
    signedIn: boolean; key: string; sent: any[];
    provider: (url: string, init?: RequestInit) => Promise<Response>;
    reset(): void; count(): number; setCount(n: number): void;
  };
}
