// @ts-nocheck
/* EA Trade Link's film set: a university front in Guangzhou at night, students arriving, the Canton Tower and the
   twin towers behind, EA's shuttle and lorry on the road. Loaded by render.mjs in headless Chrome; see README.md.
   Units are metres. The hall's front wall stands at z = 0 and faces +z; the plaza is y = 0. */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

let seed = 29;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
const rr = (a, b) => a + (b - a) * rnd();
const pick = (a) => a[Math.floor(rnd() * a.length)];

const W = 28, D = 12, H = 10.4, F = 0.9, UP = 5.5; // the hall: width, depth, height, floor level, upper floor level
const NAVY = "#111c40", STONE = "#efe6d6", TRIM = "#d9cdb8", GOLD = "#d4af37", WOOD = "#b08a60";
const FONT = '"Avenir Next", "Helvetica Neue", Arial, sans-serif';

export async function buildSet(portrait, shot = "gate") {
  // where the landmarks stand for each picture: beside or behind the hall, clear of the page's words
  const LAY = portrait ? { tx: 12.1, tz: -90, th: 45, wx: -57.4, wz: -230, wh: 77 } : shot === "home" ? { tx: 15, tz: -90, th: 52, wx: 64, wz: -230, wh: 78 } : { tx: 44, tz: -90, th: 60, wx: -80, wz: -230, wh: 70 };
  const scene = new THREE.Scene();
  const M = (color, rough = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
  const glow = (color, k = 1) => { const m = new THREE.MeshBasicMaterial({ color }); m.color.multiplyScalar(k); return m; };
  const add = (geo, mat, x = 0, y = 0, z = 0, ry = 0, cast = true, to = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = cast; m.receiveShadow = true; to.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, ry, cast, to) => add(new THREE.BoxGeometry(w, h, d), mat, x, y, z, ry, cast, to);
  const P = (c, i, d, x, y, z, k = 1.7) => { const l = new THREE.PointLight(c, i, d, k); l.position.set(x, y, z); scene.add(l); return l; };
  const V2 = (x, y) => new THREE.Vector2(x, y), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const wall = M(STONE, 0.92), trim = M(TRIM, 0.8), navy = M(NAVY, 0.6), wood = M(WOOD, 0.7), gold = M(GOLD, 0.35, { metalness: 0.7 });

  /* ── words: drawn once on a canvas ── */
  const words = (w, h, draw, lit = 0) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.textAlign = "center"; g.textBaseline = "middle"; draw(g);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return lit ? new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, emissive: "#fff", emissiveMap: t, emissiveIntensity: lit }) : new THREE.MeshBasicMaterial({ map: t, transparent: true });
  };
  const eaName = (ink, bg) => words(1024, 160, (g) => { if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 1024, 160); } g.fillStyle = ink; g.font = `800 96px ${FONT}`; g.letterSpacing = "6px"; g.fillText("EA TRADE LINK", 500, 84); g.fillStyle = GOLD; g.beginPath(); g.arc(905, 112, 11, 0, 7); g.fill(); }, bg ? 0.5 : 0);

  /* ── the hall ── */
  const WX = [7.4, 9.9, 12.4];
  const holes = [{ x: 0, y: F, w: 3.2, h: 4.5 }, { x: -3.9, y: 1.9, w: 1.3, h: 3.3 }, { x: 3.9, y: 1.9, w: 1.3, h: 3.3 }];
  for (const s of [-1, 1]) for (const x of WX) holes.push({ x: s * x, y: 1.75, w: 1.6, h: 2.9, room: 1 }, { x: s * x, y: 6.3, w: 1.6, h: 2.5, up: 1 });
  const face = new THREE.Shape([V2(-W / 2, 0), V2(W / 2, 0), V2(W / 2, H), V2(-W / 2, H)]);
  for (const h of holes) face.holes.push(new THREE.Path([V2(h.x - h.w / 2, h.y), V2(h.x - h.w / 2, h.y + h.h), V2(h.x + h.w / 2, h.y + h.h), V2(h.x + h.w / 2, h.y)]));
  add(new THREE.ExtrudeGeometry(face, { depth: 0.35, bevelEnabled: false }), wall, 0, 0, -0.35);
  for (const s of [-1, 1]) box(0.35, H, D, wall, s * (W / 2 - 0.175), H / 2, -D / 2);
  box(W, H, 0.35, wall, 0, H / 2, -D);
  box(W + 0.9, 0.36, D + 0.9, trim, 0, H + 0.18, -D / 2);                       // roof slab and cornice
  box(W + 0.4, 0.2, 0.6, trim, 0, UP + 0.1, 0.05);                              // string course
  box(W + 0.5, 0.7, 0.5, M("#cfc3ae", 0.9), 0, 0.35, 0.1);                      // plinth
  box(W - 0.7, 0.25, D - 0.5, M("#cdbfa8", 0.9), 0, UP - 0.1, -D / 2, 0, false);
  box(W - 0.7, 0.2, D - 0.5, wood, 0, F - 0.1, -D / 2, 0, false);
  for (const s of [-1, 1]) box(0.25, UP, D - 0.6, M("#eadfce", 0.9), s * 5.7, UP / 2, -D / 2, 0, false); // lobby walls

  const glass = new THREE.MeshStandardMaterial({ color: "#d8e6ec", roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.16 });
  const warm = ["#ffd9a0", "#ffcf8a", "#ffe6bd", "#ffe9c9"];
  for (const h of holes) {
    const t = 0.1;
    box(h.w + t, t, 0.2, navy, h.x, h.y + h.h, -0.12); for (const s of [-1, 1]) box(t, h.h, 0.2, navy, h.x + s * h.w / 2, h.y + h.h / 2, -0.12);
    if (h === holes[0]) continue;
    box(h.w + t, t, 0.2, navy, h.x, h.y, -0.12); box(h.w + 0.4, 0.14, 0.4, trim, h.x, h.y - 0.07, 0.08);
    box(0.06, h.h, 0.08, navy, h.x, h.y + h.h / 2, -0.12); box(h.w, 0.06, 0.08, navy, h.x, h.y + h.h * 0.64, -0.12);
    if (h.up) add(new THREE.PlaneGeometry(h.w, h.h), rnd() < 0.8 ? glow(pick(warm), rr(0.7, 1.6)) : M("#141a26", 0.15, { metalness: 0.7 }), h.x, h.y + h.h / 2, -0.75, 0, false);
    else add(new THREE.PlaneGeometry(h.w, h.h), glass, h.x, h.y + h.h / 2, -0.2, 0, false);
  }
  // the door: two glass leaves standing open
  for (const s of [-1, 1]) { const p = new THREE.Group(); p.position.set(s * 1.6, F, -0.15); p.rotation.y = -s * 1.35; scene.add(p); const w = 1.5, cx = -s * w / 2;
    add(new THREE.PlaneGeometry(w, 4.3), glass, cx, 2.2, 0, 0, false, p); for (const y of [0.1, 4.3]) box(w, 0.16, 0.07, navy, cx, y, 0, 0, true, p); for (const x of [0.05, w - 0.05]) box(0.1, 4.3, 0.07, navy, -s * x, 2.2, 0, 0, true, p);
    add(new THREE.CylinderGeometry(0.022, 0.022, 0.7, 8), gold, -s * (w - 0.18), 2.0, 0.07, 0, false, p); }

  // the portico: steps, four columns, the name and a clock
  const step = M("#cfc6b6", 0.9);
  for (let i = 0; i < 6; i++) { const d = 3.2 + 0.42 * i; box(12.2, 0.15, d, step, 0, F - 0.15 * i - 0.075, d / 2); }
  for (const s of [-1, 1]) { box(0.8, 1.15, 5.6, trim, s * 6.5, 0.575, 2.8); add(new THREE.SphereGeometry(0.2, 16, 12), glow("#ffdca6", 7), s * 6.5, 1.5, 5.2, 0, false); P("#ffc98a", 10, 7, s * 6.5, 1.6, 5.5); }
  for (const x of [-5.1, -2.5, 2.5, 5.1]) { add(new THREE.CylinderGeometry(0.4, 0.46, 6.5, 28), wall, x, F + 3.25, 2.55); box(1.1, 0.25, 1.1, trim, x, F + 0.125, 2.55); box(1.05, 0.25, 1.05, trim, x, F + 6.5 - 0.125, 2.55); }
  box(11.8, 1.15, 3.3, wall, 0, F + 6.5 + 0.575, 1.5); box(12.2, 0.2, 3.7, trim, 0, F + 7.75, 1.5);
  const sign = words(2048, 256, (g) => { g.fillStyle = "#f3d98a"; g.font = `700 150px ${FONT}`; g.letterSpacing = "58px"; g.fillText("UNIVERSITY", 1053, 134); }); sign.color.setScalar(1.7);
  add(new THREE.PlaneGeometry(8.6, 1.07), sign, 0, F + 7.07, 3.16, 0, false);
  const ped = new THREE.ExtrudeGeometry(new THREE.Shape([V2(-6.1, 0), V2(6.1, 0), V2(0, 2.3)]), { depth: 3.5, bevelEnabled: false }); add(ped, wall, 0, F + 7.85, -0.2);
  add(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 40), glow("#ffe9c4", 1.5), 0, F + 8.75, 3.32, 0, false).rotation.x = Math.PI / 2;
  const ring = add(new THREE.TorusGeometry(0.66, 0.06, 10, 48), gold, 0, F + 8.75, 3.36, 0, false);
  const hands = [box(0.05, 0.42, 0.03, navy, 0, 0, 0, 0, false), box(0.04, 0.54, 0.03, navy, 0, 0, 0, 0, false)]; hands.forEach((m) => { m.geometry.translate(0, m.geometry.parameters.height / 2 - 0.04, 0); m.position.set(0, F + 8.75, 3.4); }); hands[0].rotation.z = -1.1;
  for (const x of [-3.8, 0, 3.8]) add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 20), glow("#fff1d6", 2), x, F + 6.47, 1.4, 0, false);
  P("#ffe0b5", 13, 12, 0, F + 5.4, 1.6); P("#ffd9a8", 30, 13, 0, 4.4, -3.2); P("#ffd3a0", 26, 17, 0, 6.5, 8.5);

  /* ── inside: the lobby, a library and a classroom ── */
  box(11, UP - F, 0.15, M("#ead9c6", 0.9), 0, F + (UP - F) / 2, -7.2, 0, false);
  box(4.6, 2.2, 0.08, navy, 0, 3.4, -7.1, 0, false); add(new THREE.TorusGeometry(0.62, 0.07, 10, 48), gold, 0, 3.4, -7.02, 0, false);
  box(3.4, 1.05, 0.8, M("#f3ecdf", 0.7), 0, F + 0.525, -5.4); box(3.5, 0.06, 0.9, wood, 0, F + 1.08, -5.4);
  const bookCols = ["#8f2f2a", "#1f3a5e", GOLD, "#e8dcc8", "#2f5a44", "#5b3a6e", "#b5622f", NAVY];
  box(8, UP - F, 0.15, M("#e4d5c2", 0.9), -9.9, F + (UP - F) / 2, -4.4, 0, false);
  for (let r = 0; r < 4; r++) { box(7.4, 0.06, 0.5, wood, -9.9, F + 0.85 + r * 0.95, -4.1, 0, false); for (let x = -13.4; x < -6.5; x += rr(0.13, 0.2)) if (rnd() < 0.92) box(0.11, rr(0.5, 0.75), 0.36, M(pick(bookCols), 0.8), x, F + 1.2 + r * 0.95, -4.1, 0, false); }
  for (const x of [-11.6, -8.2]) { box(2.2, 0.08, 1.0, wood, x, F + 0.8, -2.1); add(new THREE.SphereGeometry(0.11, 12, 10), glow("#ffe2b0", 5), x, F + 1.25, -2.1, 0, false); }
  P("#ffdcae", 26, 9, -9.9, 4.2, -2.2);
  box(8, UP - F, 0.15, M("#e9ddcd", 0.9), 9.9, F + (UP - F) / 2, -5.2, 0, false); box(4.8, 1.7, 0.06, M("#1d3b34", 0.8), 9.9, 3.6, -5.1, 0, false); box(5.0, 0.08, 0.12, wood, 9.9, 2.72, -5.05, 0, false);
  for (const x of [7.6, 9.9, 12.2]) for (const z of [-1.6, -3.2]) { box(1.3, 0.07, 0.6, wood, x, F + 0.78, z); box(0.5, 0.06, 0.45, navy, x, F + 0.48, z + 0.55); }
  P("#ffe3bd", 26, 9, 9.9, 4.2, -2.4);

  /* ── the plaza, lawns and the road ── */
  box(700, 0.02, 700, M("#22252c", 0.92), 0, -0.15, 0, 0, false);
  box(360, 0.14, 34, M("#8b8377", 0.95), 0, -0.07, -4.6, 0, false);
  box(12.4, 0.02, 7.2, M("#a59c8d", 0.9), 0, 0.005, 8.6, 0, false);
  box(360, 0.16, 0.28, M("#bdb8ae", 0.9), 0, -0.06, 12.54, 0, false);
  for (let x = -170; x < 170; x += 7) box(2.6, 0.01, 0.16, M("#c9c6bd", 0.8), x, -0.135, 17.4, 0, false);
  const leaf = M("#3f6b34", 0.9), leafD = M("#2a4d28", 0.9), bark = M("#5d4d3c", 1);
  const tree = (x, z, h, r = 1) => { add(new THREE.CylinderGeometry(0.14 * r, 0.2 * r, h, 10), bark, x, h / 2, z); for (let i = 0; i < 7; i++) add(new THREE.SphereGeometry(rr(0.9, 1.35) * r, 14, 12), i % 2 ? leaf : leafD, x + rr(-0.9, 0.9) * r, h + rr(-0.3, 1.3) * r, z + rr(-0.8, 0.8) * r); };
  for (const s of [-1, 1]) {
    box(6.6, 0.12, 5.2, M("#34563a", 1), s * 10.4, 0.06, 4.1, 0, false);                                      // lawn
    add(new RoundedBoxGeometry(6.8, 0.7, 0.7, 4, 0.3), leafD, s * 10.4, 0.4, 6.9);                            // hedge
    for (const x of [8.4, 12.2]) for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(rr(0.4, 0.6), 12, 10), i % 2 ? leaf : leafD, s * x + rr(-0.3, 0.3), 0.45 + rr(0, 0.5), 2.3 + rr(-0.3, 0.3));
    for (const z of [7.4, 9.6, 11.6]) { add(new THREE.CylinderGeometry(0.07, 0.09, 0.8, 10), navy, s * 5.6, 0.4, z); add(new THREE.SphereGeometry(0.11, 12, 10), glow("#ffdca6", 7), s * 5.6, 0.86, z, 0, false); }
    if (s > 0 || shot !== "home") { tree(s * 16.8, 5.0, 5.2, 1.25); tree(s * 23.5, 3.2, 6.4, 1.4); tree(s * 31, 6, 5.6, 1.3); }
    if (s > 0 || shot !== "home") { add(new THREE.CylinderGeometry(0.08, 0.11, 6.6, 10), navy, s * 18.5, 3.3, 11.6); box(0.1, 0.1, 1.7, navy, s * 18.5, 6.6, 12.3); add(new RoundedBoxGeometry(0.3, 0.1, 0.62, 2, 0.04), glow("#ffd7a0", 9), s * 18.5, 6.53, 13.0, 0, false); } P("#ffc98a", 70, 22, s * 18.5, 6.3, 13.0);
    P("#ffcf96", 12, 9, s * 9.9, 0.7, 2.0);                                                                    // the wall washed from the lawn
  }
  // a welcome board by the steps
  { const m = words(512, 768, (g) => { g.fillStyle = NAVY; g.fillRect(0, 0, 512, 768); g.strokeStyle = GOLD; g.lineWidth = 8; g.strokeRect(26, 26, 460, 716);
      g.fillStyle = GOLD; g.font = `800 96px ${FONT}`; g.letterSpacing = "8px"; g.fillText("KARIBU", 260, 200); g.fillRect(160, 290, 192, 5);
      g.fillStyle = "#f6efe2"; g.letterSpacing = "1px"; g.font = `500 58px ${FONT}`; g.fillText("Welcome,", 256, 400); g.fillText("new students", 256, 480); g.fillStyle = GOLD; g.font = `800 34px ${FONT}`; g.letterSpacing = "4px"; g.fillText("EA TRADE LINK", 258, 650); }, 0.55);
    const g = new THREE.Group(); g.position.set(7.3, 0, 8.7); g.rotation.y = -0.25; scene.add(g);
    for (const s of [-1, 1]) { const b = box(0.9, 1.36, 0.04, M("#1a1712", 0.7), 0, 0.67, s * 0.24, 0, true, g); b.rotation.x = -s * 0.19; const f = add(new THREE.PlaneGeometry(0.82, 1.24), m, 0, 0.67, s * 0.265, s > 0 ? 0 : Math.PI, false, g); f.rotation.x = -s * 0.19; } }

  // the buildings beside the hall
  const paneLit = warm.map((c) => [glow(c, 0.8), glow(c, 1.5)]).flat(), paneDark = M("#161c24", 0.15, { metalness: 0.7 }), pane = new THREE.PlaneGeometry(1.2, 1.5);
  const block = (x0, w, h, color) => { const z0 = rr(-3.5, -1.5); box(w, h, 10, M(color, 0.95), x0 + w / 2, h / 2, z0 - 5); box(w + 0.3, 0.25, 10.3, M("#55524d", 0.9), x0 + w / 2, h + 0.12, z0 - 5);
    const cols = Math.floor(w / 2.4), floors = Math.floor((h - 1.4) / 3.1); for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) add(pane, rnd() < 0.27 ? pick(paneLit) : paneDark, x0 + (c + 0.5) * (w / cols), 2.4 + f * 3.1, z0 + 0.02, 0, false); };
  const tones = ["#8f8778", "#9a8f80", "#7e8388", "#8d8275", "#84786c"];
  // the wide home banner keeps its left side empty for the words
  let x = -W / 2 - 5; if (shot !== "home") for (const [w, h] of [[12, 12.6], [10, 8.4], [13, 15.4], [11, 9.6], [12, 13]]) { x -= w; block(x, w, h, pick(tones)); x -= 1.5; }
  x = W / 2 + 5; for (const [w, h] of [[11, 7.2], [12, 8.2], [10, 12], [13, 9.4], [12, 13]]) { block(x, w, h, pick(tones)); x += w + 1.5; }

  /* ── the city behind: lit towers, the Canton Tower, the twin towers ── */
  const cityTex = () => { const c = document.createElement("canvas"); c.width = 256; c.height = 512; const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 256, 512); for (let y = 10; y < 512; y += 22) for (let x = 8; x < 256; x += 20) if (rnd() < 0.36) { g.fillStyle = pick(["#ffcf8a", "#ffe2b0", "#ffb35e", "#d8e6ff", "#bcd0ff"]); g.globalAlpha = rr(0.35, 1); g.fillRect(x, y, 11, 12); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const ct = [cityTex(), cityTex(), cityTex()];
  const TX = LAY.tx, TZ = LAY.tz, TWX = LAY.wx, TWZ = LAY.wz;
  for (let i = 0; i < 64; i++) { const w = rr(12, 26), h = rr(12, 34) + (rnd() < 0.1 ? rr(8, 18) : 0), bx = rr(-360, 360), bz = -rr(125, 350); if (shot === "home" && (bx + 20) / (58 - bz) < 0.16) continue; if (Math.abs(bx - TX * (1 - bz / TZ * 0 ) ) < 0 || Math.abs(bx * 90 / -bz - TX) < 16 || Math.abs(bx * 230 / -bz - TWX - 9) < 22) continue;
    const t = pick(ct).clone(); t.repeat.set(Math.max(1, Math.round(w / 12)), Math.max(1, Math.round(h / 30))); t.needsUpdate = true;
    box(w, h, rr(12, 26), new THREE.MeshStandardMaterial({ color: pick(["#3f4358", "#4b4a55", "#363d52"]), roughness: 0.9, emissive: "#fff", emissiveIntensity: 0.5, emissiveMap: t }), bx, h / 2, bz, 0, false); }

  { // the Canton Tower: straight columns between two turned ovals make the waist
    const g = new THREE.Group(); g.position.set(TX, 0, TZ); scene.add(g);
    const Ht = LAY.th, B = Ht * 0.84, N = 20, turn = 2.05, R = Ht / 96, lit = new THREE.MeshBasicMaterial({ vertexColors: true });
    const hue = (k) => new THREE.Color().setHSL(0.03 + 0.77 * Math.pow(k, 1.7), 1, 0.56).multiplyScalar(1.9);
    const at = (i, k) => { const a = (i / N) * Math.PI * 2, b = a + turn; return V((Math.cos(a) * 6.6 * (1 - k) + Math.cos(b) * 4.5 * k) * R, B * k, (Math.sin(a) * 5.2 * (1 - k) + Math.sin(b) * 3.5 * k) * R); };
    const paint = (geo, k0) => { const p = geo.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const q = hue(k0 ?? Math.min(1, Math.max(0, p.getY(i) / B))); c.set([q.r, q.g, q.b], i * 3); } geo.setAttribute("color", new THREE.BufferAttribute(c, 3)); return geo; };
    for (let i = 0; i < N; i++) add(paint(new THREE.TubeGeometry(new THREE.LineCurve3(at(i, 0), at(i, 1)), 30, 0.12 * R, 5)), lit, 0, 0, 0, 0, false, g);
    for (let j = 1; j <= 26; j++) { const k = j / 26; add(paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: N }, (_, i) => at(i, k)), true), N * 3, 0.07 * R, 4, true), k), lit, 0, 0, 0, 0, false, g); }
    add(new THREE.CylinderGeometry(1.3 * R, 1.7 * R, B, 18), M("#1a1f38", 0.7, { emissive: "#4a5078", emissiveIntensity: 0.35 }), 0, B / 2, 0, 0, false, g);
    const cap = add(new THREE.CylinderGeometry(4.5 * R, 4.5 * R, 0.6 * R, 40), M("#cfd6ea", 0.5, { emissive: "#c7b6ff", emissiveIntensity: 0.6 }), 0, B + 0.3 * R, 0, turn, false, g); cap.scale.z = 3.5 / 4.5;
    add(new THREE.CylinderGeometry(0.12 * R, 0.55 * R, Ht - B, 10), M("#dfe5f2", 0.5, { emissive: "#8d96b8", emissiveIntensity: 0.5 }), 0, B + (Ht - B) / 2, 0, 0, false, g);
    add(new THREE.SphereGeometry(0.42, 12, 10), glow("#ff3a2c", 6), 0, Ht + 0.3, 0, 0, false, g); }
  { // the twin towers and their bridge
    const Ht = LAY.wh, bands = (() => { const c = document.createElement("canvas"); c.width = 64; c.height = 256; const g = c.getContext("2d"); g.fillStyle = "#000"; g.fillRect(0, 0, 64, 256); for (let y = 2; y < 256; y += 8) for (let x = 0; x < 64; x += 8) if (rnd() < 0.8) { g.fillStyle = rnd() < 0.2 ? "#ffe2b0" : "#dbe6ff"; g.globalAlpha = rr(0.5, 1); g.fillRect(x + 1, y, 6, 4); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 6); return t; })();
    const steel = new THREE.MeshStandardMaterial({ color: "#7d88a6", roughness: 0.4, metalness: 0.5, emissive: "#fff", emissiveMap: bands, emissiveIntensity: 0.85 });
    const prof = [[0.105, 0], [0.105, 0.6], [0.09, 0.6], [0.09, 0.7], [0.073, 0.7], [0.073, 0.78], [0.052, 0.78], [0.052, 0.83], [0.03, 0.855], [0.012, 0.9], [0.004, 1]].map(([r, y]) => V2(r * Ht, y * Ht));
    for (const s of [0, 1]) { add(new THREE.LatheGeometry(prof, 16), steel, TWX + s * Ht * 0.3, 0, TWZ, 0, false); add(new THREE.SphereGeometry(0.35, 10, 8), glow("#fff3da", 6), TWX + s * Ht * 0.3, Ht + 0.2, TWZ, 0, false); }
    box(Ht * 0.3, Ht * 0.022, Ht * 0.03, M("#aab4cc", 0.4, { emissive: "#dbe6ff", emissiveIntensity: 0.5 }), TWX + Ht * 0.15, Ht * 0.42, TWZ, 0, false); }

  /* ── people: students who can walk (legs and arms swing from the hip and shoulder) ── */
  const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 14), HAIR = M("#17100c", 0.95), lathe = (pts, mat, to, sz) => { const m = add(new THREE.LatheGeometry(pts.map(([r, y]) => V2(r, y)), 28), mat, 0, 0, 0, 0, true, to); m.scale.z = sz; return m; };
  const person = ({ skin, top, legs: lc = "#232a3c", skirt, gown, hair = "short", scarf, pack, hold, hat, b = 1, h = 1 }) => {
    const g = new THREE.Group(), body = new THREE.Group(); scene.add(g); g.add(body); body.scale.setScalar(h);
    const sk = M(skin, 0.55), tm = M(gown ?? top, 0.75), lm = skirt || gown ? sk : M(lc, 0.75), shoe = M(pick(["#1b1512", "#f1ede4", "#3a2a20", "#20263a"]), 0.45), a = (geo, mat, x, y, z, to = body) => add(geo, mat, x, y, z, 0, true, to);
    const legs = [-1, 1].map((s) => { const hip = new THREE.Group(); hip.position.set(s * 0.085, 0.88, 0); body.add(hip); a(cap(0.074, 0.3), lm, 0, -0.2, 0, hip);
      const knee = new THREE.Group(); knee.position.y = -0.41; hip.add(knee); a(cap(0.058, 0.3), lm, 0, -0.19, 0, knee); const ft = a(cap(0.043, 0.13), shoe, 0, -0.4, 0.05, knee); ft.rotation.x = Math.PI / 2; return { hip, knee }; });
    let drape = null;
    if (gown) drape = lathe([[0.3, 0.3], [0.29, 0.34], [0.2, 0.95], [0.185 * b, 1.3], [0.15, 1.4], [0.07, 1.44], [0, 1.445]], M(gown, 0.8, { side: THREE.DoubleSide }), body, 0.74);
    else { lathe([[0.135 * b, 0.84], [0.15 * b, 1.0], [0.172 * b, 1.2], [0.182 * b, 1.32], [0.15, 1.4], [0.07, 1.44], [0, 1.445]], tm, body, 0.68);
      if (skirt) drape = lathe([[0.27, 0.46], [0.26, 0.5], [0.17, 0.92], [0.13, 1.0]], M(skirt, 0.75, { side: THREE.DoubleSide }), body, 0.78); }
    if (gown) for (const s of [-1, 1]) { const st = box(0.055, 0.62, 0.02, gold, s * 0.075, 1.12, 0.128, 0, false, body); st.rotation.z = s * 0.1; }
    a(new THREE.CylinderGeometry(0.038, 0.044, 0.12, 12), sk, 0, 1.47, 0);
    const head = a(new THREE.SphereGeometry(0.1, 24, 18), sk, 0, 1.605, 0); head.scale.set(0.92, 1.13, 1);
    for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.0115, 8, 6), M("#120c0a", 0.3), s * 0.036, 1.622, 0.09, 0, false, body);
    box(0.036, 0.011, 0.012, M("#7a3a34", 0.5), 0, 1.557, 0.093, 0, false, body);
    if (scarf) { const sc = a(new THREE.SphereGeometry(0.117, 22, 16), M(scarf, 0.85), 0, 1.612, -0.034); sc.scale.y = 1.14; lathe([[0.2, 1.3], [0.15, 1.42], [0.105, 1.52]], M(scarf, 0.85, { side: THREE.DoubleSide }), body, 0.8); }
    else { const crown = a(new THREE.SphereGeometry(0.108, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), HAIR, 0, 1.615, -0.012); crown.rotation.x = -0.42; crown.scale.y = 1.12;
      if (hair === "afro") a(new THREE.SphereGeometry(0.16, 22, 16), HAIR, 0, 1.69, -0.08);
      if (hair === "bun") a(new THREE.SphereGeometry(0.062, 14, 12), HAIR, 0, 1.75, -0.07);
      if (hair === "braids") { const br = a(cap(0.06, 0.34), HAIR, 0, 1.4, -0.105); br.scale.set(1.7, 1, 0.55); } }
    if (hat) { a(new THREE.CylinderGeometry(0.1, 0.105, 0.07, 18), M(gown, 0.8), 0, 1.725, -0.01); const brd = box(0.34, 0.02, 0.34, M(gown, 0.8), 0, 1.77, -0.01, Math.PI / 4, true, body); box(0.012, 0.16, 0.012, gold, 0.12, 1.69, 0.12, 0, false, body); brd.rotation.x = 0.05; }
    const arms = [-1, 1].map((s, i) => { const sh = new THREE.Group(); sh.position.set(s * 0.2 * b, 1.37, 0); sh.rotation.z = s * 0.1; body.add(sh); a(new THREE.SphereGeometry(0.05, 12, 10), tm, 0, 0, 0, sh); a(cap(0.045, 0.2), tm, 0, -0.14, 0, sh);
      const el = new THREE.Group(); el.position.y = -0.28; el.rotation.x = -0.15; sh.add(el); a(cap(0.037, 0.2), gown ? tm : sk, 0, -0.13, 0, el); a(new THREE.SphereGeometry(0.037, 10, 8), sk, 0, -0.27, 0, el);
      if (hold === "scroll" && i) { const r = a(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 10), M("#f6efe2", 0.6), 0, -0.29, 0.03, el); r.rotation.x = Math.PI / 2; add(new THREE.TorusGeometry(0.027, 0.008, 6, 14), M("#a3262a", 0.5), 0, -0.29, 0.03, 0, false, el); }
      if (hold === "phone" && i) box(0.075, 0.15, 0.012, M("#0d1016", 0.3), 0, -0.31, 0.03, 0, false, el);
      if (hold === "books" && !i) for (let n = 0; n < 2; n++) box(0.2, 0.045, 0.27, M(pick(bookCols), 0.8), 0.03, -0.3 - n * 0.047, 0.06, 0, true, el);
      return { sh, el }; });
    if (pack) { a(new RoundedBoxGeometry(0.3, 0.42, 0.17, 3, 0.06), M(pack, 0.7), 0, 1.17, -0.185); a(new RoundedBoxGeometry(0.2, 0.16, 0.05, 2, 0.02), M(pack, 0.6), 0, 1.07, -0.28); }
    let roll = null;
    if (hold === "case") { roll = new THREE.Group(); roll.position.set(0.34, 0, -0.42); g.add(roll); add(new RoundedBoxGeometry(0.4, 0.62, 0.25, 3, 0.05), M(NAVY, 0.5), 0, 0.42, 0, 0, true, roll); box(0.42, 0.03, 0.27, gold, 0, 0.5, 0, 0, false, roll);
      for (const s of [-1, 1]) { box(0.02, 0.5, 0.02, M("#9aa0aa", 0.3, { metalness: 0.7 }), s * 0.1, 0.96, 0.06, 0, false, roll); add(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 10), M("#111", 0.8), s * 0.15, 0.05, 0, 0, false, roll).rotation.z = Math.PI / 2; } box(0.22, 0.025, 0.025, M("#9aa0aa", 0.3, { metalness: 0.7 }), 0, 1.2, 0.06, 0, false, roll); roll.rotation.x = -0.32; }
    return { g, body, legs, arms, drape, roll, k: rr(0.85, 1.15), ph: rr(0, 6.28) };
  };
  const pose = (w, x, y, z, ry, phase = null) => {
    w.g.position.set(x, y, z); w.g.rotation.y = ry; if (phase === null) return;
    const q = phase + w.ph, s = Math.sin(q), c = Math.cos(q), k = w.k;
    w.legs.forEach((l, i) => { const d = i ? -1 : 1; l.hip.rotation.x = -0.42 * s * d * k - 0.04; l.knee.rotation.x = 0.08 + 0.85 * Math.max(0, c * d) * k; });
    w.arms.forEach((m, i) => { const d = i ? -1 : 1, held = w.roll && i ? 0 : 1; m.sh.rotation.x = held ? 0.42 * s * d * k : -0.5; m.el.rotation.x = held ? -0.3 - 0.3 * Math.max(0, -s * d) : -0.1; });
    w.body.position.set(0.022 * s, 0.02 * Math.cos(q * 2), 0); w.body.rotation.set(0.05, 0.09 * s, 0.035 * s); if (w.drape) w.drape.rotation.x = -0.05 * Math.abs(s);
  };
  const route = (pts) => { const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); seg.push({ a, b, d, at: L }); L += d; }
    const at = (u) => { const q = Math.min(0.99999, Math.max(0, u)) * L, g = seg.findLast((e) => e.at <= q), k = (q - g.at) / g.d; return [g.a[0] + (g.b[0] - g.a[0]) * k, g.a[1] + (g.b[1] - g.a[1]) * k, (g.a[2] ?? 0) + ((g.b[2] ?? 0) - (g.a[2] ?? 0)) * k]; };
    return { L, at }; };
  const along = (w, r, u, steps = Math.round(r.L / 1.3)) => { const [x, z, y] = r.at(u), p0 = r.at(u - 0.012), p1 = r.at(u + 0.012); pose(w, x, y, z, Math.atan2(p1[0] - p0[0], p1[1] - p0[1]), u * steps * Math.PI * 2); };
  const twins = (o, n) => Array.from({ length: n }, () => person(o)); // the same person further along the way, so the loop meets itself
  const S1 = "#6b3f27", S2 = "#7a4a2e", S3 = "#8d5a3b", S4 = "#5a3421", CREAM = "#f1e8d8";

  // new students come up the steps with their cases; others leave after class; the pavement has people both ways
  const comers = twins({ skin: S2, top: "#c9772f", legs: "#232a3c", hair: "short", pack: NAVY, hold: "case", b: 1.06, h: 1.03 }, 3);
  const leavers = twins({ skin: S1, top: CREAM, skirt: "#31425e", hair: "braids", pack: "#8f2f2a", hold: "books" }, 2);
  const inPath = route([[-25, 9.4, 0], [-2.6, 9.0, 0], [-1.2, 5.75, 0], [-1.0, 3.3, F], [-0.7, 0.2, F], [-1.6, -3.4, F], [-5.2, -4.4, F]]);
  const outPath = route([[5.2, -4.2, F], [1.4, -3.2, F], [0.9, 0.2, F], [1.1, 3.3, F], [1.4, 5.75, 0], [3.4, 10.2, 0], [26, 10.6, 0]]);
  const lanes = [
    { ws: twins({ skin: S3, top: "#2f5a44", legs: "#e8dcc8", scarf: "#e8dcc8", pack: GOLD, hold: "books" }, 2), dir: 1, z: 10.6, off: 0.1 },
    { ws: twins({ skin: S4, top: "#f1e8d8", legs: "#232a3c", hair: "afro", pack: "#2f4858", b: 1.08, h: 1.04 }, 2), dir: 1, z: 11.3, off: 0.13 },
    { ws: twins({ skin: S2, top: "#8f2f2a", legs: "#3a3f4a", hair: "bun", pack: CREAM, h: 0.97 }, 2), dir: -1, z: 8.2, off: 0.37 },
    { ws: twins({ skin: S1, top: "#31425e", legs: "#c9b58f", hair: "short", hold: "phone", b: 1.05 }, 2), dir: -1, z: 7.5, off: 0.62 },
  ];
  // a graduate has her picture taken; the desk in the lobby is staffed
  const grad = person({ skin: S2, gown: "#0f1a3c", hat: 1, hair: "short", hold: "scroll" }), snapper = person({ skin: S3, top: "#c9a23a", legs: "#232a3c", hair: "afro", hold: "phone", b: 1.05 });
  const proud = person({ skin: S1, top: "#b5462f", skirt: "#b5462f", scarf: "#e3c9a0", h: 0.98 }), clerk = person({ skin: S3, top: NAVY, legs: NAVY, hair: "bun" });

  /* ── things that move: EA's shuttle, EA's lorry, a plane ── */
  const wheel = (to, x, z, r = 0.42) => { const w = add(new THREE.CylinderGeometry(r, r, 0.28, 22), M("#14161a", 0.8), x, r, z, 0, true, to); w.rotation.x = Math.PI / 2; };
  const dark = M("#0c1118", 0.1, { metalness: 0.6, emissive: "#ffcf8a", emissiveIntensity: 0.035 });
  const bus = new THREE.Group(); scene.add(bus);
  { add(new RoundedBoxGeometry(7.4, 2.55, 2.4, 4, 0.28), M("#f3eee4", 0.35, { metalness: 0.2 }), 0, 1.78, 0, 0, true, bus); box(7.42, 0.5, 2.42, navy, 0, 0.92, 0, 0, false, bus); box(7.42, 0.07, 2.42, gold, 0, 1.2, 0, 0, false, bus);
    box(5.9, 0.85, 2.43, dark, -0.5, 2.3, 0, 0, false, bus); box(0.5, 1.2, 2.1, dark, 3.48, 2.15, 0, 0, false, bus);
    for (const s of [-1, 1]) { const p = add(new THREE.PlaneGeometry(3.7, 0.58), eaName(NAVY), -0.5, 1.55, s * 1.205, s > 0 ? 0 : Math.PI, false, bus); p.renderOrder = 2; for (const x of [-2.4, 2.4]) wheel(bus, x, s * 1.05); box(0.06, 0.16, 0.36, glow("#fff0d0", 12), 3.72, 0.95, s * 0.8, 0, false, bus); box(0.06, 0.16, 0.36, glow("#ff2a18", 5), -3.72, 1.0, s * 0.8, 0, false, bus); }
    const l = new THREE.SpotLight("#ffeecb", 240, 28, 0.42, 0.8, 1.5); l.position.set(3.7, 1.0, 0); l.target.position.set(14, 0, 0); bus.add(l, l.target); }
  const lorry = new THREE.Group(); scene.add(lorry);
  { add(new RoundedBoxGeometry(2.3, 2.7, 2.45, 4, 0.22), M("#f3eee4", 0.35, { metalness: 0.2 }), 4.5, 1.95, 0, 0, true, lorry); box(0.4, 1.0, 2.2, dark, 5.5, 2.45, 0, 0, false, lorry); box(1.2, 0.8, 2.47, dark, 4.75, 2.5, 0, 0, false, lorry);
    box(8.4, 0.3, 2.3, M("#17191c", 0.7), 0.3, 0.85, 0, 0, true, lorry); const side = eaName("#f3d98a", NAVY);
    box(7.6, 2.75, 2.5, navy, -0.6, 2.4, 0, 0, true, lorry); for (const s of [-1, 1]) add(new THREE.PlaneGeometry(6.6, 1.03), side, -0.6, 2.45, s * 1.256, s > 0 ? 0 : Math.PI, false, lorry);
    for (const s of [-1, 1]) { for (const x of [4.5, -2.2, -3.4]) wheel(lorry, x, s * 1.08, 0.48); box(0.06, 0.18, 0.4, glow("#fff0d0", 12), 5.67, 1.0, s * 0.85, 0, false, lorry); box(0.06, 0.2, 0.3, glow("#ff2a18", 5), -4.42, 1.2, s * 0.95, 0, false, lorry); }
    const l = new THREE.SpotLight("#ffeecb", 240, 28, 0.42, 0.8, 1.5); l.position.set(5.7, 1.0, 0); l.target.position.set(16, 0, 0); lorry.add(l, l.target); }
  const plane = new THREE.Group(); scene.add(plane);
  { const white = M("#e9edf5", 0.4, { emissive: "#55607e", emissiveIntensity: 0.5 }), f = add(cap(1.5, 22), white, 0, 0, 0, 0, false, plane); f.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) { const w = box(5.2, 0.3, 13, white, -1.5, -0.3, s * 7, 0, false, plane); w.rotation.y = s * 0.42; const t = box(2.6, 0.2, 4.6, white, -11.2, 0.5, s * 2.6, 0, false, plane); t.rotation.y = s * 0.42; add(cap(0.7, 2.2), M("#c9d0de", 0.4), 0.6, -1.1, s * 5, 0, false, plane).rotation.z = Math.PI / 2; add(new THREE.SphereGeometry(0.3, 8, 6), glow(s > 0 ? "#3dff6a" : "#ff3a2c", 6), -3.2, -0.2, s * 13.2, 0, false, plane); }
    const fin = box(4.2, 4.6, 0.3, M(NAVY, 0.5, { emissive: "#27386e", emissiveIntensity: 0.6 }), -11, 2.6, 0, 0, false, plane); fin.rotation.z = 0.5; plane.userData.blink = add(new THREE.SphereGeometry(0.42, 8, 6), glow("#ffffff", 9), 0, -1.6, 0, 0, false, plane); }

  /* ── sky and light ── */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 } },
    vertexShader: "varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 d;uniform float t;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+vec2(7.1,3.3);a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float y=max(v.y,0.);float w=pow(max(dot(normalize(vec3(v.x,0.,v.z)),normalize(vec3(.45,0.,-.9))),0.),2.);
    vec3 top=vec3(.004,.008,.026),mid=vec3(.016,.026,.085),low=mix(vec3(.05,.045,.13),vec3(.3,.13,.13),w);
    vec3 c=mix(low,mid,smoothstep(.02,.26+.1*w,y));c=mix(c,top,smoothstep(.22,.8,y));
    vec2 q=v.xz/(y+.16);float cl=smoothstep(.55,.9,fb(q*vec2(.5,1.2)+vec2(3.+.05*sin(t*6.2832),1.)));
    c=mix(c,mix(vec3(.03,.04,.075),vec3(.46,.19,.13),w*exp(-y*6.)),cl*.6*smoothstep(.02,.14,y));
    vec2 g=floor(v.xz/(v.y+.35)*430.);float s=step(.9984,h(g))*smoothstep(.22,.7,y)*(1.-cl);c+=s*vec3(.55,.6,.7)*(.6+.4*sin(t*12.5664+h(g+3.)*40.));
    gl_FragColor=vec4(c,1.);}` }));
  scene.add(sky);
  const env = new THREE.Scene(); env.add(sky.clone());
  scene.fog = new THREE.FogExp2("#171c36", 0.003);
  const key = new THREE.DirectionalLight("#fff", 1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -38, right: 38, top: 32, bottom: -30, near: 1, far: 190 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05; scene.add(key, key.target); key.target.position.set(0, 4, 4);
  scene.add(new THREE.HemisphereLight("#8fa3c8", "#8a6a52", 0.24));

  /* ── motion: t runs 0 → 1 over the loop and meets itself ── */
  const ease = (k) => k * k * (3 - 2 * k), T2 = Math.PI * 2;
  const place = (t, shot) => {
    sky.material.uniforms.t.value = t;
    hands[1].rotation.z = -t * T2;
    comers.forEach((w, i) => along(w, inPath, (t / 3 + i / 3 + 0.2) % 1, 48));
    leavers.forEach((w, i) => along(w, outPath, (t / 2 + i / 2 + 0.36) % 1, 42));
    for (const { ws, dir, z, off } of lanes) ws.forEach((w, i) => { const u = (t / 2 + i / 2 + off) % 1; pose(w, dir * (-27 + 54 * u), 0, z, dir * Math.PI / 2, u * 40 * T2); });
    pose(grad, -3.4, 0, 7.3, 0.35 + 0.06 * Math.sin(t * T2)); grad.arms[1].sh.rotation.x = -2.3 + 0.2 * Math.sin(t * T2 * 2); grad.arms[1].el.rotation.x = -0.35; grad.body.rotation.z = 0.03 * Math.sin(t * T2 * 2); grad.body.position.y = 0.02 * Math.abs(Math.sin(t * T2 * 2));
    pose(proud, -4.3, 0, 7.5, 0.5 + 0.08 * Math.sin(t * T2 + 1)); proud.arms.forEach((m, i) => { m.sh.rotation.x = -1.0; m.sh.rotation.z = (i ? 1 : -1) * (-0.35 + 0.18 * Math.sin(t * T2 * 6)); m.el.rotation.x = -1.2; }); proud.body.position.y = 0.015 * Math.abs(Math.sin(t * T2 * 3));
    pose(snapper, -2.5, 0, 9.9, Math.PI + 0.42 + 0.05 * Math.sin(t * T2)); snapper.arms[1].sh.rotation.x = -1.45; snapper.arms[1].el.rotation.x = -1.0 + 0.06 * Math.sin(t * T2 * 2); snapper.body.rotation.x = 0.07;
    pose(clerk, 0.1, F, -6.1, 0.15 * Math.sin(t * T2)); clerk.arms[1].sh.rotation.x = -0.7 + 0.25 * Math.sin(t * T2 * 2); clerk.arms[1].el.rotation.x = -0.8;
    // the shuttle pulls up at the kerb, waits, and drives on; the lorry passes the other way
    { const u = (t + 0.9) % 1; bus.visible = u < 0.92;
      if (u < 0.3) { const k = u / 0.3, e = 1 - (1 - k) * (1 - k); bus.position.set(-62 + 71 * e, -0.14, 15.6 - 1.2 * ease(Math.max(0, k * 2 - 1))); }
      else if (u < 0.62) bus.position.set(9, -0.14, 14.4);
      else { const k = (u - 0.62) / 0.3; bus.position.set(9 + 70 * k * k, -0.14, 14.4 + 1.2 * ease(Math.min(1, k * 2.5))); } }
    lorry.position.set(95 - 190 * ((t + 0.05) % 1), -0.14, 21); lorry.rotation.y = Math.PI;
    plane.visible = shot !== "gate" && !portrait; { const u = (t + 0.3) % 1; plane.position.set(260 - 520 * u, 84 + 34 * u, -330); plane.rotation.set(0, Math.PI, -0.09); plane.userData.blink.visible = (t * 16) % 1 < 0.25; }
  };

  /* ── cameras ── */
  const sw = (t, k = 1) => Math.sin(t * T2) * k;
  // the sign-in pages: across the road, moving in a little and out again; the sky above the roof is kept for the page's words
  const gate = (t) => { const c = 0.5 - 0.5 * Math.cos(t * T2), r = (portrait ? 36 : 38) * (1 - (portrait ? 0.045 : 0.07) * c), a = (portrait ? 0.06 : 0.1) + sw(t, 0.045);
    return { pos: V(Math.sin(a) * r, (portrait ? 3.2 : 2.9) + 0.4 * c, Math.cos(a) * r), look: portrait ? V(0, 14.9 - 0.5 * c, 0) : V(0, 9.2 - 0.4 * c, 0), fov: portrait ? 50 : 34 }; };
  // the home banner on a wide screen: the hall stands to the right, the left is kept calm for the words
  const home = (t) => { const c = 0.5 - 0.5 * Math.cos(t * T2), a = -0.33 + sw(t, 0.025), r = 62 * (1 - 0.05 * c); return { pos: V(Math.sin(a) * r, 3, Math.cos(a) * r), look: V(-15.2, 8.6, 0), fov: 27 }; };
  return { scene, key, place, gate, home, anchors: {}, env, sky };
}
