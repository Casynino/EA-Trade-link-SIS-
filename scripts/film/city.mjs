/* Films EA's live city for the promo videos. Usage (needs Google Chrome and ffmpeg):
     THREE=/path/to/node_modules/three node scripts/film/city.mjs <shot> <out> [--w 1080 --h 1920 --fps 30 --sec 8 --t0 0 --crf 18 --still k]
   shot: wide, study, trade or fair (city-studio.js). --still k writes one picture at that point of the flight. */
import { spawn } from "node:child_process"; import fs from "node:fs"; import http from "node:http"; import os from "node:os"; import path from "node:path"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), three = process.env.THREE; if (!three) throw new Error("Set THREE to a node_modules/three folder");
const [shot, out, ...rest] = process.argv.slice(2); const opt = (k, d) => { const i = rest.indexOf("--" + k); return i < 0 ? d : Number(rest[i + 1]); };
const W = opt("w", 1080), H = opt("h", 1920), fps = opt("fps", 30), sec = opt("sec", 8), t0 = opt("t0", 0), still = rest.includes("--still") ? opt("still", 0) : null;
let sink = null;
const server = http.createServer((q, r) => {
  if (q.method === "POST") { const b = []; q.on("data", (x) => b.push(x)).on("end", () => { const d = Buffer.concat(b); if (still !== null) fs.writeFileSync(out, d); else sink.stdin.write(d); r.end(); }); return; }
  const u = decodeURIComponent(q.url.split("?")[0]);
  const f = u.startsWith("/three/") ? path.join(three, u.slice(7)) : u === "/city.js" ? path.join(here, "../../components/scene/city.js") : path.join(here, u === "/" ? "city.html" : u.slice(1));
  if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader("content-type", f.endsWith(".html") ? "text/html" : "text/javascript"); fs.createReadStream(f).pipe(r);
});
await new Promise((r) => server.listen(0, r)); const port = server.address().port, dbg = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${dbg}`, `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), "city-"))}`, "--no-first-run", "--hide-scrollbars", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", `--window-size=${W},${H}`, `http://127.0.0.1:${port}/`], { stdio: "ignore" });
let tab; for (let i = 0; i < 80 && !tab; i++) { await new Promise((r) => setTimeout(r, 250)); try { tab = (await (await fetch(`http://127.0.0.1:${dbg}/json`)).json()).find((x) => x.type === "page"); } catch {} }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const wait = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d); if (d.method === "Runtime.exceptionThrown") console.error(JSON.stringify(d.params).slice(0, 600)); };
const ev$ = (e) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method: "Runtime.evaluate", params: { expression: e, awaitPromise: true, returnByValue: true } })); }).then((d) => { if (d.result?.exceptionDetails) throw new Error(d.result.exceptionDetails.exception?.description ?? d.result.exceptionDetails.text); return d.result?.result?.value; });
ws.send(JSON.stringify({ id: ++id, method: "Runtime.enable" }));
try {
  for (let i = 0; i < 80 && !(await ev$("typeof window.setup==='function'")); i++) await new Promise((r) => setTimeout(r, 250));
  await ev$(`setup(${W},${H})`);
  const t1 = Date.now();
  if (still !== null) { await ev$(`frame({shot:"${shot}",k:${still},t:${t0}})`); await ev$(`frame({shot:"${shot}",k:${still},t:${t0 + 0.03}})`); }
  else {
    const total = Math.round(fps * sec);
    sink = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", String(opt("crf", 18)), "-pix_fmt", "yuv420p", "-g", String(fps), "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
    for (let i = 0; i < total; i++) { await ev$(`frame({shot:"${shot}",k:${i / (total - 1)},t:${t0 + i / fps}})`); if (i % 60 === 0) console.log(i, "/", total); }
    sink.stdin.end(); await new Promise((r) => sink.on("close", r));
  }
  console.log("done", out, Math.round((Date.now() - t1) / 1000) + "s");
} finally { ws.close(); chrome.kill(); server.close(); }
