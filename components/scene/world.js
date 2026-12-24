// @ts-nocheck
/*
  EA TRADE LINK'S WORLD, AS SHAPES.

  The scene behind the home page and the sign-in pages is not a film: the page draws it, live (engine.js),
  so it is moving the moment the page opens and nothing has to download (Nino, 24 Dec 2026, after ZELab's
  sign-in scene). This file is the world itself: Guangzhou at dusk — the university hall where EA's students
  arrive, the port with its crane and containers, the trade-fair hall, EA's warehouse, the Canton Tower,
  the city behind, the road with EA's lorries and shuttles, the ships on the river and the plane overhead.

  Everything is a box row [width, height, depth, x, y, z, yaw°, material, tag]. A material is the colour (or
  print) of each face: [top, +x, -x, +z, -z, bottom, fixed brightness, sheen]. The camera stands at -x, +z, so
  a building shows its top, its -x side and its +z side: fronts face +z.
*/
export const SHORE = 1100, LANE = SHORE + 760, PORT = [2300, 900], HALL = [-300, -130]

function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

export function buildWorld() {
  const mats = [], tex = [], paints = [], flats = [], solid = [], lights = [], water = [], mesh = {}
  const rnd = rng(7), rr = (a, b) => a + rnd() * (b - a), pick = (list) => list[Math.floor(rnd() * list.length)]

  // ── materials ──
  const mat = (top, px, nx, pz, nz, bottom = null, shade = 0, sheen = 0) => mats.push([top, px, nx, pz, nz, bottom, shade, sheen]) - 1
  const paint = (c, shade = 0, sheen = 0) => mat(c, c, c, c, c, null, shade, sheen)
  const roofed = (roof, wall, shade = 0) => mat(roof, wall, wall, wall, wall, null, shade, 0)

  // ── prints: each gets a place on one 1024 x 1024 sheet, painted in the browser when the scene starts ──
  let sx = 4, sy = 4, row = 0
  function print(w, h, colour, draw) {
    if (sx + w + 4 > 1024) { sx = 4; sy += row + 8; row = 0 }
    tex.push([sx, sy, w, h, colour]); paints.push(draw); sx += w + 8; row = Math.max(row, h)
    return -tex.length // a face that carries print i is written -1 - i
  }
  const hex = (c) => "#" + c.toString(16).padStart(6, "0")
  const NAVY = 0x101c46, GOLD = 0xd4af37, CREAM = 0xe9dfc6, WARM = "#ffd98a"
  /** A wall with rows of windows, some lit. */
  function windows(cols, rows, wall, lit, seed, glass = "#232a44", glow = WARM) {
    return (g, w, h) => { const r = rng(seed); g.fillStyle = hex(wall); g.fillRect(0, 0, w, h)
      const cw = w / cols, ch = h / rows
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { g.fillStyle = r() < lit ? (r() < 0.25 && glow === WARM ? "#fff1c4" : glow) : glass; g.fillRect(i * cw + cw * 0.26, j * ch + ch * 0.2, cw * 0.48, ch * 0.56) } }
  }
  const label = (g, text, x, y, size, colour, weight = 800) => { g.font = `${weight} ${size}px Archivo, "Helvetica Neue", Arial, "PingFang SC", "Noto Sans SC", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = colour; g.fillText(text, x, y) }
  const ribs = (g, w, h, step = 8) => { g.fillStyle = "rgba(0,0,0,0.16)"; for (let x = 0; x < w; x += step) g.fillRect(x, 0, step / 2.4, h) }

  const P = {
    hallFront: print(400, 110, 0xd9c9a0, windows(14, 4, CREAM, 0.62, 3)),
    hallSide: print(96, 110, 0xd9c9a0, windows(3, 4, CREAM, 0.5, 4)),
    centre: print(152, 160, 0xd9c9a0, (g, w, h) => { windows(5, 5, CREAM, 0.7, 5)(g, w, h)
      g.fillStyle = hex(CREAM); g.fillRect(0, h * 0.6, w, h * 0.4)
      g.fillStyle = "#5a2418"; g.fillRect(w * 0.2, h * 0.6, w * 0.6, h * 0.07) // the name board's beam
      g.fillStyle = "#ffcf7a"; g.fillRect(w * 0.3, h * 0.7, w * 0.4, h * 0.3) // the open doors, lit
      g.fillStyle = "#16181f"; g.fillRect(w * 0.27, h * 0.6, w * 0.46, h * 0.075); label(g, "UNIVERSITY", w / 2, h * 0.64, 9, "#f0cf6a") }),
    dorm: print(150, 90, 0xb9b3a4, windows(9, 5, 0xcfc8b6, 0.4, 6)),
    dormSide: print(70, 90, 0xb9b3a4, windows(4, 5, 0xcfc8b6, 0.3, 8)),
    city1: print(60, 150, 0x1a2140, windows(5, 14, 0x141b3a, 0.26, 11, "#0f1634", "#d8b46a")),
    city2: print(60, 150, 0x1a2140, windows(6, 16, 0x182042, 0.34, 12, "#111a3e", "#c9a864")),
    city3: print(60, 150, 0x1a2140, windows(4, 12, 0x121936, 0.22, 13, "#0e1534", "#a9bbe6")),
    twin: print(64, 200, 0x8fa3cc, windows(6, 26, 0x2a3656, 0.7, 21, "#1b2646", "#e6efff")),
    twinTop: print(64, 60, 0x8fa3cc, windows(5, 7, 0x2a3656, 0.8, 22, "#1b2646", "#f2f6ff")),
    home: print(60, 28, 0x9a968c, windows(3, 1, 0x9a968c, 0.66, 23, "#3a3f52")),
    pitch: print(160, 100, 0x2a6a44, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#2a6a44" : "#2f7550"; g.fillRect((i * w) / 8, 0, w / 8 + 1, h) }
      g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = 2; g.strokeRect(6, 6, w - 12, h - 12); g.beginPath(); g.moveTo(w / 2, 6); g.lineTo(w / 2, h - 6); g.stroke()
      g.beginPath(); g.arc(w / 2, h / 2, 14, 0, 7); g.stroke(); g.strokeRect(6, h / 2 - 20, 20, 40); g.strokeRect(w - 26, h / 2 - 20, 20, 40) }),
    lorry: print(300, 110, NAVY, (g, w, h) => { g.fillStyle = hex(NAVY); g.fillRect(0, 0, w, h); ribs(g, w, h); label(g, "EA Trade Link", w / 2, h / 2 + 2, 36, hex(GOLD)) }),
    shuttle: print(300, 96, 0xe8e6e0, (g, w, h) => { g.fillStyle = "#f1efe9"; g.fillRect(0, 0, w, h); g.fillStyle = "#1b2238"; g.fillRect(8, 10, w - 16, h * 0.36)
      g.fillStyle = "#f1efe9"; for (let x = 44; x < w - 20; x += 42) g.fillRect(x, 10, 4, h * 0.36); label(g, "EA Trade Link", w / 2, h * 0.72, 24, hex(NAVY)) }),
    stone: print(210, 34, 0x3a3836, (g, w, h) => { g.fillStyle = "#3a3836"; g.fillRect(0, 0, w, h); label(g, "INTERNATIONAL COLLEGE", w / 2, h / 2 + 1, 14, "#e6c558", 700) }),
    banner: print(200, 30, 0xb0201c, (g, w, h) => { g.fillStyle = "#b0201c"; g.fillRect(0, 0, w, h); label(g, "WELCOME NEW STUDENTS", w / 2, h / 2 + 1, 15, "#ffe08a", 700) }),
    expo: print(360, 64, 0x6f8fb8, (g, w, h) => { g.fillStyle = "#0f1730"; g.fillRect(0, 0, w, h)
      for (let x = 2; x < w; x += 15) { g.fillStyle = x % 4 ? "#9cc4ea" : "#cfe6ff"; g.fillRect(x, h * 0.34, 12, h * 0.62) }
      g.fillStyle = "#f4f2ec"; g.fillRect(0, 0, w, h * 0.3); label(g, "CANTON FAIR", w / 2, h * 0.16, 17, hex(NAVY)) }),
    expoSide: print(150, 64, 0x6f8fb8, (g, w, h) => { g.fillStyle = "#0f1730"; g.fillRect(0, 0, w, h); for (let x = 2; x < w; x += 15) { g.fillStyle = "#9cc4ea"; g.fillRect(x, h * 0.34, 12, h * 0.62) } g.fillStyle = "#f4f2ec"; g.fillRect(0, 0, w, h * 0.3) }),
    depot: print(230, 84, 0xc9c5bb, (g, w, h) => { g.fillStyle = "#d8d4ca"; g.fillRect(0, 0, w, h); ribs(g, w, h, 10)
      g.fillStyle = hex(NAVY); g.fillRect(0, 0, w, h * 0.26); label(g, "EA Trade Link", w / 2, h * 0.14, 17, hex(GOLD))
      for (const x of [0.12, 0.42, 0.72]) { g.fillStyle = x === 0.42 ? "#ffcf7a" : "#3b4258"; g.fillRect(w * x, h * 0.42, w * 0.2, h * 0.58) } }),
    disc: print(40, 40, 0x1a1a1e, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = "#15161a"; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 1, 0, 7); g.fill(); g.fillStyle = "#9aa0ac"; g.beginPath(); g.arc(w / 2, w / 2, w * 0.22, 0, 7); g.fill(); g.fillStyle = "#15161a"; g.fillRect(w / 2 - 1, w * 0.26, 2, w * 0.48) }),
    planeSide: print(260, 30, 0xe8e8ee, (g, w, h) => { g.fillStyle = "#eef0f4"; g.fillRect(0, 0, w, h); g.fillStyle = hex(NAVY); g.fillRect(0, h * 0.62, w, h * 0.12); g.fillStyle = "#27304e"; for (let x = 30; x < w - 26; x += 9) g.fillRect(x, h * 0.3, 5, h * 0.2) }),
  }
  const box = (colour, name) => print(64, 30, colour, (g, w, h) => { g.fillStyle = hex(colour); g.fillRect(0, 0, w, h); ribs(g, w, h, 6); if (name) label(g, "EA", w / 2, h / 2 + 1, 15, hex(GOLD)) })
  const CAN = [box(NAVY, true), box(0xb23a2a), box(0x1f6f78), box(0xc9862c), box(0xd9d6cf), box(0x34406e)]
  const container = CAN.map((p, i) => mat([NAVY, 0xb23a2a, 0x1f6f78, 0xc9862c, 0xd9d6cf, 0x34406e][i], p, p, p, p, null, 0.95, 0))
  const disc = -P.disc - 1 // its place in the list: a face with this print rolls

  const M = {
    tile: paint(0x2b3142), tileEdge: mat(0x2b3142, 0x2f8a8f, 0x2f8a8f, 0x2f8a8f, 0x2f8a8f, 0x1c2030), ridge: paint(0x232838),
    hall: mat(0x2b3142, P.hallSide, P.hallSide, P.hallFront, P.hallFront, null, 1.06, 0),
    centre: mat(0x2b3142, P.hallSide, P.hallSide, P.centre, P.hallFront, null, 1.1, 0),
    dorm: mat(0x3a4052, P.dormSide, P.dormSide, P.dorm, P.dorm, null, 0.82, 0),
    red: paint(0xb3261c, 1), cream: paint(CREAM), stone: mat(0x3a3836, 0x3a3836, 0x3a3836, P.stone, P.stone, null, 1.05, 0),
    banner: mat(0xb0201c, 0xb0201c, 0xb0201c, P.banner, P.banner, null, 1.1, 0), pier: paint(0xcfc6ae), lamp: paint(0xfff0c4, 1.27),
    trunk: paint(0x3a2a22), gold: paint(0xc9972c, 0.92), gold2: paint(0xdaae3c, 0.96), green: paint(0x1f4a35), green2: paint(0x275a3e), far: paint(0x1b3528),
    house: mat(0x343a4e, P.home, P.home, P.home, P.home, null, 0.95, 0), twin: mat(0xb9c6e2, P.twin, P.twin, P.twin, P.twin, null, 1.14, 0), twinTop: mat(0xdfe6f6, P.twinTop, P.twinTop, P.twinTop, P.twinTop, null, 1.2, 0),
    pitch: mat(P.pitch, 0x2a6a44, 0x2a6a44, 0x2a6a44, 0x2a6a44, null, 1.05, 0), neon: [0x58d6ff, 0xff6fae, 0xffc45e, 0x9c7dff].map((c) => paint(c, 1.2)), steel: paint(0xc8452e, 0.95), steelDark: paint(0x8a2e20),
    quay: paint(0x454b60), white: paint(0xeceae4, 1), glass: paint(0x1a2136, 0.9, 1), dark: paint(0x17181d), navy: paint(NAVY, 0.9),
    expo: mat(0xdfe3ea, P.expoSide, P.expoSide, P.expo, P.expo, null, 1.12, 0), expoRoof: paint(0xdfe3ea, 0.9),
    depot: mat(0x4a5064, 0xc9c5bb, 0xc9c5bb, P.depot, 0xc9c5bb, null, 1.02, 0), carton: mat(0xb98a52, 0xa67a46, 0xa67a46, 0xa67a46, 0xa67a46),
    city: [P.city1, P.city2, P.city3].map((p) => mat(0x0c1126, p, p, p, p, null, 1, 0)),
    wheel: mat(0x15161a, 0x15161a, 0x15161a, P.disc, P.disc, null, 1, 0),
    lorryBox: mat(0x16245a, NAVY, NAVY, P.lorry, P.lorry, null, 1, 0), cab: paint(0xe9e4d8, 1, 1), chassis: paint(0x191b22),
    shuttle: mat(0xf1efe9, 0xf1efe9, 0xf1efe9, P.shuttle, P.shuttle, null, 1.05, 1), plane: mat(0xeef0f4, 0xeef0f4, 0xeef0f4, P.planeSide, P.planeSide, 0xb9bcc6, 1.1, 0),
    hull: mat(0x2a3048, 0x141a30, 0x141a30, 0x141a30, 0x141a30), skin: [0x6b4a36, 0x4a3226, 0x8a6248, 0xc9a07a].map((c) => paint(c)),
    cloth: [0x2c4a8a, 0xb23a2a, 0xe6e2d8, 0x1f6f78, 0xc9862c, 0x3a3f52, 0x7a2e5a, GOLD].map((c) => paint(c)), legs: paint(0x20242e), pack: paint(0x101c46),
    cars: [0xd8d9d6, 0x232a38, 0x7c2318, 0x2c4a8a].map((c) => paint(c, 0, 1)),
  }
  const ramp = [0xffc45e, 0xff9f6a, 0xff7d86, 0xd77dc8, 0x9c7dff, 0x7f9dff, 0x74cdfa]
  const blend = (a, b, t) => { const ch = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t); return (ch(16) << 16) | (ch(8) << 8) | ch(0) }

  const B = (list, w, h, d, x, y, z, yaw, m, tag = 0) => list.push([w, h, d, x, y, z, yaw, m, tag])
  const S = (...a) => B(solid, ...a), F = (w, d, x, z, yaw, m) => B(flats, w, 1, d, x, 1, z, yaw, m)
  const pool = (x, z, rx, rz, alpha, rgb = 0xffd9a0) => lights.push([x, z, rx, rz, rgb, alpha])

  // ── the ground: fields on the plain, the campus, the quay ──
  const field = [0x1a2238, 0x1f2840, 0x1c2636, 0x222a42].map((c) => paint(c))
  for (let i = 0; i < 26; i++) F(rr(900, 2600), rr(500, 1500), rr(-7000, 8000), rr(-9000, -1600), rr(-20, 20), pick(field))
  const paving = paint(0x4a4f63), lawn = paint(0x21402f), apron = paint(0x3a3f52)
  F(1560, 1010, HALL[0], HALL[1] + 250, 0, paving); F(420, 300, HALL[0] - 480, HALL[1] + 440, 0, lawn); F(420, 300, HALL[0] + 480, HALL[1] + 440, 0, lawn)
  F(1500, 430, PORT[0], SHORE - 215, 0, M.quay); F(900, 760, 760, -640, 0, apron); F(1300, 760, 2500, -560, 0, apron)

  // ── the university hall: two wings, a taller middle, tiled roofs with a painted band under the eaves ──
  const [hx, hz] = HALL
  const roof = (w, d, x, y, z) => { S(w + 90, 14, d + 90, x, y, z, 0, M.tileEdge); S(w - 20, 34, d - 30, x, y + 14, z, 0, M.tile); S(w - 150, 26, Math.max(40, d - 170), x, y + 48, z, 0, M.tile); S(w - 240, 16, 30, x, y + 74, z, 0, M.ridge) }
  S(1160, 300, 260, hx, 0, hz, 0, M.hall); roof(1160, 260, hx, 300, hz)
  S(400, 430, 300, hx, 0, hz + 10, 0, M.centre); roof(400, 300, hx, 430, hz + 10)
  S(330, 10, 120, hx, 0, hz + 215, 0, M.pier); S(340, 12, 130, hx, 132, hz + 210, 0, M.tileEdge); S(280, 22, 90, hx, 144, hz + 210, 0, M.tile)
  for (const x of [-140, -50, 50, 140]) S(18, 124, 18, hx + x, 8, hz + 258, 0, M.red)
  pool(hx, hz + 330, 620, 260, 0.34); pool(hx - 420, hz + 250, 330, 170, 0.2); pool(hx + 420, hz + 250, 330, 170, 0.2)
  // the dormitories behind, the gate, the wall, the name stone and the welcome banner
  S(520, 210, 170, hx - 520, 0, hz - 470, 0, M.dorm); S(540, 12, 190, hx - 520, 210, hz - 470, 0, M.tile)
  S(520, 250, 170, hx + 460, 0, hz - 520, 0, M.dorm); S(540, 12, 190, hx + 460, 250, hz - 520, 0, M.tile)
  const gz = hz + 740
  for (let x = -760; x <= 760; x += 190) if (Math.abs(x) > 130) { S(26, 56, 26, hx + x, 0, gz, 0, M.pier); S(14, 14, 14, hx + x, 56, gz, 0, M.lamp) }
  for (const s of [-1, 1]) { S(600, 26, 8, hx + s * 460, 0, gz, 0, paint(0x2a2f40)); S(40, 96, 40, hx + s * 120, 0, gz, 0, M.pier); S(64, 12, 64, hx + s * 120, 96, gz, 0, M.tileEdge) }
  S(260, 70, 30, hx - 330, 0, gz + 40, 0, M.stone); S(380, 54, 8, hx + 520, 18, gz + 6, 0, M.banner)
  pool(hx, gz + 30, 300, 150, 0.22)
  // ginkgos in their gold, and pines, along the forecourt
  const tree = (x, z, k, leaf, tall) => { S(12 * k, 46 * k, 12 * k, x, 0, z, 0, M.trunk); S(74 * k, (tall ? 110 : 74) * k, 74 * k, x, 40 * k, z, rr(0, 40), leaf); if (!tall) S(48 * k, 34 * k, 48 * k, x + 6, 106 * k, z - 4, rr(0, 40), leaf) }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { tree(hx + s * (300 + i * 150), hz + 560, rr(0.9, 1.2), i % 2 ? M.gold : M.gold2); if (i < 3) tree(hx + s * (700 - i * 20), hz + 120 + i * 150, rr(0.9, 1.1), i === 1 ? M.green2 : M.gold, i === 1) }

  // ── the port: the quay, the stacks of containers, the gantry crane out over the river ──
  const [px, pz] = PORT
  for (let i = 0; i < 9; i++) { const x = px - 640 + (i % 5) * 150 + (i > 4 ? 60 : 0), z = pz - 120 + (i > 4 ? 150 : 0), n = 1 + Math.floor(rnd() * 3)
    for (let j = 0; j < n; j++) S(128, 54, 56, x, j * 54, z, 0, container[(i + j * 2) % 6]) }
  for (const x of [-70, 70]) for (const z of [pz - 40, pz + 150]) S(26, 400, 26, px + 380 + x, 0, z, 0, M.steel)
  S(170, 26, 26, px + 380, 400, pz - 40, 0, M.steelDark); S(170, 26, 26, px + 380, 400, pz + 150, 0, M.steelDark); S(36, 34, 960, px + 380, 426, pz + 300, 0, M.steel)
  S(70, 60, 70, px + 380, 460, pz - 60, 0, M.white)
  pool(px - 200, pz - 40, 620, 230, 0.26); pool(px + 380, pz + 40, 260, 200, 0.2)

  // ── EA's warehouse, with cartons on the apron ──
  S(560, 190, 360, 760, 0, -760, 0, M.depot); S(580, 10, 380, 760, 190, -760, 0, paint(0x4a5064))
  for (let i = 0; i < 12; i++) { const x = 520 + (i % 4) * 62, z = -470 + Math.floor(i / 4) * 60; for (let j = 0; j < 1 + (i % 3); j++) S(50, 40, 44, x, j * 40, z, 0, M.carton) }
  S(128, 54, 56, 1020, 0, -440, 20, container[0]); pool(760, -470, 520, 240, 0.28)

  // ── the trade-fair hall: glass front, white roof in three steps, flags ──
  S(1000, 170, 460, 2500, 0, -640, 0, M.expo); S(1060, 14, 520, 2500, 170, -640, 0, M.expoRoof); S(820, 26, 360, 2500, 184, -640, 0, M.expoRoof); S(560, 22, 200, 2500, 210, -640, 0, M.expoRoof)
  for (let i = 0; i < 6; i++) { const x = 2090 + i * 165; S(6, 150, 6, x, 0, -330, 0, M.white); S(46, 28, 4, x + 26, 118, -330, 0, M.cloth[[1, 7, 0, 1, 7, 3][i]]) }
  pool(2500, -330, 760, 230, 0.3, 0xd6e6ff)

  // ── the Canton Tower on the river bank: a twisted lattice, narrow at the waist, light running up it ──
  const tx = 3350, tz = 250, towerRows = []
  const RINGS = 42, RH = 36
  for (let i = 0; i < RINGS; i++) { const u = i / (RINGS - 1), f = u * 5.999, k = Math.floor(f), m = paint(blend(ramp[k], ramp[k + 1], f - k), i % 2 ? 1.2 : 1)
    const w = u < 0.62 ? 62 + 92 * Math.pow((0.62 - u) / 0.62, 1.5) : 62 + 44 * Math.pow((u - 0.62) / 0.38, 1.4) // wide foot, narrow waist, a wider crown
    towerRows.push([w, RH, w, tx, i * RH, tz, i * 5, m, 0], [w, RH, w, tx, i * RH, tz, i * 5 + 45, m, 0]) }
  const th = RINGS * RH
  S(124, 12, 124, tx, th, tz, 20, M.white); S(70, 26, 70, tx, th + 12, tz, 20, M.glass); S(22, 170, 22, tx, th + 38, tz, 0, M.white); S(12, 190, 12, tx, th + 208, tz, 0, M.white); S(16, 16, 16, tx, th + 398, tz, 0, M.red)
  S(420, 12, 420, tx, 0, tz, 0, M.quay); pool(tx, tz, 620, 500, 0.36, 0xc9a6ff); pool(tx, tz, 260, 220, 0.3, 0xffc98a)

  // ── Malaysia: the twin towers of Kuala Lumpur beyond the fair, eight-pointed like the real ones, joined by their bridge ──
  const kx = 4350, kz = -2150, tall = []
  for (const s of [-1, 1]) { const x = kx + s * 96, z = kz + s * 136; let y = 0
    for (const [w, h, m] of [[196, 780, M.twin], [172, 200, M.twinTop], [146, 170, M.twinTop], [116, 130, M.twinTop], [82, 100, M.twinTop], [46, 70, M.white]]) { S(w, h, w, x, y, z, 0, m); S(w, h, w, x, y, z, 45, m); y += h }
    S(14, 200, 14, x, y, z, 0, M.white); S(18, 18, 18, x, y + 200, z, 0, M.lamp); tall.push([x, y + 200, z]); pool(x, z, 380, 380, 0.3, 0xcfe0ff) }
  S(44, 50, 190, kx, 610, kz, 35, M.twinTop); S(30, 14, 190, kx, 596, kz, 35, M.white)
  S(700, 10, 620, kx, 0, kz, 35, M.quay)

  // ── the city behind, small houses and trees on the plain ──
  for (let i = 0; i < 50; i++) { const x = rr(-1200, 10500), z = rr(-10500, -4200); if (Math.abs(x - (1880 + (-z - 2300) * 0.13)) < 420) continue
    const w = rr(200, 400), d = w * rr(0.8, 1.1), h = rr(380, 1100) * (z < -7000 ? 1.3 : 1); S(w, h, d, x, 0, z, 0, pick(M.city), 9); if (rnd() < 0.34) S(w * 0.86, 16, d * 0.86, x, h, z, 0, pick(M.neon), 9) } // 9: the far city
  for (let i = 0; i < 26; i++) { const x = rr(600, 7600), z = rr(-3900, -2500); if (Math.abs(x - (1880 + (-z - 2300) * 0.13)) < 380 || Math.hypot(x - kx, z - kz) < 620) continue
    const w = rr(170, 300), h = rr(240, 560); S(w, h, w * rr(0.8, 1.1), x, 0, z, 0, pick(M.city), 9); if (rnd() < 0.3) S(w * 0.84, 12, w * 0.7, x, h, z, 0, pick(M.neon), 9) }
  // the football pitch beside the campus, under its floodlights
  const fx = hx - 1180, fz = hz + 330
  F(560, 350, fx, fz, 0, M.pitch); pool(fx, fz, 420, 280, 0.3, 0xe8ffe8)
  for (const sx2 of [-1, 1]) for (const sz2 of [-1, 1]) { S(10, 170, 10, fx + sx2 * 300, 0, fz + sz2 * 195, 0, M.pier); S(40, 12, 16, fx + sx2 * 290, 170, fz + sz2 * 190, 0, M.lamp) }
  for (let i = 0; i < 34; i++) { const x = rr(-5600, -1500), z = rr(-1700, 560); if (Math.abs(x - fx) < 380 && Math.abs(z - fz) < 280) continue
    const w = rr(90, 150), h = rr(50, 80); S(w, h, rr(80, 120), x, 0, z, rr(-12, 12), M.house); if (rnd() < 0.4) pool(x, z + 70, 110, 80, 0.14) }
  const road = [[-5600, 930], [-3600, 930], [-2200, 920], [-1100, 900], [-200, 900], [520, 860], [1060, 600], [1420, 60], [1640, -900], [1880, -2300], [2080, -3600], [2280, -5200], [2480, -7400]]
  // street lamps along the road, a pool of light under each
  for (let i = 0; i < 8; i++) { const a = road[i], b = road[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 560))
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, side = (i + k) % 2 ? 1 : -1, x = a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / len) * 205 * side, z = a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / len) * 205 * side
      S(8, 130, 8, x, 0, z, 0, M.pier); S(22, 8, 22, x, 130, z, 0, M.lamp); pool(x, z, 170, 170, 0.17) } }
  // small boats on the river, each with its lamp on the water
  for (let i = 0; i < 7; i++) { const x = rr(-3200, 5600), z = pick([SHORE + 330, SHORE + 1250, SHORE + 2150, SHORE + 3100]) + rr(-90, 90), yaw = rr(-14, 14)
    S(110, 16, 34, x, 0, z, yaw, M.hull); S(44, 18, 24, x - 14, 16, z, yaw, M.white); S(8, 8, 8, x + 20, 34, z, 0, M.lamp); pool(x, z, 170, 90, 0.2, 0xffe2b0) }
  for (let i = 0; i < 170; i++) { const x = rr(-7000, 6500), z = rr(-7000, 900)
    if ((Math.abs(x - hx) < 950 && Math.abs(z - hz - 150) < 900) || (x > 300 && x < 3800 && z > -1150 && z < SHORE) || (z > 700 && x < 1500) || (Math.abs(x - fx) < 380 && Math.abs(z - fz) < 280) || Math.hypot(x - kx, z - kz) < 560) continue
    const k = rr(0.8, 1.5); S(10 * k, 40 * k, 10 * k, x, 0, z, 0, M.trunk); S(70 * k, 56 * k, 70 * k, x, 36 * k, z, rr(0, 45), z < -2500 ? M.far : pick([M.green, M.green2])) }
  for (let i = 0; i < 44; i++) water.push([rr(-4200, 7000), rr(SHORE + 180, SHORE + 3600), rr(260, 900), rr(14, 30)])

  // ── the road: from the left along the campus gate, then inland past the warehouse and the fair to the city ──

  // ── things that move (their nose points along +x) ──
  const wheels = (list, xs, r, half) => xs.forEach((x) => [-half, half].forEach((z) => list.push([r * 2, r * 2, 12, x, 0, z, 0, M.wheel, 0])))
  mesh.lorry = [[430, 16, 110, 0, 28, 0, 0, M.chassis], [280, 150, 122, -62, 44, 0, 0, M.lorryBox], [104, 112, 118, 150, 44, 0, 0, M.cab], [6, 44, 104, 203, 100, 0, 0, M.glass]]
  wheels(mesh.lorry, [150, -90, -160], 26, 58)
  mesh.shuttle = [[330, 118, 116, 0, 22, 0, 0, M.shuttle], [6, 46, 100, 166, 76, 0, 0, M.glass]]; wheels(mesh.shuttle, [105, -105], 22, 56)
  mesh.car = M.cars.map((c) => { const m = [[176, 38, 82, 0, 16, 0, 0, c], [92, 32, 74, -8, 54, 0, 0, M.glass]]; wheels(m, [56, -56], 16, 40); return m })
  mesh.person = []
  for (let i = 0; i < 12; i++) { const cloth = M.cloth[i % M.cloth.length], m = [[11, 28, 11, 0, 0, -7, 0, M.legs, 1], [11, 28, 11, 0, 0, 7, 0, M.legs, 2], [17, 30, 28, 0, 28, 0, 0, cloth], [15, 15, 15, 0, 59, 0, 0, M.skin[i % 4]]]
    if (i % 3 !== 2) m.push([9, 24, 20, -12, 31, 0, 0, M.pack]) // most carry a backpack: students
    mesh.person.push(m) }
  mesh.plane = [[560, 62, 62, 0, 0, 0, 0, M.plane], [70, 46, 54, 300, 6, 0, 0, M.plane], [120, 8, 600, 20, 16, 0, 0, M.white], [80, 86, 8, -240, 56, 0, 0, M.navy], [56, 6, 200, -250, 44, 0, 0, M.white], [60, 26, 26, 40, -22, 150, 0, M.dark], [60, 26, 26, 40, -22, -150, 0, M.dark]]
  mesh.ship = [0, 1].map((k) => { const m = [[980, 66, 210, 0, 0, 0, 0, M.hull], [120, 120, 170, -380, 66, 0, 0, M.white], [90, 30, 150, -380, 186, 0, 0, M.glass]]
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) for (let l = 0; l < 2 + ((i + k) % 2); l++) m.push([128, 46, 56, -240 + i * 136, 66 + l * 46, -62 + j * 62, 0, container[(i + j + l + k) % 6]])
    return m })
  mesh.load = [[128, 54, 56, 0, 0, 0, 0, container[0]]]; mesh.trolley = [[60, 22, 60, 0, 0, 0, 0, M.dark]]; mesh.cable = [[5, 1, 5, 0, 0, 0, 0, M.dark]]
  mesh.forklift = [[92, 52, 60, 0, 16, 0, 0, paint(GOLD)], [10, 130, 52, 52, 8, 0, 0, M.dark], [50, 40, 44, 84, 14, 0, 0, M.carton, 3], [70, 5, 46, 84, 9, 0, 0, M.dark, 3]]; wheels(mesh.forklift, [26, -26], 15, 30)

  /** Paints every print onto one sheet, in the browser. */
  function sheet() {
    const c = document.createElement("canvas"); c.width = 1024; c.height = 1024
    const g = c.getContext("2d")
    tex.forEach((t, i) => { g.save(); g.beginPath(); g.rect(t[0], t[1], t[2], t[3]); g.clip(); g.translate(t[0], t[1]); paints[i](g, t[2], t[3]); g.restore() })
    return c
  }
  return { flats, solid, towerRows, tall, mesh, lights, water, road, mats, tex, disc, sheet, tower0: [tx, tz] }
}
