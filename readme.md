# zstd

Fast Zstandard compression in WebAssembly. It runs the same in browsers, Workers, Node, Bun & Deno. No dependencies, ESM only.

The codec isn't mine! It's the standard library of [Blood](https://github.com/anomalyco/blood), compiled to WebAssembly. This package adds a typed API around it.

> **Heads up:** Blood is pre-alpha, so treat this as experimental.

## Install

```sh
bun add @lukeed/zstd
```

## Usage

```ts
import * as zstd from "@lukeed/zstd";

let encoder = await zstd.Encoder.init();
let decoder = await zstd.Decoder.init();

let packed = encoder.encode(new TextEncoder().encode("hello"));
let data = decoder.decode(packed);
```

Only `init` is async. Create one instance and reuse it.

### Encode or decode only

Each half has its own WebAssembly file, and outside Workers it only loads when you call `init`. Bundlers drop the JavaScript you don't use.

But Wrangler uploads both WebAssembly files if you import `@lukeed/zstd`, even if you only use one. So in a Worker, import the half you need:

```ts
import { Decoder } from "@lukeed/zstd/decode";
```

| Import                | WebAssembly |  gzip | brotli |
| --------------------- | ----------: | ----: | -----: |
| `@lukeed/zstd/encode` |       68 KB | 29 KB |  25 KB |
| `@lukeed/zstd/decode` |       99 KB | 37 KB |  30 KB |

### Loading WebAssembly

`init` finds the `.wasm` file for you:

- Workers use `import source`, the [new standard way](https://github.com/tc39/proposal-source-phase-imports).
- Node & Deno use it too, and read the file from disk if they're too old for it.
- Bun reads the file from disk.
- Browsers fetch it.

If that doesn't suit your setup, pass a compiled module instead. With `import source`:

```ts
import source wasm from "@lukeed/zstd/decode.wasm";

let decoder = new Decoder(wasm);
```

In a browser, when you serve the file yourself:

```ts
let decoder = new Decoder(
  await WebAssembly.compileStreaming(fetch("/decode.wasm")),
);
```

## API

### `Encoder.init()` or `new Encoder(wasm)`

- `encode(data)` returns one Zstandard frame.

There's no level to pick. Blood has one setting, which lands between levels 3 & 9 of the C library in size.

### `Decoder.init()` or `new Decoder(wasm)`

- `decode(bytes, options?)` decodes a whole file. It joins multiple frames & skips skippable ones.
- `read(bytes, offset?, options?)` decodes the one frame at `offset` and returns `{ data, end }`, where `end` is the offset after it.

`options.limit` caps the output, and defaults to 1 GiB. Set it lower for input you don't trust.

### Errors

Bad input throws a `DecodeError`. Its `code` is one of `"corrupt"`, `"truncated"`, `"checksum"`, `"limit"`, `"dictionary"` or `"window"`.

## Limits

- There's no streaming yet. Input & output must fit in memory.
- Dictionaries aren't supported.
- Your runtime must support WebAssembly SIMD.

## Benchmarks

Four files (4.9 MB total), and 750 slices of 1 KB each. Times are medians in Chromium 153 on an AMD EPYC 9V45. The C libraries run at level 3, which is their default.

| Task         | **@lukeed/zstd** | @hpcc-js/wasm-zstd | @bokuweb/zstd-wasm | zstd-codec | zstddec |   fzstd |
| ------------ | ---------------: | -----------------: | -----------------: | ---------: | ------: | ------: |
| decode large |       **4.1 ms** |             5.3 ms |             5.4 ms |     6.8 ms |  5.0 ms | 16.7 ms |
| decode small |       **2.8 ms** |             2.9 ms |             3.0 ms |     5.0 ms |  3.0 ms |  9.1 ms |
| encode large |      **14.2 ms** |            14.3 ms |            16.7 ms |    17.4 ms |       — |       — |
| ↳ size       |       **989 KB** |            1012 KB |            1012 KB |    1026 KB |       — |       — |
| encode small |       **9.4 ms** |             6.0 ms |             6.7 ms |     8.9 ms |       — |       — |
| ↳ size       |       **320 KB** |             324 KB |             324 KB |     324 KB |       — |       — |

So it decodes fastest, and makes slightly smaller files in the same time. But it's slower to encode lots of tiny inputs.

There's more in [`bench/`](bench/readme.md), with every level, Node, Bun, `workerd`, and native C, Rust, Go, Zig & Blood.

## Build

Use [Blood](https://github.com/anomalyco/blood) 0.0.19, Clang 16+, Rust 1.100 (for its `wasm-ld`), Binaryen 133 & Bun.

```sh
bun install
bun run build
bun run typecheck
bun run test
```

## License

MIT © [Luke Edwards](https://lukeed.com). The codec has its own [notices](notices.md).
