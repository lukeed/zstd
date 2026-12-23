import { join } from "node:path";
import { $ } from "bun";

const ROOT = join(import.meta.dir, "..");

$.cwd(ROOT);
await $`mkdir -p out/bin`;

// These find their own files next to their code.
await bundle(["server"], {
  external: ["@bokuweb/zstd-wasm", "zstd-codec", "*.wasm", "node:*"],
});
await bundle(["browser", "worker"], { external: ["*.wasm", "node:*"] });
await $`cp node_modules/@bokuweb/zstd-wasm/dist/web/zstd.wasm out/js/bokuweb.wasm`;

await $`go build -o ../out/bin/go .`.cwd(join(ROOT, "go"));
await $`cargo build --release --locked --target-dir ../out/rust`.cwd(
  join(ROOT, "rust"),
);
await $`cp out/rust/release/bench out/bin/rust`;
await $`zig build-exe zig/main.zig -O ReleaseFast -femit-bin=out/bin/zig`;
await $`blood build --opt 3 -o ../out/bin/blood`.cwd(join(ROOT, "blood"));

async function bundle(names: string[], options: Partial<Bun.BuildConfig>) {
  let result = await Bun.build({
    ...options,
    entrypoints: names.map((name) => join(ROOT, `js/${name}.ts`)),
    outdir: join(ROOT, "out/js"),
  });
  if (!result.success) throw new AggregateError(result.logs);
}
