import { expect, test } from "bun:test";
import { constants, zstdCompressSync, zstdDecompressSync } from "node:zlib";

import { DecodeError, Decoder } from "../dist/decode.js";
import { bytes, random, SAMPLES, seeded } from "./fixtures";

let decoder = await Decoder.init();
let packed = pack(SAMPLES.text, 3);

for (let [name, data] of Object.entries(SAMPLES))
  for (let level of [-5, 1, 3, 9, 15, 19, 22])
    test(`decodes ${name} from node:zlib at level ${level}`, () => {
      expect(decoder.decode(pack(data, level))).toEqual(data);
    });

test("decodes a long window", () => {
  let part = random(3_000_000, 9);
  let data = bytes(Buffer.concat([part, part]));
  let long = bytes(
    zstdCompressSync(data, {
      params: {
        [constants.ZSTD_c_compressionLevel]: 3,
        [constants.ZSTD_c_windowLog]: 25,
        [constants.ZSTD_c_enableLongDistanceMatching]: 1,
      },
    }),
  );
  expect(long.length).toBeLessThan(3_100_000);
  expect(Buffer.compare(decoder.decode(long), data)).toBe(0);
});

test("joins frames, and skips skippable ones", () => {
  let skip = Uint8Array.of(0x50, 0x2a, 0x4d, 0x18, 3, 0, 0, 0, 1, 2, 3);
  let file = bytes(
    Buffer.concat([skip, pack(SAMPLES.short, 3), skip, pack(SAMPLES.byte, 3)]),
  );
  expect(decoder.decode(file)).toEqual(
    bytes(Buffer.concat([SAMPLES.short, SAMPLES.byte])),
  );
});

test("read finds the end", () => {
  let frames = Object.values(SAMPLES).map((data) => pack(data, 3));
  let file = bytes(Buffer.concat([...frames, random(50, 4)]));
  let offset = 0;
  for (let [n, sample] of Object.values(SAMPLES).entries()) {
    let { data, end } = decoder.read(file, offset);
    expect(data).toEqual(sample);
    expect(end).toBe(offset + frames[n].length);
    offset = end;
  }
  expect(code(() => decoder.read(file, offset))).toBe("corrupt");
});

test("limit", () => {
  let size = SAMPLES.text.length;
  expect(decoder.decode(packed, { limit: size })).toEqual(SAMPLES.text);
  expect(code(() => decoder.decode(packed, { limit: size - 1 }))).toBe("limit");
  let two = bytes(Buffer.concat([packed, packed]));
  expect(code(() => decoder.decode(two, { limit: size * 2 - 1 }))).toBe(
    "limit",
  );
  for (let limit of [-1, 1.5, NaN, 2 ** 31])
    expect(() => decoder.decode(packed, { limit })).toThrow(RangeError);
});

test("bad input", () => {
  for (let n = 1; n < packed.length; n += 97)
    expect(code(() => decoder.decode(packed.subarray(0, n)))).toBe("truncated");
  let checked = pack(SAMPLES.text, 3, true);
  checked[checked.length - 1] ^= 1;
  expect(code(() => decoder.decode(checked))).toBe("checksum");
  expect(code(() => decoder.decode(SAMPLES.text))).toBe("corrupt");
});

test("damaged input agrees with node:zlib, and leaves the decoder usable", () => {
  let next = seeded(11);
  let small = pack(SAMPLES.text.subarray(0, 3000), 3, true);
  for (let n = 0; n < 20_000; n++) {
    let bad = small.slice();
    for (let k = next(3); k >= 0; k--) bad[next(bad.length)] = next(256);
    let want = attempt(() =>
      bytes(zstdDecompressSync(bad, { maxOutputLength: 1_000_000 })),
    );
    let reason: string | undefined;
    let got = attempt(() => {
      reason = code(() => decoder.decode(bad, { limit: 1_000_000 }));
      return reason ? undefined : decoder.decode(bad, { limit: 1_000_000 });
    });
    // Bun returns partial output for a truncated frame, where Node throws.
    if (reason !== "truncated") expect(got).toEqual(want);
  }
  expect(decoder.decode(packed)).toEqual(SAMPLES.text);
});

function pack(data: Uint8Array, level: number, checksum = false) {
  return bytes(
    zstdCompressSync(data, {
      params: {
        [constants.ZSTD_c_compressionLevel]: level,
        [constants.ZSTD_c_checksumFlag]: Number(checksum),
      },
    }),
  );
}

function attempt(call: () => Uint8Array | undefined) {
  try {
    return call();
  } catch {
    return;
  }
}

function code(call: () => unknown) {
  try {
    call();
  } catch (error) {
    if (error instanceof DecodeError) return error.code;
    throw error;
  }
}
