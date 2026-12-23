import { join } from "node:path";

import type { Row } from "../js/suite";
import type { Result } from "./run";

const ROOT = join(import.meta.dir, "..");
const NAME = "@lukeed/zstd";
const NATIVE = ["Blood", "Zig", "Rust", "Go"];

let { machine, load, versions, runs }: Result = await Bun.file(
  join(ROOT, "out/results.json"),
).json();
let lines = [
  "# Results",
  "",
  "Made by `bun run all`. Don't edit this file. The [readme](readme.md) explains the tasks.",
  "",
  `- ${machine}`,
  `- Load average: ${load.map((value) => value.toFixed(1)).join(" at the start, ")} at the end`,
  `- ${Object.entries(versions)
    .map((pair) => pair.join(" "))
    .join(", ")}`,
  "",
  "Times are medians, and lower is better.",
];
for (let name of Object.keys(runs))
  if (!NATIVE.includes(name)) lines.push("", `## ${name}`, ...both([name]));
lines.push(
  "",
  "## Across languages",
  "",
  `Native code, next to \`${NAME}\` in Node.`,
  ...both(NATIVE, "Node"),
);
await Bun.write(join(ROOT, "results.md"), `${lines.join("\n")}\n`);

function both(names: string[], base?: string): string[] {
  let sources = names.flatMap((name) =>
    libraries(name).map((library) => ({ name, library })),
  );
  if (base) sources.unshift({ name: base, library: NAME });
  let decode: string[][] = [];
  let encode: string[][] = [];
  for (let { name, library } of sources) {
    let rows = runs[name].filter((row) => row.library === library);
    let find = (task: string) => rows.find((row) => row.task === task);
    let label = base ? `${library} — ${name}` : library;
    decode.push([label, ms(find("decode large")), ms(find("decode small"))]);
    for (let { task } of rows) {
      if (!task.startsWith("encode large")) continue;
      let large = find(task);
      let small = find(task.replace("large", "small"));
      let level = task.split(" ")[2] ?? "only one";
      encode.push([label, level, ms(large), kb(large), ms(small), kb(small)]);
    }
  }
  return [
    "",
    "### Decode",
    "",
    ...table(["Library", "large", "small"], decode),
    "",
    "### Encode",
    "",
    ...table(["Library", "Level", "large", "size", "small", "size"], encode),
  ];
}

function libraries(name: string): string[] {
  return [...new Set(runs[name].map((row) => row.library))];
}

function ms(row?: Row): string {
  return row ? `${row.ms.toFixed(1)} ms` : "—";
}

function kb(row?: Row): string {
  return row ? `${(row.bytes / 1000).toFixed(0)} KB` : "—";
}

function table(head: string[], rows: string[][]): string[] {
  return [
    `| ${head.join(" | ")} |`,
    `| --- |${" ---: |".repeat(head.length - 1)}`,
    ...rows.map((row) => {
      let bold = row[0].startsWith(NAME);
      let cells = row.map((cell) => (bold ? `**${cell}**` : cell));
      return `| ${cells.join(" | ")} |`;
    }),
  ];
}
