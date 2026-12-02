import { readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { spawnSync } from "node:child_process";

const ignoredDirectories = new Set([".git", "node_modules", ".vercel", "coverage", "dist"]);
const extensions = new Set([".js", ".mjs", ".cjs"]);

function collectJavaScriptFiles(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!ignoredDirectories.has(entry.name)) {
        files.push(...collectJavaScriptFiles(join(directory, entry.name)));
      }
      continue;
    }
    const extension = entry.name.slice(entry.name.lastIndexOf("."));
    if (entry.isFile() && extensions.has(extension)) files.push(join(directory, entry.name));
  }
  return files;
}

const files = collectJavaScriptFiles(".");
let failed = false;
for (const file of files) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) {
    failed = true;
    process.stderr.write(result.stderr || result.stdout || `Syntax check failed: ${file}\n`);
  }
}
if (failed) process.exitCode = 1;
else console.log(`JavaScript syntax OK: ${files.map((file) => relative(".", file).split(sep).join("/")).length} files checked.`);
