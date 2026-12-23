import { readFile } from "node:fs/promises";
import * as zlib from "node:zlib";

import { run } from "./suite";
import { LEVELS, wasm } from "./wasm";

let read = async (path: string) =>
  new Uint8Array(await readFile(new URL(path, import.meta.url)));
let compile = async (name: string) =>
  WebAssembly.compile(await read(`../../../dist/${name}.wasm`));

let rows = await run({
  groups: {
    large: await read("../data/large.bin"),
    small: await read("../data/small.bin"),
  },
  encode: await compile("encode"),
  decode: await compile("decode"),
  extra: {
    ...(await wasm()),
    "node:zlib": {
      encode: (data, level) =>
        zlib.zstdCompressSync(data, {
          params: { [zlib.constants.ZSTD_c_compressionLevel]: level },
        }),
      decode: (data) => zlib.zstdDecompressSync(data),
      levels: LEVELS,
    },
  },
});
console.log(JSON.stringify(rows));
