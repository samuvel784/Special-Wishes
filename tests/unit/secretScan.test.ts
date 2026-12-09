import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

/**
 * Guard against committing real credentials. The public Supabase anon key and the Adsterra zone
 * keys are NOT secrets and are expected in the browser, so this scans for the values that must
 * never leave the server: service-role keys, payment provider secrets, private keys and raw JWTs
 * hard-coded in source. Environment VARIABLE NAMES are fine; literal assignments are not.
 */

const ROOT = process.cwd();
const SCAN_ROOTS = ["src", "public", "backend", "index.html"];
const TEXT_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".html", ".json", ".sql", ".md"]);
const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "dist-ssr", "coverage", "__pycache__", ".cache"]);

function walk(target: string): string[] {
  const absolute = path.join(ROOT, target);
  const stat = statSync(absolute);
  if (stat.isFile()) return [absolute];
  const files: string[] = [];
  for (const entry of readdirSync(absolute, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      files.push(...walk(path.join(target, entry.name)));
    } else if (TEXT_EXTENSIONS.has(path.extname(entry.name))) {
      files.push(path.join(absolute, entry.name));
    }
  }
  return files;
}

// `.env*` files legitimately hold secrets on the developer machine and are gitignored.
const isEnvFile = (file: string) => /(^|[\\/])\.env(\..*)?$/.test(file);

const files = SCAN_ROOTS.flatMap(walk).filter((file) => !isEnvFile(file));

const rules: { name: string; pattern: RegExp; only?: string[] }[] = [
  { name: "Supabase secret key token", pattern: /sb_secret_[A-Za-z0-9_-]{8,}/ },
  { name: "private key block", pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  {
    name: "hard-coded server secret assignment",
    pattern: /(?:SUPABASE_SERVICE_ROLE_KEY|SERVICE_ROLE_KEY|CASHFREE_SECRET_KEY|CASHFREE_WEBHOOK_SECRET|SUPABASE_JWT_SECRET)\s*[:=]\s*["'][^"']{8,}["']/,
  },
  // The anon key is a JWT and is meant to be public, but it must come from the environment,
  // never be pasted into code. No JWT belongs in source at all.
  { name: "raw JWT in source", pattern: /eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\./ },
  { name: "service_role literal in client code", pattern: /\bservice_role\b/, only: ["src", "public"] },
];

test("no server secrets, private keys or raw JWTs are committed in source", () => {
  const findings: string[] = [];
  for (const file of files) {
    const relative = path.relative(ROOT, file).split(path.sep).join("/");
    const text = readFileSync(file, "utf8");
    for (const rule of rules) {
      if (rule.only && !rule.only.some((prefix) => relative.startsWith(prefix + "/") || relative === prefix)) continue;
      if (rule.pattern.test(text)) findings.push(`${relative}: ${rule.name}`);
    }
  }
  assert.deepEqual(findings, [], `Potential committed secrets:\n${findings.join("\n")}`);
});

test("the client never reads a service-role or payment-secret environment variable", () => {
  const offenders = files
    .filter((file) => {
      const relative = path.relative(ROOT, file).split(path.sep).join("/");
      return relative.startsWith("src/") || relative.startsWith("public/");
    })
    .filter((file) => {
      const text = readFileSync(file, "utf8");
      return /(?:VITE_[A-Z0-9_]*(?:SERVICE|SECRET|PRIVATE)[A-Z0-9_]*|import\.meta\.env\.[A-Z0-9_]*SERVICE_ROLE)/.test(text);
    })
    .map((file) => path.relative(ROOT, file).split(path.sep).join("/"));
  assert.deepEqual(offenders, [], `Client code must not reference server secrets: ${offenders.join(", ")}`);
});
