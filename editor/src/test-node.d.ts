// The few Node APIs the specs use (the editor has no @types/node and gets no new dependency).
declare module 'node:child_process' {
  export function execFileSync(file: string, args: string[]): Uint8Array;
}
declare module 'node:fs' {
  export function mkdtempSync(prefix: string): string;
  export function rmSync(path: string, options: { recursive: boolean; force: boolean }): void;
  export function writeFileSync(path: string, data: Uint8Array): void;
}
declare module 'node:os' {
  export function tmpdir(): string;
}
declare module 'node:path' {
  export function join(...parts: string[]): string;
}
