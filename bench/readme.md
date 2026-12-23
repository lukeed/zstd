# Benchmarks

How fast is `@lukeed/zstd` next to other JavaScript libraries, and next to native code? The numbers are in [results.md](results.md).

## Run it

You need everything from the [main readme](../readme.md#build), plus Go, Rust, Zig, Node & a C compiler.

```sh
bun install
bun run build
bunx playwright-core install chromium-headless-shell
cd bench
bun run all
```

Or one step at a time:

```sh
bun run data    # write the inputs to out/data
bun run build   # compile every program
bun run start   # run them one by one, write out/results.json
bun run report  # write results.md
```

`bun run start Node Rust` runs only those. The report needs all of them.

## What's measured

| Group   | Input                                                    |
| ------- | -------------------------------------------------------- |
| `large` | 4 files, 4.9 MB total: TypeScript types, JS, Wasm & JSON |
| `small` | 750 slices of 1000 bytes, from the first three files     |

The files come from one pinned npm package, so you'll get the same bytes. The packed inputs are made by `node:zlib` at level 3, which is the default.

## How

- Every program reads the same files, and checks each output before it's timed.
- A time covers one pass over the whole group. It's the median of at least 7 passes and 400 ms, after a 200 ms warm-up.
- That happens three times for each program, in turn. The lowest median wins.
- Programs run one at a time, on one thread.

## What's compared

- **JavaScript:** [fzstd](https://github.com/101arrowz/fzstd) & [zstddec](https://github.com/donmccurdy/zstddec) (decode only), [@bokuweb/zstd-wasm](https://github.com/bokuweb/zstd-wasm), [@hpcc-js/wasm-zstd](https://github.com/hpcc-systems/hpcc-js-wasm), [zstd-codec](https://github.com/yoshihitoh/zstd-codec), and `node:zlib` where it exists.
- **Blood:** the same codec as `@lukeed/zstd`, compiled to native code. The gap between the two is the price of WebAssembly.
- **C:** the official [zstd](https://github.com/facebook/zstd), called from Rust.
- **Rust:** [ruzstd](https://github.com/KillingSpark/zstd-rs). It only has its fastest level.
- **Go:** [klauspost/compress](https://github.com/klauspost/compress).
- **Zig:** the standard library, which only decodes.

## Read it with care

- `@lukeed/zstd` has no levels, so compare both the time & the size.
- It adds a 4-byte checksum to each frame. The others don't by default, which matters for `small`.
- All the WebAssembly libraries except `@lukeed/zstd` compile from bytes, which Workers don't allow. So they're not in the `workerd` table.
- `zstd-codec` runs out of memory at level 9.
- [@mongodb-js/zstd](https://github.com/mongodb-js/zstd) has the most downloads, but it's not here. It's a native addon around the same C library as `node:zlib`, and it needs an install script.
- The Go program reuses its encoder & decoder between calls. The others start fresh each time.
- A Worker's clock only moves on I/O, so each `workerd` sample includes one local request.
