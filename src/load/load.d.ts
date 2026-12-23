declare module "#decode" {
  export default function load():
    WebAssembly.Module | Promise<WebAssembly.Module>;
}

declare module "#encode" {
  export default function load():
    WebAssembly.Module | Promise<WebAssembly.Module>;
}
