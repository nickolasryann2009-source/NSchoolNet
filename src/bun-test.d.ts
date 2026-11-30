// Minimal typing for bun's test runner so app typecheck passes without full bun types.
declare module "bun:test" {
  export const describe: (name: string, fn: () => void) => void;
  export const it: (name: string, fn: () => void | Promise<void>) => void;
  export const test: typeof it;
  export function expect(value: unknown): any;
}
