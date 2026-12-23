using Workerd = import "/workerd/workerd.capnp";

const config :Workerd.Config = (
  services = [
    (name = "bench", worker = (
      modules = [
        (name = "worker", esModule = embed "../out/js/worker.js"),
        (name = "./encode.wasm", wasm = embed "../../dist/encode.wasm"),
        (name = "./decode.wasm", wasm = embed "../../dist/decode.wasm"),
      ],
      compatibilityDate = "2026-06-01",
      globalOutbound = "local",
    )),
    (name = "local", network = (allow = ["private", "local"])),
  ],
  sockets = [(name = "http", address = "127.0.0.1:0", http = (), service = "bench")],
);
