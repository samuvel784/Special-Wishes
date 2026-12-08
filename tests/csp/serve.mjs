// Serves dist/ with the headers from vercel.json so the CSP can be exercised in a real browser.
//   CSP_ENFORCE=1       -> turns Content-Security-Policy-Report-Only into an ENFORCED Content-Security-Policy
//   CSP_EXTRA_CONNECT   -> extra connect-src origin (the test Supabase mock)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const dist = path.join(root, "dist");
const cfg = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
const enforce = process.env.CSP_ENFORCE === "1";
const extra = process.env.CSP_EXTRA_CONNECT || "";
const MIME = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".json": "application/json", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".webmanifest": "application/manifest+json", ".txt": "text/plain" };

function headersFor(url) {
  const out = {};
  const isAd = /^\/ad-frame\.(html|js)$/.test(url);
  for (const rule of cfg.headers) {
    const src = rule.source;
    const match = src.includes("ad-frame.(html|js)") ? isAd : src.startsWith("/((?!ad-frame") ? !isAd : src.startsWith("/assets/") && url.startsWith("/assets/");
    if (!match) continue;
    for (const h of rule.headers) {
      let key = h.key, value = h.value;
      if (key === "Content-Security-Policy-Report-Only") {
        if (extra && value.includes("connect-src") && !isAd) value = value.replace("connect-src 'self'", `connect-src 'self' ${extra}`);
        if (enforce) key = "Content-Security-Policy";
      }
      out[key] = value;
    }
  }
  return out;
}

http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split("?")[0].split("#")[0]);
  let file = path.join(dist, url);
  if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, "index.html"); // SPA fallback
  const served = file === path.join(dist, "index.html") && url !== "/index.html" ? "/" : url;
  res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream", ...headersFor(served) });
  fs.createReadStream(file).pipe(res);
}).listen(Number(process.env.PORT || 4173), "127.0.0.1", () => console.log("serving dist on", process.env.PORT || 4173, enforce ? "(CSP ENFORCED)" : "(CSP report-only)"));
