import * as fzstd from "fzstd";

import { Decoder } from "../../dist/decode.js";
import { Encoder } from "../../dist/encode.js";

export type Data = Uint8Array<ArrayBuffer>;

export type Row = {
  library: string;
  task: string;
  ms: number;
  bytes: number;
};

type Output = Uint8Array | Promise<Uint8Array>;

export type Codec = {
  /** Leave out if the library only decodes. */
  encode?: (data: Data, level: number) => Output;
  decode: (data: Data, size: number) => Output;
  /** Leave out if the library has no levels. */
  levels?: number[];
};

export type Input = {
  groups: Record<string, Data>;
  encode: WebAssembly.Module;
  decode: WebAssembly.Module;
  extra?: Record<string, Codec>;
  now?: () => Promise<number>;
};

/** Checks and times every library over the same files. */
export async function run(input: Input): Promise<Row[]> {
  let { groups, extra, now = async () => performance.now() } = input;
  let encoder = new Encoder(input.encode);
  let decoder = new Decoder(input.decode);
  let codecs: Record<string, Codec> = {
    "@lukeed/zstd": {
      encode: (data) => encoder.encode(data),
      decode: (data) => decoder.decode(data),
    },
    fzstd: { decode: (data) => fzstd.decompress(data) },
    ...extra,
  };
  let rows: Row[] = [];
  for (let [library, { encode, decode, levels = [0] }] of Object.entries(
    codecs,
  )) {
    for (let [group, file] of Object.entries(groups)) {
      let inputs = parse(file);
      for (let { data, packed } of inputs)
        if (!same(await decode(packed, data.length), data))
          throw new Error(`${library} decodes ${group} wrong`);
      let ms = await time(now, async () => {
        for (let { data, packed } of inputs) await decode(packed, data.length);
      });
      rows.push({ library, task: `decode ${group}`, ms, bytes: 0 });
      if (!encode) continue;
      for (let level of levels) {
        let bytes = 0;
        for (let { data } of inputs) {
          let output = await encode(data, level);
          bytes += output.length;
          if (!same(fzstd.decompress(output), data))
            throw new Error(`${library} encodes ${group} wrong`);
        }
        let ms = await time(now, async () => {
          for (let { data } of inputs) await encode(data, level);
        });
        let task = `encode ${group}${level ? ` ${level}` : ""}`;
        rows.push({ library, task, ms, bytes });
      }
    }
  }
  return rows;
}

function parse(file: Data) {
  let view = new DataView(file.buffer, file.byteOffset, file.byteLength);
  let output: { data: Data; packed: Data }[] = [];
  let at = 4;
  for (let n = view.getUint32(0, true); n > 0; n--) {
    let size = view.getUint32(at, true);
    let length = view.getUint32(at + 4, true);
    at += 8;
    let data = file.slice(at, (at += size));
    let packed = file.slice(at, (at += length));
    output.push({ data, packed });
  }
  return output;
}

/** The median of at least 7 runs and 400 ms, after a 200 ms warm-up. */
async function time(now: () => Promise<number>, call: () => Promise<void>) {
  let start = await now();
  do await call();
  while ((await now()) - start < 200);
  let samples: number[] = [];
  let total = 0;
  while (samples.length < 7 || (total < 400 && samples.length < 1000)) {
    let from = await now();
    await call();
    let ms = (await now()) - from;
    samples.push(ms);
    total += ms;
  }
  return samples.sort((a, b) => a - b)[samples.length >> 1];
}

function same(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  for (let n = 0; n < a.length; n++) if (a[n] !== b[n]) return false;
  return true;
}
