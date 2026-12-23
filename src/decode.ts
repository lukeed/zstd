import find from "#decode";

import { Engine } from "./engine.js";

import type { Bytes } from "./engine.js";

type Exports = {
  decode(pointer: number, length: number, one: number, limit: number): number;
};

export type Options = {
  /**
   * The most bytes to produce. Larger output throws a `"limit"` error.
   *
   * @default 1073741824
   */
  limit?: number;
};

export type Frame = {
  data: Bytes;
  /** The offset of the first byte after the frame. */
  end: number;
};

export type Code =
  "corrupt" | "truncated" | "checksum" | "limit" | "dictionary" | "window";

const CODES: Code[] = [
  "corrupt",
  "truncated",
  "checksum",
  "limit",
  "dictionary",
  "window",
];
const LIMIT = 1024 * 1024 * 1024;

const MESSAGES: Record<Code, string> = {
  corrupt: "Invalid compressed data",
  truncated: "Compressed data ended early",
  checksum: "Checksum does not match",
  limit: "Output is larger than the limit",
  dictionary: "Dictionaries are not supported",
  window: "The window is too large",
};

/** Thrown for bad input. Check `code` to tell the reasons apart. */
export class DecodeError extends Error {
  code: Code;

  constructor(code: Code) {
    super(MESSAGES[code]);
    this.name = "DecodeError";
    this.code = code;
  }
}

/**
 * Decompresses Zstandard data.
 *
 * ```ts
 * import { Decoder } from "@lukeed/zstd/decode";
 *
 * let decoder = await Decoder.init();
 * let data = decoder.decode(bytes);
 * ```
 */
export class Decoder {
  #engine: Engine<Exports>;

  /** Use a module that you compiled yourself. Prefer `Decoder.init()`. */
  constructor(wasm: WebAssembly.Module) {
    this.#engine = new Engine(wasm);
  }

  /** Find and compile the package's own `decode.wasm`. */
  static async init(): Promise<Decoder> {
    return new Decoder(await find());
  }

  /** Decompress all frames (RFC 8878). It joins them, and skips skippable ones. */
  decode(bytes: Uint8Array, options: Options = {}): Bytes {
    let { code, data } = this.#run(bytes, false, options);
    if (code < 0) throw new DecodeError(CODES[-code - 1]);
    return data;
  }

  /**
   * Decompress the frame that starts at `offset`, and find where it ends. Use
   * this when other data follows the frame.
   *
   * ```ts
   * let { data, end } = decoder.read(file, 12);
   * ```
   */
  read(bytes: Uint8Array, offset = 0, options: Options = {}): Frame {
    check("offset", offset, bytes.length);
    let rest = bytes.length - offset;
    // Copy only a window of the input, so many small frames in one large buffer stay fast.
    let span = Math.min(rest, 65536);
    while (true) {
      let input = bytes.subarray(offset, offset + span);
      let { code, data } = this.#run(input, true, options);
      if (code >= 0) return { data, end: offset + code };
      let reason = CODES[-code - 1];
      if (reason !== "truncated" || span === rest)
        throw new DecodeError(reason);
      span = Math.min(rest, span * 8);
    }
  }

  #run(input: Uint8Array, one: boolean, { limit = LIMIT }: Options) {
    check("limit", limit, 0x7fffffff);
    return this.#engine.run(input, (wasm, pointer, length) =>
      wasm.decode(pointer, length, Number(one), limit),
    );
  }
}

function check(name: string, value: number, max: number) {
  if (!Number.isInteger(value) || value < 0 || value > max)
    throw new RangeError(`Invalid ${name}: ${value}`);
}
