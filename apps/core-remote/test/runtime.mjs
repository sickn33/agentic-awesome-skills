import { readFileSync } from "node:fs";

// Wrangler exposes imported .bin files as an ArrayBuffer.
const file = new URL(import.meta.url).searchParams.has("topics") ? "../dist/topics.bin" : "../dist/catalog.bin";
export default Uint8Array.from(readFileSync(new URL(file, import.meta.url))).buffer;

export class DurableObject {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }
}
