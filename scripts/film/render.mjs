/* Films the EA Trade Link set. Usage (needs `three` installed somewhere, Google Chrome and ffmpeg):
     THREE=/path/to/node_modules/three node scripts/film/render.mjs <shot> <landscape|portrait> <out> [--still t] [--n passes] [--h 900] [--w 1920] [--fps 30] [--sec 12] [--crf 25] [--from 0 --to 1]
   shot: camera@place. Cameras: gate (sign-in, phones), home (wide, far), door (closer, for the promo videos).
   Places: study (the university), trade (the warehouse yard), fair (the trade fair hall). See README.md. */
import { spawn } from "node:child_process"; import fs from "node:fs"; import http from "node:http"; import os from "node:os"; import path from "node:path"; import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url)), three = process.env.THREE; if (!three) throw new Error("Set THREE to a node_modules/three folder");
const [shot, shape, out, ...rest] = process.argv.slice(2); const opt = (k, d) => { const i = rest.indexOf("--" + k); return i < 0 ? d : Number(rest[i + 1]); };
const big = opt("h", 900), wide = opt("w", 0), [W, H] = wide ? [wide, big] : shape === "portrait" ? [Math.round((big * 9) / 16 / 2) * 2, big] : [Math.round((big * 16) / 9 / 2) * 2, big];
const still = rest.includes("--still") ? opt("still", 0) : null, n = opt("n", 32), fps = opt("fps", 30), sec = opt("sec", 12), ev = opt("ev", 1.25);
let sink = null;
const types = { ".js": "text/javascript", ".html": "text/html", ".png": "image/png", ".webp": "image/webp" };
const server = http.createServer((q, r) => {
  if (q.method === "POST") { const b = []; q.on("data", (x) => b.push(x)).on("end", () => { const d = Buffer.concat(b); if (still !== null) fs.writeFileSync(out, d); else sink.stdin.write(d); r.end(); }); return; }
  const u = decodeURIComponent(q.url.split("?")[0]); const f = u.startsWith("/three/") ? path.join(three, u.slice(7)) : u.startsWith("/photos/") ? path.join(here, "../../public", u.slice(8)) : path.join(here, u === "/" ? "index.html" : u);
  if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader("content-type", types[path.extname(f)] ?? "application/octet-stream"); fs.createReadStream(f).pipe(r);
});
await new Promise((r) => server.listen(0, r)); const port = server.address().port, dbg = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", ["--headless=new", `--remote-debugging-port=${dbg}`, `--user-data-dir=${fs.mkdtempSync(path.join(os.tmpdir(), "film-"))}`, "--no-first-run", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", `http://localhost:${port}/`], { stdio: "ignore" });
let tab; for (let i = 0; i < 80 && !tab; i++) { await new Promise((r) => setTimeout(r, 250)); try { tab = (await (await fetch(`http://127.0.0.1:${dbg}/json`)).json()).find((x) => x.type === "page"); } catch {} }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r)); let id = 0; const wait = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); wait.get(d.id)?.(d); if ((d.method === "Runtime.consoleAPICalled" && d.params.type !== "warning") || d.method === "Runtime.exceptionThrown") console.error(JSON.stringify(d.params).slice(0, 600)); };
const ev$ = (e) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method: "Runtime.evaluate", params: { expression: e, awaitPromise: true, returnByValue: true } })); }).then((d) => { if (d.result?.exceptionDetails) throw new Error(d.result.exceptionDetails.exception?.description ?? d.result.exceptionDetails.text); return d.result?.result?.value; });
ws.send(JSON.stringify({ id: ++id, method: "Runtime.enable" }));
try {
  for (let i = 0; i < 60 && !(await ev$("typeof window.setup==='function'")); i++) await new Promise((r) => setTimeout(r, 250));
  const anchors = await ev$(`setup(${W},${H},"${shot}")`); console.log(JSON.stringify(anchors));
  const t0 = Date.now();
  if (still !== null) await ev$(`frame({shot:"${shot}",t:${still},n:${n},ev:${ev}})`);
  else {
    const total = Math.round(fps * sec);
    sink = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-", "-c:v", "libx264", "-preset", "veryslow", "-crf", String(opt("crf", 23)), "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", out], { stdio: ["pipe", "inherit", "inherit"] });
    const from = opt("from", 0), to = opt("to", 1);   // a part of the 16 s loop: --from 0 --to 0.5 --sec 8
    for (let i = 0; i < total; i++) { await ev$(`frame({shot:"${shot}",t:${from + (to - from) * i / total},n:${n},ev:${ev}})`); if (i % 20 === 0) console.log(i, "/", total, Math.round((Date.now() - t0) / 1000) + "s"); }
    sink.stdin.end(); await new Promise((r) => sink.on("close", r));
  }
  console.log("done", out, Math.round((Date.now() - t0) / 1000) + "s");
} finally { ws.close(); chrome.kill(); server.close(); }
