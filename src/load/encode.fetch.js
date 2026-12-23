export default async () => {
  let response = await fetch(new URL("./encode.wasm", import.meta.url));
  if (!response.ok)
    throw new Error(`Cannot load encode.wasm: ${response.status}`);
  return WebAssembly.compile(await response.arrayBuffer());
};
