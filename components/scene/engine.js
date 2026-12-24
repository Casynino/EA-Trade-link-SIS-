// @ts-nocheck
/*
  THE SCENE, DRAWN BY THE PAGE.

  The same way ZELab's sign-in scene is drawn (Nino, 14 Dec 2026: "no need to download, no need to load, it
  should be part of the thing, moving all the time"): the world in world.js is a list of boxes, and this file
  hands them to WebGL every frame. No film file, no three.js: about a thousand flat faces, one sheet of
  prints painted on the spot, one draw call each for the ground, the buildings, the moving things and the
  pools of light. A phone that cannot keep up gets fewer dots, not a slower scene.

  scene(canvas, { clear, span, side }) returns { start, stop, failed }. The page's words must never lie on the
  lit buildings (Nino, 24 Dec 2026: "the words are not well visible"), so the page says where its words are:
  `clear()` gives how far down they reach (CSS pixels) and the picture is lowered until the hall's roof, and
  any tall tower standing inside `span` (the words' share of the width, [from, to]), is under them; `side` puts the words on the left of a wide screen and the scene, seen from further round, on
  the right.
*/
import { buildWorld, SHORE, LANE, PORT, HALL } from "./world"

let WORLD = null // built once, shared by every canvas

export default function scene(canvas, opts = {}) {
  WORLD = WORLD || buildWorld()
  const LOOP = 26000, RAD = Math.PI / 180, TAU = Math.PI * 2
  // Two ways of holding a screen, each with its own camera. `top`: how far down the picture starts;
  // `pinTop`: a tall screen keeps the sky at the top, a wide one keeps the middle.
  const CAMS = {
    portrait: { w: 840, h: 1680, at: [820, 0, 60], dist: 6300, az: -60, el: 14, fov: 50, top: 0.13, pinTop: true },
    landscape: { w: 1600, h: 900, at: [1100, 0, -380], dist: 5300, az: -38, el: 13.5, fov: 38, top: 0.05, pinTop: false },
    side: { w: 1600, h: 900, at: [900, 0, -200], dist: 5700, az: -62, el: 13.5, fov: 38, top: 0.07, pinTop: false, bias: 0.23 },
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const norm = (a) => { const l = Math.sqrt(dot(a, a)) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
  const SUN = norm([-0.5, 0.8, 0.3])

  function camera(c) {
    const a = c.az * RAD, e = c.el * RAD
    const eye = [c.at[0] + c.dist * Math.sin(a) * Math.cos(e), c.dist * Math.sin(e), c.at[2] + c.dist * Math.cos(a) * Math.cos(e)]
    const fwd = norm([c.at[0] - eye[0], c.at[1] - eye[1], c.at[2] - eye[2]]), right = norm(cross(fwd, [0, 1, 0]))
    return { eye, fwd, right, up: cross(right, fwd), f: c.h / 2 / Math.tan((c.fov * RAD) / 2), horizon: 0.5 - Math.tan(c.el * RAD) / (2 * Math.tan((c.fov * RAD) / 2)) }
  }

  // ── the road: a smooth curve through its points, with its own length table ──
  const road = (() => {
    const P = [WORLD.road[0]].concat(WORLD.road, [WORLD.road[WORLD.road.length - 1]]), pts = [], n = Math.floor(400 / (P.length - 3))
    const c = (a, b, d, e, t) => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t)
    for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < n; k++) pts.push([c(P[i - 1][0], P[i][0], P[i + 1][0], P[i + 2][0], k / n), c(P[i - 1][1], P[i][1], P[i + 1][1], P[i + 2][1], k / n)])
    pts.push(P[P.length - 1])
    const cum = [0]
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    const length = cum[cum.length - 1]
    const heading = (j) => { const a = pts[Math.max(0, j - 1)], b = pts[Math.min(pts.length - 1, j + 1)]; return Math.atan2(-(b[1] - a[1]), b[0] - a[0]) }
    return { pts, length, at(s) {
      const d = Math.max(0, Math.min(0.9999, s)) * length; let lo = 0, hi = cum.length - 2
      while (lo < hi) { const m = (lo + hi + 1) >> 1; if (cum[m] <= d) lo = m; else hi = m - 1 }
      const u = (d - cum[lo]) / (cum[lo + 1] - cum[lo] || 1), a = pts[lo], b = pts[lo + 1], h = heading(lo)
      return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, yaw: h + (heading(lo + 1) - h) * u } // eased, so a lorry turns instead of clicking round
    } }
  })()

  // ── shapes: a box row into its faces (4 corners, top-left first as seen from outside) ──
  const SHEET_W = 1024, SHEET_H = 1024, UVS = [0, 0, 1, 0, 1, 1, 0, 1], SHEEN = [0, 0.02, 0.07, 0.03]
  WORLD.tex.forEach((t) => { const a = t[0] / SHEET_W, b = t[1] / SHEET_H, w = t[2] / SHEET_W, h = t[3] / SHEET_H; t.uv = UVS.map((v, i) => (i % 2 ? b + v * h : a + v * w)) })
  function faces(row) {
    const w = row[0] / 2, H = row[1], d = row[2] / 2, yaw = row[6] * RAD, cs = Math.cos(yaw), sn = Math.sin(yaw), mat = WORLD.mats[row[7]], out = []
    const F = [
      [[-w, H, -d], [w, H, -d], [w, H, d], [-w, H, d]], [[w, H, d], [w, H, -d], [w, 0, -d], [w, 0, d]], [[-w, H, -d], [-w, H, d], [-w, 0, d], [-w, 0, -d]],
      [[-w, H, d], [w, H, d], [w, 0, d], [-w, 0, d]], [[w, H, -d], [-w, H, -d], [-w, 0, -d], [w, 0, -d]], [[-w, 0, d], [w, 0, d], [w, 0, -d], [-w, 0, -d]],
    ]
    for (let i = 0; i < 6; i++) {
      const m = mat[i]
      if (m === null) continue
      const c = F[i].map((p) => [p[0] * cs + p[2] * sn + row[3], p[1] + row[4], -p[0] * sn + p[2] * cs + row[5]])
      const e1 = [c[3][0] - c[0][0], c[3][1] - c[0][1], c[3][2] - c[0][2]], e2 = [c[1][0] - c[0][0], c[1][1] - c[0][1], c[1][2] - c[0][2]]
      const t = m < 0 ? WORLD.tex[-1 - m] : null, rgb = t ? t[4] : m
      out.push({ c, n: norm(cross(e1, e2)), rgb: [rgb >> 16, (rgb >> 8) & 255, rgb & 255], tex: t, shade: mat[6], sheen: mat[7], tag: row[8] || 0, hub: [row[3], row[4] + H / 2], turns: t === WORLD.tex[WORLD.disc] })
    }
    return out
  }
  const shape = (rows) => rows.reduce((all, r) => all.concat(faces(r)), [])

  // ── a list of corners for the graphics card: place, print, colour, kind (0 plain, 1 print, 2 a pool of light) ──
  function Batch(size) { this.buf = new ArrayBuffer(size * 112); this.f = new Float32Array(this.buf); this.b = new Uint8Array(this.buf); this.n = 0; this.max = size }
  Batch.prototype.face = function (c, uv, r, g, b, a, kind, shade, sheen) {
    if (this.n >= this.max) return
    for (let i = 0; i < 4; i++) {
      const o = (this.n * 4 + i) * 7, y = o * 4 + 20
      this.f[o] = c[i][0]; this.f[o + 1] = c[i][1]; this.f[o + 2] = c[i][2]; this.f[o + 3] = uv[i * 2]; this.f[o + 4] = uv[i * 2 + 1]
      this.b[y] = r; this.b[y + 1] = g; this.b[y + 2] = b; this.b[y + 3] = a
      this.b[y + 4] = kind; this.b[y + 5] = Math.min(255, shade * 200); this.b[y + 6] = sheen ? SHEEN[i] * 255 : 0
    }
    this.n++
  }
  const lit = (n, set) => set || 0.62 + 0.4 * Math.max(0, dot(n, SUN))
  const away = (c, n, eye) => dot(n, [eye[0] - c[0][0], eye[1] - c[0][1], eye[2] - c[0][2]]) <= 0
  function put(batch, q, c, n, eye, glow) {
    if (away(c, n, eye)) return
    batch.face(c, q.tex ? q.tex.uv : UVS, q.rgb[0], q.rgb[1], q.rgb[2], 255, q.tex ? 1 : 0, glow || lit(n, q.shade), q.sheen)
  }
  /** A moving thing, set down at (x, y, z) with its nose toward `yaw`. `m`: wheels, legs, forks. */
  function place(batch, mesh, x, y, z, yaw, eye, m) {
    const cs = Math.cos(yaw), sn = Math.sin(yaw), spin = (m && m.spin) || 0, wc = Math.cos(spin), ws = Math.sin(spin)
    for (let i = 0; i < mesh.length; i++) {
      const q = mesh[i], n = [q.n[0] * cs + q.n[2] * sn, q.n[1], -q.n[0] * sn + q.n[2] * cs]
      const dx = q.tag === 1 ? m.leg : q.tag === 2 ? -m.leg : 0, dy = q.tag === 3 ? m.lift : 0, c = []
      for (let k = 0; k < 4; k++) {
        const p = q.c[k]; let px = p[0] + dx, py = p[1] + dy
        if (q.turns) { const hx = p[0] - q.hub[0], hy = p[1] - q.hub[1]; px = q.hub[0] + hx * wc + hy * ws; py = q.hub[1] - hx * ws + hy * wc } // a wheel rolls about its hub
        c.push([px * cs + p[2] * sn + x, py + y, -px * sn + p[2] * cs + z])
      }
      put(batch, q, c, n, eye)
    }
  }
  const ahead = (x, z, yaw, dx, dz) => [x + dx * Math.cos(yaw) + dz * Math.sin(yaw), z - dx * Math.sin(yaw) + dz * Math.cos(yaw)]
  function light(batch, cam, x, z, rx, rz, rgb, alpha) {
    const k = 1.45, c = [[x - rx * k, 0, z - rz * k], [x + rx * k, 0, z - rz * k], [x + rx * k, 0, z + rz * k], [x - rx * k, 0, z + rz * k]]
    for (let i = 0; i < 4; i++) if (dot([c[i][0] - cam.eye[0], -cam.eye[1], c[i][2] - cam.eye[2]], cam.fwd) < 60) return // a corner behind the camera would stretch over the screen
    batch.face(c, [-k, -k, k, -k, k, k, -k, k], rgb >> 16, (rgb >> 8) & 255, rgb & 255, alpha * 255, 2, 1, 0)
  }

  const MESH = {}
  Object.keys(WORLD.mesh).forEach((k) => { const m = WORLD.mesh[k]; MESH[k] = Array.isArray(m[0][0]) ? m.map(shape) : shape(m) })
  const SOLID = shape(WORLD.solid), FLAT = shape(WORLD.flats), TOWER = WORLD.towerRows.map((r) => faces(r))
  const [hx, hz] = HALL, [px, pz] = PORT

  // ── everything that moves, at time t (0..1, round and round) ──
  function movers(b, t, cam) {
    const eye = cam.eye; let s, r, p, i, v
    function walk(mesh, x0, dx, z0, dz, ph, half) { // there and back, turning at each end
      const a = (t + ph) * half * Math.PI, u = (Math.cos(a) + 1) / 2, go = Math.sin(a) < 0 ? 1 : -1
      let yaw = Math.atan2(-dz * go, dx * go); const turn = Math.abs(Math.sin(a))
      if (turn < 0.1) yaw += (1 - turn / 0.1) * (Math.PI / 2)
      place(b, mesh, x0 + u * dx, 0, z0 + u * dz, yaw, eye, { leg: Math.sin((t + ph) * 46 * TAU) * 6 })
    }
    // the road: EA's container lorries, the student shuttles, cars
    for (i = 0; i < 3; i++) { s = (t + i * 0.33) % 1; r = road.at(s); p = ahead(r.x, r.z, r.yaw, 0, 70); place(b, MESH.lorry, p[0], 0, p[1], r.yaw, eye, { spin: (s * road.length) / 26 }) }
    for (i = 0; i < 2; i++) { s = 1 - ((t + (i ? 0.62 : 0.12)) % 1); r = road.at(s); p = ahead(r.x, r.z, r.yaw, 0, -70); place(b, MESH.shuttle, p[0], 0, p[1], r.yaw + Math.PI, eye, { spin: (-s * road.length) / 22 }) }
    for (i = 0; i < 4; i++) { s = (t + [0.17, 0.48, 0.7, 0.9][i]) % 1; if (i % 2) s = 1 - s; r = road.at(s); p = ahead(r.x, r.z, r.yaw, 0, i % 2 ? -70 : 70); place(b, MESH.car[i], p[0], 0, p[1], r.yaw + (i % 2 ? Math.PI : 0), eye, { spin: ((i % 2 ? -s : s) * road.length) / 16 }) }
    // students: in through the gate to the steps, across the forecourt, along the pavement
    walk(MESH.person[0], hx - 40, 0, hz + 720, -420, 0, 2); walk(MESH.person[1], hx + 10, 0, hz + 700, -400, 0.04, 2); walk(MESH.person[4], hx + 60, 0, hz + 300, 420, 0.3, 2)
    walk(MESH.person[3], hx - 620, 560, hz + 420, 0, 0.15, 2); walk(MESH.person[6], hx + 640, -520, hz + 470, 0, 0.55, 2); walk(MESH.person[7], hx - 300, 380, hz + 540, -90, 0.8, 2)
    walk(MESH.person[9], hx - 900, 800, hz + 800, 0, 0.25, 2); walk(MESH.person[10], hx + 700, -900, hz + 815, 0, 0.7, 2)
    // traders at the fair, dockers on the quay
    walk(MESH.person[2], 2100, 700, -340, 0, 0.1, 2); walk(MESH.person[5], 2900, -640, -300, 0, 0.6, 2); walk(MESH.person[8], 2400, 260, -280, 60, 0.35, 2)
    walk(MESH.person[11], px - 700, 760, SHORE - 60, 0, 0.3, 2); walk(MESH.person[2], px + 200, -620, SHORE - 330, 0, 0.8, 2)
    // the forklift between the warehouse door and the cartons
    v = (Math.cos(t * 2 * TAU) + 1) / 2
    place(b, MESH.forklift, 560 + v * 360, 0, -360, Math.sin(t * 2 * TAU) > 0 ? Math.PI : 0, eye, { lift: (1 - v) * 44 })
    // the crane: the trolley runs out over the water and the container hangs under it
    v = (Math.cos(t * TAU) + 1) / 2
    const cz = pz - 20 + v * 700, hang = 150 + 130 * Math.sin(v * Math.PI)
    place(b, MESH.trolley, px + 380, 404, cz, 0, eye); place(b, MESH.load, px + 380, hang, cz, 0, eye)
    shape([[5, 404 - hang - 54, 5, px + 380, hang + 54, cz, 0, WORLD.mesh.cable[0][7]]]).forEach((q) => put(b, q, q.c, q.n, eye))
    // the ships, one arriving and one leaving farther out
    place(b, MESH.ship[0], 7600 - t * 11600, Math.sin(t * 2 * TAU) * 6, LANE, Math.PI, eye)
    v = (t + 0.5) % 1; place(b, MESH.ship[1], -4200 + v * 11600, Math.sin(v * 2 * TAU + 1) * 6, LANE + 760, 0, eye)
    // the Canton Tower: light runs up it, ring by ring
    for (i = 0; i < TOWER.length; i++) { const g = 0.8 + 0.47 * Math.max(0, Math.sin((t * 3 - i / TOWER.length) * TAU)); TOWER[i].forEach((q) => put(b, q, q.c, q.n, eye, g * (q.shade / 1.2) * (0.7 + 0.3 * lit(q.n, 0)))) }
  }
  function lights(b, t, cam) {
    let i, r, p, l
    for (i = 0; i < WORLD.lights.length; i++) { l = WORLD.lights[i]; light(b, cam, l[0], l[1], l[2], l[3], l[4], l[5]) }
    const s1 = 7600 - t * 11600, s2 = -4200 + ((t + 0.5) % 1) * 11600
    light(b, cam, s1 - 700, LANE, 700, 60, 0xffffff, 0.1); light(b, cam, s2 + 700, LANE + 760, 650, 50, 0xffffff, 0.08)
    for (i = 0; i < WORLD.water.length; i++) { l = WORLD.water[i]; light(b, cam, l[0], l[1] + Math.sin(t * TAU + l[0] / 400) * 40, l[2], l[3], 0x9fb4f0, 0.1) }
    light(b, cam, WORLD.tower0[0] - 300, SHORE + 500, 110, 520, 0xb48cff, 0.1) // the tower on the water
    for (i = 0; i < 3; i++) { r = road.at((t + i * 0.33) % 1); p = ahead(r.x, r.z, r.yaw, 430, 70); light(b, cam, p[0], p[1], 260, 120, 0xffecc8, 0.24) }
  }
  /** The ground, the fields, the river and the road: laid in order, flat, no depth between them. */
  function ground(b, eye) {
    const slab = (x0, x1, z0, z1, rgb) => b.face([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]], UVS, rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255, 0, lit([0, 1, 0]), 0)
    slab(-30000, 40000, -40000, SHORE, 0x181f38); slab(-30000, 40000, SHORE, 9000, 0x0e1742)
    FLAT.forEach((q) => put(b, q, q.c, q.n, eye))
    function strip(half, rgb, dashes) {
      const P = road.pts, up = lit([0, 1, 0])
      const edge = (i, side) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [P[i][0] - ((c[1] - a[1]) / l) * half * side, 0, P[i][1] + ((c[0] - a[0]) / l) * half * side] }
      for (let i = 0; i < P.length - 1; i++) { if (dashes && i % 8 > 1) continue; b.face([edge(i, -1), edge(i + 1, -1), edge(i + 1, 1), edge(i, 1)], UVS, rgb >> 16, (rgb >> 8) & 255, rgb & 255, 255, 0, up, 0) }
    }
    strip(150, 0x0c101e); strip(132, 0x2c3144); strip(5, 0xcfd2dc, true)
  }

  // ── the graphics card ──
  const VS = "precision highp float;attribute vec3 p;attribute vec2 u;attribute vec4 c;attribute vec4 k;uniform vec3 eye,R,U,F;uniform vec4 m;varying vec2 vu;varying vec4 vc;varying vec3 vk;" +
    "void main(){vec3 d=p-eye;float X=dot(d,R),Y=dot(d,U),Z=dot(d,F);gl_Position=vec4(m.x*X+m.z*Z,m.y*Y+m.w*Z,(Z*40150.-12000000.)/39850.,Z);vu=u;vc=c;vk=k.xyz*vec3(255.,1.275,1.);}"
  const FINE = "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n"
  const FS = FINE + "varying vec2 vu;varying vec4 vc;varying vec3 vk;uniform sampler2D s;" +
    "void main(){if(vk.x>1.5){float a=vc.a*(1.-smoothstep(.4,1.45,length(vu)));gl_FragColor=vec4(vc.rgb*a,a);return;}" +
    "vec4 t=vec4(vc.rgb,1.);if(vk.x>.5){t=texture2D(s,vu,-.6);if(t.a<.5)discard;t.rgb/=t.a;}gl_FragColor=vec4(mix(t.rgb*vk.y,vec3(1.,.98,.94),vk.z),1.);}"
  // The sky behind (way 0) and the evening haze over the far plain (way 1): night navy, with dusk at the horizon.
  const SKY_VS = "attribute vec3 p;void main(){gl_Position=vec4(p.xy,0.,1.);}"
  const SKY_FS = FINE + "uniform vec4 h;void main(){float y=(h.x-gl_FragCoord.y-h.y)/h.z;" +
    "if(h.w<.5){float k=pow(max(0.,1.-abs(y)/.17),2.);gl_FragColor=vec4((vec3(8.,12.,32.)+vec3(150.,78.,50.)*k+vec3(28.,22.,66.)*pow(max(0.,1.-abs(y)/.46),1.4))/255.,1.);}" +
    "else{float a=y<0.?0.:.9*pow(max(0.,1.-y/.3),1.4);gl_FragColor=vec4(vec3(46.,36.,72.)/255.*a,a);}}"

  let gl, prog, sky, cams = {}, running = false, raf = 0, began = 0
  const buf = {}, moving = new Batch(3800), glow = new Batch(280), fly = new Batch(60)
  let scale = 0, scaleWas = 0, before = 0, settled = false, slow = 0, frames = 0, last = 0
  const api = { start, stop, failed: false, frames: 0 }

  function program(v, f, names) {
    const p = gl.createProgram(), out = { p }
    ;[[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach((x) => { const s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s) })
    ;["p", "u", "c", "k"].forEach((a, i) => gl.bindAttribLocation(p, i, a))
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "scene")
    names.forEach((n) => { out[n] = gl.getUniformLocation(p, n) })
    return out
  }
  function upload(batch, way) { if (!batch.vbo) batch.vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, batch.vbo); gl.bufferData(gl.ARRAY_BUFFER, batch.f.subarray(0, batch.n * 28), way) }
  function draw(batch) {
    if (!batch.n) return
    gl.bindBuffer(gl.ARRAY_BUFFER, batch.vbo)
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 28, 12)
    gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 28, 20); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 28, 24)
    gl.drawElements(gl.TRIANGLES, batch.n * 6, gl.UNSIGNED_SHORT, 0)
  }
  function wash(way, v) { // sky or haze, over the whole screen
    gl.useProgram(sky.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf.screen); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0)
    for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i)
    gl.uniform4f(sky.h, canvas.height, v.oy + v.s * v.c.h * v.cam.horizon, v.s * v.c.h, way)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    for (let i = 1; i < 4; i++) gl.enableVertexAttribArray(i)
    gl.useProgram(prog.p)
  }
  const QUADS = 12000
  function setUp() {
    gl = canvas.getContext("webgl", { alpha: false, antialias: true, powerPreference: "low-power" })
    if (!gl) throw new Error("no webgl")
    prog = program(VS, FS, ["eye", "R", "U", "F", "m", "s"]); sky = program(SKY_VS, SKY_FS, ["h"])
    const idx = new Uint16Array(QUADS * 6)
    for (let i = 0; i < QUADS; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW)
    buf.screen = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf.screen); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), gl.STATIC_DRAW)
    for (let i = 0; i < 4; i++) gl.enableVertexAttribArray(i)
    moving.vbo = glow.vbo = fly.vbo = null; cams = {}
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthFunc(gl.LEQUAL); gl.clearColor(0.027, 0.043, 0.11, 1)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, WORLD.sheet()); gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  }
  /** The size of the canvas, and which camera: filled edge to edge, never stretched. */
  function fit() {
    const box = canvas.parentNode, w = box.clientWidth || innerWidth, h = box.clientHeight || innerHeight
    if (!scale) scale = Math.min(2, window.devicePixelRatio || 1)
    const k = Math.min(scale, Math.sqrt(5e6 / (w * h))), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k))
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch }
    const name = h > w * 1.15 ? "portrait" : opts.side && w >= h * 1.25 ? "side" : "landscape", c = CAMS[name]
    if (!cams[name]) {
      const cam = camera(c), g = new Batch(1800), o = new Batch(QUADS - 200)
      ground(g, cam.eye)
      // With the words on the left, the far city's lit windows are kept out from behind them.
      const behindWords = (q) => name === "side" && q.tag === 9 && Math.atan2(q.c[0][2] - cam.eye[2], q.c[0][0] - cam.eye[0]) < -37 * RAD
      SOLID.forEach((q) => { if (!behindWords(q)) put(o, q, q.c, q.n, cam.eye) })
      upload(g, gl.STATIC_DRAW); upload(o, gl.STATIC_DRAW)
      cams[name] = { c, cam, ground: g, solid: o }
    }
    return { name, cw, ch, k: ch / h }
  }
  const rm = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null
  function look(now) {
    const size = fit(), v = cams[size.name], c = v.c
    // A slow drift in and back (38 s each way); someone who asked for less motion keeps the lorries and the people but not the moving camera.
    const q = rm && rm.matches ? 0 : (1 - Math.cos(((now - began) / 38000) * Math.PI)) / 2, zoom = 1 + 0.06 * q
    // Where the page's words end: when they take much of the height the scene is drawn smaller as well as lower.
    const need = size.name === "side" || !opts.clear ? 0 : opts.clear() * size.k + 0.035 * size.ch, tight = need > 0.42 * size.ch ? 0.8 : 1
    const bw = size.cw * 1.06, bh = size.ch * (1.03 - c.top), s = Math.max(bw / c.w, bh / c.h) * zoom * tight
    v.s = s
    v.ox = size.cw / 2 - (s * c.w) / 2 - 0.012 * q * size.cw + (c.bias || 0) * size.cw
    v.oy = (c.pinTop ? c.top * size.ch : c.top * size.ch + (bh - s * c.h) / 2) + (c.pinTop ? -0.03 * q : 0.01 * q) * size.ch
    if (need) { // where the hall's roof and the tall towers come on the screen
      const at = (p) => { const d = [p[0] - v.cam.eye[0], p[1] - v.cam.eye[1], p[2] - v.cam.eye[2]], Z = dot(d, v.cam.fwd); return [v.ox + (s * c.w) / 2 + (s * v.cam.f * dot(d, v.cam.right)) / Z, v.oy + (s * c.h) / 2 - (s * v.cam.f * dot(d, v.cam.up)) / Z] }
      const span = opts.span || [0, 1]; let top = at([hx, 540, hz])[1]
      WORLD.tall.forEach((p) => { const q = at(p); if (q[0] > span[0] * size.cw - 40 && q[0] < span[1] * size.cw + 40) top = Math.min(top, q[1]) })
      if (top < need) v.oy += need - top
    }
    v.m = [(2 * s * v.cam.f) / size.cw, (2 * s * v.cam.f) / size.ch, (2 * (v.ox + (s * c.w) / 2)) / size.cw - 1, 1 - (2 * (v.oy + (s * c.h) / 2)) / size.ch]
    return v
  }
  function frame(now) {
    const v = look(now), cam = v.cam, t = ((now - began) / LOOP) % 1
    moving.n = glow.n = fly.n = 0
    movers(moving, t, cam); lights(glow, t, cam)
    place(fly, MESH.plane, 9500 - 12500 * t, 900, -5200 + 7600 * t, Math.atan2(-7600, -12500), cam.eye) // the plane in from the far right
    upload(moving, gl.DYNAMIC_DRAW); upload(glow, gl.DYNAMIC_DRAW); upload(fly, gl.DYNAMIC_DRAW)
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND)
    wash(0, v)
    gl.uniform3fv(prog.eye, cam.eye); gl.uniform3fv(prog.R, cam.right); gl.uniform3fv(prog.U, cam.up); gl.uniform3fv(prog.F, cam.fwd); gl.uniform4fv(prog.m, v.m)
    draw(v.ground)
    gl.enable(gl.DEPTH_TEST); draw(v.solid); draw(moving)
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); draw(glow); wash(1, v)
    gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); draw(fly)
    api.frames++
  }
  function tick(now) {
    if (!running) return
    raf = requestAnimationFrame(tick)
    // A machine that cannot keep up gets fewer dots, not a slower scene; if fewer dots did not help, they are put back.
    if (last && now - last < 250) { frames++; slow += now - last }
    last = now
    if (frames >= 45 && !settled) {
      const pace = slow / frames; frames = slow = 0
      if (before && pace > before * 0.85) { scale = scaleWas; settled = true }
      else if (pace > 40 && scale > 0.75) { before = pace; scaleWas = scale; scale = Math.max(0.75, scale * 0.7) }
      else if (before) before = 0
    }
    try { frame(now) } catch (e) { fail(e) }
  }
  function fail(e) { api.failed = true; running = false; cancelAnimationFrame(raf); if (window.console) console.warn("scene", e); if (opts.onfail) opts.onfail() }
  function start() {
    if (running || api.failed) return
    try {
      if (!gl) {
        canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); cancelAnimationFrame(raf) })
        canvas.addEventListener("webglcontextrestored", () => { try { setUp(); if (running) { last = 0; raf = requestAnimationFrame(tick) } } catch (e) { fail(e) } })
        setUp()
      }
    } catch (e) { fail(e); return }
    running = true; last = 0; began = began || performance.now()
    try { frame(performance.now()) } catch (e) { fail(e); return }
    raf = requestAnimationFrame(tick)
  }
  function stop() { running = false; cancelAnimationFrame(raf) }
  return api
}
