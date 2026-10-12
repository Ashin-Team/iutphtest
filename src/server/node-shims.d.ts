declare module "node:http" {
  import type { Readable, Writable } from "node:stream";

  export type IncomingHttpHeaders = Record<string, string | string[] | undefined>;

  export interface IncomingMessage {
    method?: string;
    url?: string;
    headers: IncomingHttpHeaders;
    socket?: { remoteAddress?: string };
  }

  export interface ServerResponse {
    statusCode: number;
    headersSent: boolean;
    setHeader(name: string, value: string | number | readonly string[]): this;
    getHeader(name: string): string | number | string[] | undefined;
    writeHead(
      statusCode: number,
      headers?: Record<string, string | number | readonly string[]>,
    ): this;
    end(chunk?: string | Uint8Array): this;
  }

  export type RequestListener = (
    req: IncomingMessage,
    res: ServerResponse,
  ) => void | Promise<void>;

  export interface AddressInfo {
    address: string;
    family: string;
    port: number;
  }

  export interface Server {
    listen(port?: number, hostname?: string, listeningListener?: () => void): this;
    close(callback?: (err?: Error) => void): this;
    address(): AddressInfo | string | null;
    on(event: string, listener: (...args: unknown[]) => void): this;
  }

  export function createServer(requestListener?: RequestListener): Server;
}

declare module "node:fs" {
  export function existsSync(path: string): boolean;
  export function readFileSync(path: string, encoding: "utf8" | "utf-8"): string;
}

declare module "node:fs/promises" {
  export interface Stats {
    isFile(): boolean;
    isDirectory(): boolean;
    size: number;
    mtime: Date;
  }
  export function stat(path: string): Promise<Stats>;
  export function readFile(path: string): Promise<Uint8Array>;
  export function readFile(path: string, encoding: "utf8" | "utf-8"): Promise<string>;
}

declare module "node:path" {
  export const sep: string;
  export function resolve(...paths: string[]): string;
  export function join(...paths: string[]): string;
  export function extname(path: string): string;
  export function dirname(path: string): string;
  export function relative(from: string, to: string): string;
  export function isAbsolute(path: string): boolean;
}

declare module "node:url" {
  export function fileURLToPath(url: string | URL): string;
}

declare module "node:stream" {
  export class Readable {}
  export class Writable {}
}

interface NodeProcess {
  env: Record<string, string | undefined>;
  cwd(): string;
  argv: string[];
  exit(code?: number): never;
  on(event: string, listener: (...args: unknown[]) => void): this;
}

declare var process: NodeProcess;

interface BufferInstance extends Uint8Array {
  toString(encoding?: "utf8" | "utf-8" | "hex" | "base64"): string;
}

declare var Buffer: {
  from(data: ArrayBuffer | Uint8Array | string, encoding?: string): BufferInstance;
  byteLength(string: string, encoding?: "utf8" | "utf-8"): number;
};
