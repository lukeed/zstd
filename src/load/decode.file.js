import { readFile } from "node:fs/promises";

export default async () =>
  WebAssembly.compile(
    await readFile(new URL("./decode.wasm", import.meta.url)),
  );
