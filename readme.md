# zstd

Fast Zstandard compression in WebAssembly. It runs the same in browsers, Workers, Node, Bun & Deno. No dependencies, ESM only.

The codec isn't mine! It's the standard library of [Blood](https://github.com/anomalyco/blood), compiled to WebAssembly. This package adds a typed API around it.

> **Heads up:** Blood is pre-alpha, so treat this as experimental.

## Install

```sh
bun add @lukeed/zstd
```

## Usage

Encode & decode are separate, so you only ship what you use.

| Import                | WebAssembly |  gzip | brotli |
| --------------------- | ----------: | ----: | -----: |
| `@lukeed/zstd/encode` |       66 KB | 28 KB |  24 KB |
| `@lukeed/zstd/decode` |       99 KB | 37 KB |  30 KB |

```ts
import { Decoder } from "@lukeed/zstd/decode";
import { Encoder } from "@lukeed/zstd/encode";

let encoder = await Encoder.init();
let decoder = await Decoder.init();

let packed = encoder.encode(new TextEncoder().encode("hello"));
let data = decoder.decode(packed);
```

Only `init` is async. Create one instance and reuse it.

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
