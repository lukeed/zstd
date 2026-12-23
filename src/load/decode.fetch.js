export default async () => {
  let response = await fetch(new URL("./decode.wasm", import.meta.url));
  if (!response.ok)
    throw new Error(`Cannot load decode.wasm: ${response.status}`);
  return WebAssembly.compile(await response.arrayBuffer());
};
