// Next 16.2 on Windows writes prefetch files as __next.terms/__PAGE__.txt, but the
// browser asks for __next.terms.__PAGE__.txt. Flatten them. Does nothing on Linux or macOS.
import { readdirSync, renameSync } from "node:fs";
import { join, relative, sep } from "node:path";

for (const entry of readdirSync("out", { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const file = join(entry.parentPath, entry.name);
  const parts = relative("out", file).split(sep);
  const start = parts.findIndex((part) => part.startsWith("__next."));
  if (start !== -1 && start < parts.length - 1) {
    renameSync(file, join("out", ...parts.slice(0, start), parts.slice(start).join(".")));
  }
}
