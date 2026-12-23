import { expect, test } from "bun:test";
import { constants, zstdDecompressSync } from "node:zlib";

import { Encoder } from "../dist/encode.js";
import { bytes, random, SAMPLES, seeded } from "./fixtures";

let encoder = await Encoder.init();

for (let [name, data] of Object.entries(SAMPLES))
  test(`node:zlib decodes ${name}`, () => {
    expect(bytes(zstdDecompressSync(encoder.encode(data)))).toEqual(data);
  });

test("compresses", () => {
  expect(encoder.encode(SAMPLES.text).length).toBeLessThan(
    SAMPLES.text.length / 3,
  );
  expect(encoder.encode(SAMPLES.zeros).length).toBeLessThan(100);
  expect(encoder.encode(SAMPLES.noise).length).toBeLessThan(
    SAMPLES.noise.length + 32,
  );
});

test("node:zlib decodes every size to 600, and mixed data", () => {
  for (let size = 0; size <= 600; size++) {
    let data = SAMPLES.text.subarray(size, size * 2);
    expect(bytes(zstdDecompressSync(encoder.encode(data)))).toEqual(
      bytes(data),
    );
  }
  let next = seeded(7);
  for (let seed = 0; seed < 60; seed++) {
    let parts: Uint8Array[] = [];
    for (let n = next(12); n >= 0; n--) {
      let from = next(SAMPLES.text.length);
      parts.push(
        [
          random(next(40_000), seed),
          SAMPLES.text.subarray(from, from + next(90_000)),
          new Uint8Array(next(200_000)).fill(next(256)),
        ][next(3)],
      );
    }
    let data = bytes(Buffer.concat(parts));
    let output = bytes(zstdDecompressSync(encoder.encode(data)));
    expect(Buffer.compare(output, data)).toBe(0);
  }
});

test("browsers accept large output", () => {
  let data = bytes(Buffer.alloc(20 * 1024 * 1024, SAMPLES.text));
  let packed = encoder.encode(data);
  let params = { [constants.ZSTD_d_windowLogMax]: 23 };
  let output = zstdDecompressSync(packed, { params });
  expect(Buffer.compare(output, data)).toBe(0);
});

test("small output has a small header", () => {
  let header = (size: number) =>
    encoder.encode(random(size, 1)).length - size - 3 - 4;
  expect([header(10), header(1000), header(70_000)]).toEqual([6, 7, 9]);
});

test("works on a view into a larger buffer", () => {
  let view = SAMPLES.text.subarray(100, 5000);
  expect(encoder.encode(view)).toEqual(encoder.encode(view.slice()));
});

test("exports both halves together", async () => {
  let zstd = await import("../dist/index.js");
  let encoder = await zstd.Encoder.init();
  let decoder = await zstd.Decoder.init();
  let data = new TextEncoder().encode("hello");
  expect(decoder.decode(encoder.encode(data))).toEqual(data);
});
