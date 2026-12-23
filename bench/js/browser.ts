import { run } from "./suite";
import { wasm } from "./wasm";

let read = async (path: string) =>
  new Uint8Array(await (await fetch(path)).arrayBuffer());
let load = (name: string) =>
  WebAssembly.compileStreaming(fetch(`/${name}.wasm`));

export const rows = await run({
  groups: { large: await read("/large.bin"), small: await read("/small.bin") },
  encode: await load("encode"),
  decode: await load("decode"),
  extra: await wasm("/bokuweb.wasm"),
});
