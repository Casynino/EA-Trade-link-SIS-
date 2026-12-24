/* Films EA's live city (components/scene/city.js) for the promo videos: each shot is a flight from one camera
   place to another. Run by city.mjs. Places in the city (metres): Canton Tower 170,-190 · fair hall 595,-190 ·
   twin towers 850,-700 · university 130,345 · EA's warehouse 938,420 · the river runs between z -100 and 240. */
import { film } from "/city.js";
const SHOTS = {
  // the whole city, as the home banner shows it on a phone, drifting closer
  wide: [{ pos: [-790, 520, 1470], look: [470, 330, -260], fov: 44 }, { pos: [-640, 450, 1250], look: [470, 300, -260], fov: 44 }],
  // the picture people see when the site's link is shared (wide, the words go on the left)
  share: [{ pos: [-60, 400, 1780], look: [20, 250, -150], fov: 32 }, { pos: [-60, 400, 1780], look: [20, 250, -150], fov: 32 }],
  // down to the university, the Canton Tower behind it
  study: [{ pos: [-420, 300, 1050], look: [300, 300, -200], fov: 44 }, { pos: [50, 64, 650], look: [140, 50, 300], fov: 46 }],
  // standing over the campus: a calm backdrop for a phone or a computer in front
  campus: [{ pos: [10, 96, 740], look: [140, 110, 300], fov: 46 }, { pos: [50, 70, 660], look: [140, 96, 300], fov: 46 }],
  // EA's port and warehouse
  trade: [{ pos: [560, 210, 900], look: [760, 110, 300], fov: 44 }, { pos: [770, 86, 770], look: [925, 6, 430], fov: 46 }],
  // over the river to the fair hall
  fair: [{ pos: [300, 190, 420], look: [560, 150, -190], fov: 44 }, { pos: [455, 80, 330], look: [590, 40, -190], fov: 46 }],
};
const ease = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
let draw, canvas;
window.setup = (w, h) => { canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h; document.body.append(canvas); draw = film(canvas, w, h); return Object.keys(SHOTS); };
// k: how far along the flight (0 to 1); t: the city's own clock in seconds (traffic, ships, the plane, the tower's lights)
window.frame = async ({ shot, k, t }) => {
  const [a, b] = SHOTS[shot], e = ease(Math.min(1, Math.max(0, k)));
  draw(t, mix(a.pos, b.pos, e), mix(a.look, b.look, e), a.fov + (b.fov - a.fov) * e);
  const blob = await new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.96));
  await fetch("/frame", { method: "POST", body: blob });
};
