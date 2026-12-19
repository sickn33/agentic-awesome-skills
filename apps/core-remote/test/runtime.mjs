import { readFileSync } from "node:fs";

// Wrangler exposes imported .bin files as an ArrayBuffer.
export default Uint8Array.from(readFileSync(new URL("../dist/catalog.bin", import.meta.url))).buffer;

export class DurableObject {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }
}
