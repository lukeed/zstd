# Results

Made by `bun run all`. Don't edit this file. The [readme](readme.md) explains the tasks.

- AMD EPYC 9V45 96-Core Processor, 8 CPUs, linux x64
- Load average: 1.4 at the start, 1.1 at the end
- Node 26.15.1, Bun 1.4.4, workerd 2026-07-01, Go 1.27.5, Rust 1.100.0, Zig 0.17.1, Blood 0.0.19, Chromium 153.0.8010.12

Times are medians, and lower is better.

## Node

### Decode

| Library            |      large |      small |
| ------------------ | ---------: | ---------: |
| **@lukeed/zstd**   | **2.8 ms** | **2.5 ms** |
| fzstd              |    14.0 ms |     9.0 ms |
| zstddec            |     3.7 ms |     2.8 ms |
| @bokuweb/zstd-wasm |     4.0 ms |     2.7 ms |
| @hpcc-js/wasm-zstd |     4.0 ms |     2.6 ms |
| zstd-codec         |     5.4 ms |     5.2 ms |
| node:zlib          |     2.9 ms |     3.1 ms |

### Encode

| Library            |        Level |       large |       size |      small |       size |
| ------------------ | -----------: | ----------: | ---------: | ---------: | ---------: |
| **@lukeed/zstd**   | **only one** | **13.6 ms** | **989 KB** | **9.2 ms** | **320 KB** |
| @bokuweb/zstd-wasm |            1 |     13.4 ms |    1117 KB |     5.9 ms |     330 KB |
| @bokuweb/zstd-wasm |            3 |     16.9 ms |    1012 KB |     6.7 ms |     324 KB |
| @bokuweb/zstd-wasm |            9 |     74.6 ms |     877 KB |    19.5 ms |     316 KB |
| @hpcc-js/wasm-zstd |            1 |     11.2 ms |    1117 KB |     5.1 ms |     330 KB |
| @hpcc-js/wasm-zstd |            3 |     13.9 ms |    1012 KB |     5.7 ms |     324 KB |
| @hpcc-js/wasm-zstd |            9 |     64.2 ms |     877 KB |    16.9 ms |     316 KB |
| zstd-codec         |            1 |     13.7 ms |    1121 KB |     8.3 ms |     329 KB |
| zstd-codec         |            3 |     17.0 ms |    1026 KB |     9.2 ms |     324 KB |
| node:zlib          |            1 |      8.8 ms |    1116 KB |     6.2 ms |     330 KB |
| node:zlib          |            3 |     10.9 ms |    1015 KB |     6.8 ms |     324 KB |
| node:zlib          |            9 |     43.7 ms |     876 KB |    16.4 ms |     316 KB |

## Bun

### Decode

| Library            |      large |      small |
| ------------------ | ---------: | ---------: |
| **@lukeed/zstd**   | **3.2 ms** | **2.6 ms** |
| fzstd              |    11.1 ms |     7.4 ms |
| zstddec            |     5.2 ms |     2.4 ms |
| @bokuweb/zstd-wasm |     4.4 ms |     2.4 ms |
| @hpcc-js/wasm-zstd |     5.1 ms |     2.4 ms |
| zstd-codec         |     6.9 ms |     4.8 ms |
| node:zlib          |     3.4 ms |     2.3 ms |

### Encode

| Library            |        Level |       large |       size |      small |       size |
| ------------------ | -----------: | ----------: | ---------: | ---------: | ---------: |
| **@lukeed/zstd**   | **only one** | **13.8 ms** | **989 KB** | **8.9 ms** | **320 KB** |
| @bokuweb/zstd-wasm |            1 |     11.8 ms |    1117 KB |     5.3 ms |     330 KB |
| @bokuweb/zstd-wasm |            3 |     15.3 ms |    1012 KB |     6.0 ms |     324 KB |
| @bokuweb/zstd-wasm |            9 |     73.3 ms |     877 KB |    17.2 ms |     316 KB |
| @hpcc-js/wasm-zstd |            1 |     11.5 ms |    1117 KB |     5.0 ms |     330 KB |
| @hpcc-js/wasm-zstd |            3 |     14.3 ms |    1012 KB |     5.8 ms |     324 KB |
| @hpcc-js/wasm-zstd |            9 |     64.6 ms |     877 KB |    16.5 ms |     316 KB |
| zstd-codec         |            1 |     13.8 ms |    1121 KB |     8.0 ms |     329 KB |
| zstd-codec         |            3 |     16.8 ms |    1026 KB |     8.9 ms |     324 KB |
| node:zlib          |            1 |      9.3 ms |    1116 KB |     5.0 ms |     330 KB |
| node:zlib          |            3 |     10.8 ms |    1015 KB |     5.6 ms |     324 KB |
| node:zlib          |            9 |     44.1 ms |     876 KB |    15.3 ms |     316 KB |

## Chromium

### Decode

| Library            |      large |      small |
| ------------------ | ---------: | ---------: |
| **@lukeed/zstd**   | **4.1 ms** | **2.8 ms** |
| fzstd              |    16.7 ms |     9.1 ms |
| zstddec            |     5.0 ms |     3.0 ms |
| @bokuweb/zstd-wasm |     5.4 ms |     3.0 ms |
| @hpcc-js/wasm-zstd |     5.3 ms |     2.9 ms |
| zstd-codec         |     6.8 ms |     5.0 ms |

### Encode

| Library            |        Level |       large |       size |      small |       size |
| ------------------ | -----------: | ----------: | ---------: | ---------: | ---------: |
| **@lukeed/zstd**   | **only one** | **14.2 ms** | **989 KB** | **9.4 ms** | **320 KB** |
| @bokuweb/zstd-wasm |            1 |     13.0 ms |    1117 KB |     6.0 ms |     330 KB |
| @bokuweb/zstd-wasm |            3 |     16.7 ms |    1012 KB |     6.7 ms |     324 KB |
| @bokuweb/zstd-wasm |            9 |     75.5 ms |     877 KB |    19.6 ms |     316 KB |
| @hpcc-js/wasm-zstd |            1 |     11.1 ms |    1117 KB |     5.2 ms |     330 KB |
| @hpcc-js/wasm-zstd |            3 |     14.3 ms |    1012 KB |     6.0 ms |     324 KB |
| @hpcc-js/wasm-zstd |            9 |     66.8 ms |     877 KB |    17.2 ms |     316 KB |
| zstd-codec         |            1 |     14.0 ms |    1121 KB |     7.9 ms |     329 KB |
| zstd-codec         |            3 |     17.4 ms |    1026 KB |     8.9 ms |     324 KB |

## workerd

### Decode

| Library          |      large |      small |
| ---------------- | ---------: | ---------: |
| **@lukeed/zstd** | **3.2 ms** | **2.8 ms** |
| fzstd            |    14.8 ms |     8.2 ms |

### Encode

| Library          |        Level |       large |       size |       small |       size |
| ---------------- | -----------: | ----------: | ---------: | ----------: | ---------: |
| **@lukeed/zstd** | **only one** | **15.3 ms** | **989 KB** | **10.2 ms** | **320 KB** |

## Across languages

Native code, next to `@lukeed/zstd` in Node.

### Decode

| Library                 |      large |      small |
| ----------------------- | ---------: | ---------: |
| **@lukeed/zstd — Node** | **2.8 ms** | **2.5 ms** |
| Blood std — Blood       |     2.0 ms |     1.6 ms |
| std.compress.zstd — Zig |    31.9 ms |    19.3 ms |
| zstd (C) — Rust         |     2.1 ms |     2.5 ms |
| ruzstd — Rust           |     8.5 ms |     4.8 ms |
| klauspost/compress — Go |     2.2 ms |     2.9 ms |

### Encode

| Library                 |        Level |       large |       size |      small |       size |
| ----------------------- | -----------: | ----------: | ---------: | ---------: | ---------: |
| **@lukeed/zstd — Node** | **only one** | **13.6 ms** | **989 KB** | **9.2 ms** | **320 KB** |
| Blood std — Blood       |     only one |     10.7 ms |     989 KB |     6.9 ms |     324 KB |
| zstd (C) — Rust         |            1 |      8.1 ms |    1117 KB |     4.5 ms |     330 KB |
| zstd (C) — Rust         |            3 |     10.2 ms |    1012 KB |     5.1 ms |     324 KB |
| zstd (C) — Rust         |            9 |     42.2 ms |     877 KB |    14.0 ms |     316 KB |
| ruzstd — Rust           |            1 |     39.3 ms |    1628 KB |    16.0 ms |     436 KB |
| klauspost/compress — Go |            1 |     10.4 ms |    1120 KB |     5.3 ms |     334 KB |
| klauspost/compress — Go |            3 |     13.2 ms |    1025 KB |     6.1 ms |     325 KB |
| klauspost/compress — Go |            9 |     17.5 ms |     938 KB |     6.9 ms |     320 KB |
