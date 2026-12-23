import * as bokuweb from "@bokuweb/zstd-wasm";
import { Zstd } from "@hpcc-js/wasm-zstd";
import { ZstdCodec } from "zstd-codec";
import { ZSTDDecoder } from "zstddec";

import type { Codec } from "./suite";

export const LEVELS = [1, 3, 9];

/** These compile Wasm from bytes, which Workers don't allow. */
export async function wasm(path?: string): Promise<Record<string, Codec>> {
  await (bokuweb.init as (path?: string) => Promise<void>)(path);
  let hpcc = await Zstd.load();
  let simple = await new Promise<ZstdCodec.Simple>((resolve) =>
    ZstdCodec.run((zstd) => resolve(new zstd.Simple())),
  );
  let zstddec = new ZSTDDecoder();
  await zstddec.init();
  return {
    zstddec: { decode: (data, size) => zstddec.decode(data, size) },
    "@bokuweb/zstd-wasm": {
      encode: (data, level) => bokuweb.compress(data, level),
      decode: (data) => bokuweb.decompress(data),
      levels: LEVELS,
    },
    "@hpcc-js/wasm-zstd": {
      encode: (data, level) => hpcc.compress(data, level),
      decode: (data) => hpcc.decompress(data),
      levels: LEVELS,
    },
    "zstd-codec": {
      encode: (data, level) => simple.compress(data, level),
      decode: (data) => simple.decompress(data),
      // It runs out of memory at level 9.
      levels: [1, 3],
    },
  };
}
