// Minimal typings for the two node:fs functions the manifest test uses (no @types/node dependency).
declare module 'node:fs' {
  export function existsSync(path: URL): boolean;
  export function readFileSync(path: URL): { readUInt32BE(offset: number): number };
}
