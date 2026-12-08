// Bundles tests/unit/*.test.ts with esbuild (already a devDependency) and runs them with node:test.
import { build } from "esbuild";
import { readdirSync, mkdirSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const out = path.join(root, "node_modules", ".cache", "unit-tests");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const entries = readdirSync(path.join(root, "tests", "unit")).filter((f) => f.endsWith(".test.ts")).map((f) => path.join(root, "tests", "unit", f));
await build({
  entryPoints: entries, outdir: out, bundle: true, platform: "node", format: "esm", outExtension: { ".js": ".mjs" },
  alias: { "@": path.join(root, "src") }, define: { "import.meta.env": "{}" }, logLevel: "warning",
});
const files = readdirSync(out).filter((f) => f.endsWith(".mjs")).map((f) => path.join(out, f));
const r = spawnSync(process.execPath, ["--test", ...files], { stdio: "inherit" });
process.exit(r.status ?? 1);
