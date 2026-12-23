import find from "#encode";

import { Engine } from "./engine.js";

import type { Bytes } from "./engine.js";

type Exports = {
  encode(pointer: number, length: number): void;
};

/**
 * Compresses data as Zstandard.
 *
 * ```ts
 * import { Encoder } from "@lukeed/zstd/encode";
 *
 * let encoder = await Encoder.init();
 * let bytes = encoder.encode(data);
 * ```
 */
export class Encoder {
  #engine: Engine<Exports>;

  /** Use a module that you compiled yourself. Prefer `Encoder.init()`. */
  constructor(wasm: WebAssembly.Module) {
    this.#engine = new Engine(wasm);
  }

  /** Find and compile the package's own `encode.wasm`. */
  static async init(): Promise<Encoder> {
    return new Encoder(await find());
  }

  /** Compress to one Zstandard frame (RFC 8878). */
  encode(data: Uint8Array): Bytes {
    return this.#engine.run(data, (wasm, pointer, length) =>
      wasm.encode(pointer, length),
    ).data;
  }
}
