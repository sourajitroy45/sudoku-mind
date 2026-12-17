// Minimal typings for the Node built-ins used by build scripts.
// Avoids adding @types/node, which is not on the approved package list.
declare module 'node:fs' {
  export function writeFileSync(path: string, data: string | Uint8Array): void;
  export function readFileSync(path: string): Uint8Array;
  export function mkdirSync(path: string, opts?: { recursive?: boolean }): void;
}
declare module 'node:url' {
  export function fileURLToPath(url: string | URL): string;
}
declare module 'node:path' {
  export function dirname(p: string): string;
  export function join(...parts: string[]): string;
}
declare module 'node:zlib' {
  export function deflateSync(data: Uint8Array): Uint8Array;
}
