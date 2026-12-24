// @ts-nocheck
/**
 * EA Trade Link's own scene, drawn live: the Pearl River at dusk. On the far bank the Canton Tower, the fair
 * hall and the city, with Malaysia's twin towers behind; on the near bank the university and EA's port, a ship
 * under the cranes, lorries on the road, boats on the river and a plane leaving. Everything is built to real
 * sizes (one unit is one metre) with smooth shapes, lit windows, haze and a river that mirrors the lights.
 * Every sign is in English. Nothing here is a film: the page draws it, so there is nothing to download.
 */
import * as THREE from "three"
import { Water } from "three/examples/jsm/objects/Water.js"

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const GY = 3 // the top of the banks above the water

function world(renderer) {
  let seed = 20261224
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const R = (a, b) => a + (b - a) * rnd()
  const pick = (list) => list[Math.floor(rnd() * list.length)]

  const scene = new THREE.Scene()
  const U = { uHaze: { value: new THREE.Color(0.034, 0.03, 0.075) }, uHazeD: { value: 0.00027 }, uTime: { value: 0 }, uPx: { value: 800 } }
  scene.fog = new THREE.FogExp2(U.uHaze.value, U.uHazeD.value)
  const GLSL = `
    uniform vec3 uHaze; uniform float uHazeD, uTime;
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    vec3 haze(vec3 c, vec3 w){ float d = length(w - cameraPosition) * uHazeD; return mix(c, uHaze, 1.0 - exp(-d * d)); }`
  const OUT = `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>`
  const shared = { uHaze: U.uHaze, uHazeD: U.uHazeD, uTime: U.uTime }
  const movers = []

  // ── Light: the last of the day from behind the city, and a few lamps on the near bank
  scene.add(new THREE.HemisphereLight(0x6a78b8, 0x231c2c, 2.1))
  const sun = new THREE.DirectionalLight(0xff9460, 1.1)
  sun.position.set(0.35, 0.22, -1)
  scene.add(sun)
  const lamp = (x, y, z, hex, power) => { const l = new THREE.PointLight(hex, power, 0, 2); l.position.set(x, y, z); scene.add(l) }

  // ── Builders
  /** Many solid shapes, each with its own colour, kept as one mesh. */
  function Solid() {
    const P = [], N = [], C = [], I = [], c = new THREE.Color()
    const api = {
      add(g, hex) {
        c.set(hex)
        const o = P.length / 3, p = g.attributes.position.array, n = g.attributes.normal.array
        for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(c.r, c.g, c.b) }
        if (g.index) for (let i = 0; i < g.index.count; i++) I.push(o + g.index.array[i])
        else for (let i = 0; i < p.length / 3; i++) I.push(o + i)
        g.dispose()
        return api
      },
      box(w, h, d, x, y, z, hex, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return api.add(g, hex) },
      cyl(rLow, rTop, h, x, y, z, hex, sides = 12) { const g = new THREE.CylinderGeometry(rTop, rLow, h, sides); g.translate(x, y, z); return api.add(g, hex) },
      mesh(material) {
        const g = new THREE.BufferGeometry()
        g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3))
        g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3))
        g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3))
        g.setIndex(I)
        return new THREE.Mesh(g, material || painted)
      },
    }
    return api
  }
  const painted = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })

  /** Thin round bars between two points: lattices, stays and cables. */
  function Tubes() {
    const P = [], N = [], I = [], u = V3(), v = V3(), d = V3(), n = V3(), up = V3(0, 1, 0), right = V3(1, 0, 0)
    return {
      add(a, b, r, sides = 5) {
        d.subVectors(b, a).normalize()
        u.crossVectors(d, Math.abs(d.y) > 0.95 ? right : up).normalize()
        v.crossVectors(d, u)
        const o = P.length / 3
        for (let k = 0; k < sides; k++) {
          const t = (k / sides) * Math.PI * 2
          n.copy(u).multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t))
          P.push(a.x + n.x * r, a.y + n.y * r, a.z + n.z * r, b.x + n.x * r, b.y + n.y * r, b.z + n.z * r)
          N.push(n.x, n.y, n.z, n.x, n.y, n.z)
        }
        for (let k = 0; k < sides; k++) { const i = o + k * 2, j = o + ((k + 1) % sides) * 2; I.push(i, j, i + 1, j, j + 1, i + 1) }
      },
      geometry() {
        const g = new THREE.BufferGeometry()
        g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3))
        g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3))
        g.setIndex(I)
        return g
      },
    }
  }

  /** Points of light with a soft halo. `blink` above 0 makes a beacon. */
  function Glows(max) {
    const pos = new Float32Array(max * 3), col = new Float32Array(max * 3), inf = new Float32Array(max * 2), c = new THREE.Color()
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3))
    g.setAttribute("aCol", new THREE.BufferAttribute(col, 3))
    g.setAttribute("aInf", new THREE.BufferAttribute(inf, 2))
    g.setDrawRange(0, 0)
    const points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uPx: U.uPx },
      vertexShader: `attribute vec3 aCol; attribute vec2 aInf; varying vec3 vC; uniform float uPx, uTime, uHazeD;
        void main(){
          vec4 mv = viewMatrix * modelMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
          float s = aInf.x * uPx / max(-mv.z, 1.0), k = min(s / 3.0, 1.0);
          gl_PointSize = clamp(s, 3.0, 240.0);
          float on = aInf.y > 0.0 ? 0.15 + 0.85 * step(0.8, fract(uTime * 0.6 + aInf.y)) : 1.0;
          float d = length(mv.xyz) * uHazeD; vC = aCol * on * k * k * exp(-d * d * 0.5);
        }`,
      fragmentShader: `varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(1.0 - r, 0.0), 2.4); gl_FragColor = vec4(vC * (a + 0.9 * pow(a, 6.0)), 1.0); ${OUT} }`,
    }))
    points.frustumCulled = false
    scene.add(points)
    let n = 0
    return {
      add(x, y, z, hex, size, power = 1, blink = 0) {
        if (n >= max) return -1
        c.set(hex); pos.set([x, y, z], n * 3); col.set([c.r * power, c.g * power, c.b * power], n * 3); inf.set([size, blink], n * 2)
        g.setDrawRange(0, ++n)
        return n - 1
      },
      move(i, p) { pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; g.attributes.position.needsUpdate = true },
    }
  }
  const glows = Glows(2600)
  const WARM = 0xffc27a, SODIUM = 0xff9a3c, WHITE = 0xeef3ff, RED = 0xff3b30
  /** A light that travels with something that moves. */
  const carried = []
  const carry = (obj, x, y, z, hex, size, power = 1, blink = 0) => carried.push({ obj, at: V3(x, y, z), i: glows.add(0, -50, 0, hex, size, power, blink) })

  /** Light lying on the ground under a lamp. */
  const pools = []
  const pool = (x, z, r, hex, power = 1, y = GY + 0.5) => pools.push([x, y, z, r, new THREE.Color(hex).multiplyScalar(power)])

  /** A lettered board. English only. */
  function sign(text, w, h, bg = "#0a1230", fg = "#ffffff") {
    const c = document.createElement("canvas")
    c.height = 128; c.width = Math.round((128 * w) / h)
    const g = c.getContext("2d")
    g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height)
    g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"
    let px = 84
    g.font = `700 ${px}px Arial, Helvetica, sans-serif`
    const tw = g.measureText(text).width
    if (tw > c.width * 0.9) { px *= (c.width * 0.9) / tw; g.font = `700 ${px}px Arial, Helvetica, sans-serif` }
    g.fillText(text, c.width / 2, c.height / 2 + 4)
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy()
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }))
  }
  /** Rows of lit cabin windows, for ships and boats. */
  function cabin(cols, rows, w, h, share = 0.7) {
    const c = document.createElement("canvas")
    c.width = cols * 10; c.height = rows * 12
    const g = c.getContext("2d")
    g.fillStyle = "#1c2230"; g.fillRect(0, 0, c.width, c.height)
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (rnd() < share) { g.fillStyle = rnd() < 0.8 ? "#ffd9a0" : "#dbe8ff"; g.fillRect(x * 10 + 2, y * 12 + 3, 6, 6) }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }))
  }

  // ── Sky
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: shared,
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 100.0 + cameraPosition, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: `varying vec3 vD; ${GLSL}
      void main(){
        vec3 d = normalize(vD); float a = clamp(d.y, 0.0, 1.0);
        float glow = pow(max(dot(normalize(d.xz + 1e-5), normalize(vec2(0.6, -1.0))), 0.0), 12.0);
        vec3 low = mix(vec3(0.045, 0.032, 0.095), vec3(0.42, 0.14, 0.065), glow);
        vec3 col = mix(low, mix(vec3(0.045, 0.03, 0.095), vec3(0.15, 0.045, 0.1), glow), smoothstep(0.0, 0.045, a));
        col = mix(col, vec3(0.02, 0.018, 0.062), smoothstep(0.025, 0.13, a));
        col = mix(col, vec3(0.004, 0.006, 0.026), smoothstep(0.1, 0.6, a));
        col += vec3(1.0, 0.42, 0.16) * glow * 0.2 * exp(-a * 40.0);
        vec2 g = d.xz / (abs(d.y) + 0.35) * 70.0, id = floor(g);
        float star = step(0.986, hash(id)) * smoothstep(0.3, 0.0, length(fract(g) - 0.5 - (vec2(hash(id + 1.0), hash(id + 2.0)) - 0.5) * 0.5)) * smoothstep(0.1, 0.4, a);
        col += vec3(0.8, 0.86, 1.0) * star * 0.55;
        gl_FragColor = vec4(col, 1.0); ${OUT}
      }`,
  }))
  sky.frustumCulled = false
  sky.renderOrder = -1
  scene.add(sky)

  // ── River: a mirror with small waves
  const ripple = (() => {
    const n = 256, c = document.createElement("canvas")
    c.width = c.height = n
    const g = c.getContext("2d"), img = g.createImageData(n, n), waves = []
    for (let i = 0; i < 16; i++) { const kx = Math.round(R(-9, 9)), ky = Math.round(R(2, 11)); waves.push([kx, ky, R(0, 6.28), 1 / Math.hypot(kx, ky)]) }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let dx = 0, dy = 0
      const u = (x / n) * Math.PI * 2, v = (y / n) * Math.PI * 2
      for (const [kx, ky, ph, a] of waves) { const cs = Math.cos(kx * u + ky * v + ph) * a; dx += cs * kx; dy += cs * ky }
      const nx = -dx * 0.17, ny = -dy * 0.17, l = Math.hypot(nx, ny, 1), i = (y * n + x) * 4
      img.data[i] = ((nx / l) * 0.5 + 0.5) * 255; img.data[i + 1] = ((ny / l) * 0.5 + 0.5) * 255; img.data[i + 2] = ((1 / l) * 0.5 + 0.5) * 255; img.data[i + 3] = 255
    }
    g.putImageData(img, 0, 0)
    const t = new THREE.CanvasTexture(c)
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    return t
  })()
  const small = Math.min(window.innerWidth, window.innerHeight) < 600
  const water = new Water(new THREE.PlaneGeometry(14000, 14000), {
    textureWidth: small ? 512 : 1024, textureHeight: small ? 512 : 1024, waterNormals: ripple,
    sunDirection: V3(0.33, 0.06, -0.94).normalize(), sunColor: new THREE.Color(0.5, 0.2, 0.08), waterColor: 0x020812, distortionScale: 5.5,
  })
  water.material.fragmentShader = water.material.fragmentShader
    .replace("float rf0 = 0.02;", "float rf0 = 0.16;")
    .replace("vec2 distortion = surfaceNormal.xz * ( 0.001 + 1.0 / distance ) * distortionScale;", "vec2 distortion = surfaceNormal.xz * vec2( 0.5, 3.2 ) * ( 0.001 + 1.0 / distance ) * distortionScale;")
  water.material.uniforms.size.value = 1.15
  water.rotation.x = -Math.PI / 2
  scene.add(water)

  // ── Far bank: the ground with its lit streets
  const streets = new THREE.ShaderMaterial({
    uniforms: shared,
    vertexShader: `varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 vW; varying vec3 vN; ${GLSL}
      void main(){
        vec3 col = vec3(0.012, 0.014, 0.026);
        if (vN.y > 0.5) {
          vec2 c = abs(fract(vec2(vW.x, vW.z + 190.0) / 170.0) - 0.5) * 170.0;   // metres from the middle of the block
          float d = 85.0 - max(c.x, c.y);                                        // metres from the middle of the nearest street
          float along = c.x > c.y ? vW.z : vW.x;
          float l = fract(along / 34.0) - 0.5, lampGlow = exp(-l * l * 34.0 * 34.0 / 60.0);
          lampGlow = mix(lampGlow, 0.24, smoothstep(0.25, 0.8, fwidth(along / 34.0)));
          col += vec3(1.0, 0.55, 0.2) * (0.045 * smoothstep(12.0, 8.0, d) + 0.55 * lampGlow * smoothstep(17.0, 3.0, d));
        }
        gl_FragColor = vec4(haze(col, vW), 1.0); ${OUT}
      }`,
  })
  const far = new THREE.Mesh(new THREE.BoxGeometry(11000, 6, 6000), streets)
  far.position.set(0, GY - 3, -100 - 3000)
  scene.add(far)
  const near = new THREE.Mesh(new THREE.BoxGeometry(11000, 6, 4000), new THREE.MeshLambertMaterial({ color: 0x262a36 }))
  near.position.set(0, GY - 3, 240 + 2000)
  scene.add(near)

  // ── Buildings with lit windows (one mesh for all of them)
  const blocks = []
  const block = (x, z, w, h, d, o = {}) => blocks.push({ x, z, w, h, d, y: o.y ?? GY, yaw: o.yaw ?? 0, lit: o.lit ?? 0.35, cool: o.cool ?? 0.5, crown: o.crown ?? 0, base: o.base ?? [0.6, 0.7, 0.9] })

  // The city, block by block between the streets. Lower and dimmer to the west, where the page's words stand.
  const kept = (i, j) => (i === 1 && j === 0) || ((i === 3 || i === 4) && j === 0) || (i === 5 && (j === 2 || j === 3))
  for (let i = -17; i <= 19; i++) for (let j = 0; j < 13; j++) {
    if (kept(i, j)) continue
    const bx = i * 170, bz = -190 - j * 170
    const cbd = Math.exp(-((bx - 900) ** 2 + (bz + 640) ** 2) / (2 * 520 ** 2)), west = Math.exp(-((bx + 260) ** 2 + (bz + 720) ** 2) / (2 * 360 ** 2))
    const quiet = bx < -60
    const one = rnd() < 0.2 + 0.3 * cbd
    for (const [ox, oz] of one ? [[0, 0]] : [[-36, -36], [36, -36], [-36, 36], [36, 36]]) {
      if (!one && rnd() < 0.3) continue
      let h = R(26, 68) + Math.pow(rnd(), 2.3) * (55 + 255 * cbd + 120 * west)
      if (quiet) h = Math.min(h, R(22, 56))
      if (j === 0) h = Math.min(h, R(60, 120))
      if (Math.abs(bx - 850) < 260 && j < 3) h = Math.min(h, R(50, 105))
      const w = one ? R(46, 70) : R(34, 58), d = one ? R(46, 70) : R(34, 58), g = R(0.45, 1)
      const cool = rnd() < 0.45 ? R(0.7, 1) : R(0, 0.3), crown = h > 150 && rnd() < 0.65 ? 1 : 0
      block(bx + ox, bz + oz, w, h, d, { lit: R(0.1, 0.36) * (quiet ? 0.3 : 1), cool, crown, base: [0.55 * g, 0.66 * g, 0.9 * g] })
      if (h > 165) {
        const top = R(10, 24)
        block(bx + ox, bz + oz, w * 0.6, top, d * 0.6, { y: GY + h, lit: 0.5, cool, crown: 1, base: [0.5, 0.6, 0.85] })
        glows.add(bx + ox, GY + h + top + 3, bz + oz, RED, 14, 1.6, R(0.05, 1))
      }
    }
  }
  // Lamps along the far promenade: they are what the river mirrors.
  for (let x = -2400; x <= 2900; x += 30) glows.add(x, GY + 9, -97, x % 90 === 0 ? WHITE : SODIUM, 9, x < -60 ? 0.3 : 0.9)

  // ── The Canton Tower: straight columns between two ovals turned against each other, which gives the waist
  ;(() => {
    const X = 170, Z = -190, H = 454, N = 24, RINGS = 46
    const turn = Math.PI / 4, twist = 1.7
    const at = (i, t) => {
      const a = (i / N) * Math.PI * 2, b = a + twist
      const bx = 40 * Math.cos(a), bz = 30 * Math.sin(a)
      const ox = 27 * Math.cos(b), oz = 20 * Math.sin(b)
      const tx = ox * Math.cos(turn) - oz * Math.sin(turn), tz = ox * Math.sin(turn) + oz * Math.cos(turn)
      return V3(X + bx + (tx - bx) * t, GY + H * t, Z + bz + (tz - bz) * t)
    }
    const bars = Tubes()
    for (let i = 0; i < N; i++) bars.add(at(i, 0), at(i, 1), 1.7, 6)
    for (let r = 1; r <= RINGS; r++) for (let i = 0; i < N; i++) {
      bars.add(at(i, r / RINGS), at(i + 1, r / RINGS), 0.85)
      bars.add(at(i, (r - 1) / RINGS), at(i + 1, r / RINGS), 0.6, 4)
    }
    const lattice = new THREE.Mesh(bars.geometry(), new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: shared,
      vertexShader: `varying vec3 vW; varying vec3 vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vW; varying vec3 vN; ${GLSL}
        void main(){
          float t = clamp((vW.y - ${GY}.0) / ${H}.0, 0.0, 1.0);
          vec3 c = clamp(abs(fract(0.02 + t * 0.8 + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
          c = mix(vec3(1.0), c, 0.8); c *= c;
          float run = fract(uTime * 0.11), pulse = smoothstep(0.09, 0.0, abs(t - run)) * 0.9;
          float face = 0.62 + 0.38 * abs(dot(normalize(vN), normalize(cameraPosition - vW)));
          gl_FragColor = vec4(haze(c * (1.5 + pulse) * face, vW), 1.0); ${OUT}
        }`,
    }))
    scene.add(lattice)
    const core = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, H, 16), bands(0x10141f, [0.75, 0.82, 1.0], 4, 16, 0.32))
    core.position.set(X, GY + H / 2, Z)
    scene.add(core)
    // The floors people visit, lit from inside, at their real heights
    const width = (t) => { let s = 0; for (let i = 0; i < N; i++) { const p = at(i, t); s += Math.hypot(p.x - X, p.z - Z) } return s / N }
    for (const [lo, hi] of [[0, 30], [84, 116], [147, 168], [334, 355], [407, 452]]) {
      const m = (lo + hi) / 2 / H, deck = new THREE.Mesh(new THREE.CylinderGeometry(width(hi / H) * 0.86, width(lo / H) * 0.86, hi - lo, 24), bands(0x1a1c26, [1.0, 0.82, 0.55], 4, 40, 1.1))
      deck.position.set(X, GY + (lo + hi) / 2, Z)
      scene.add(deck)
      void m
    }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 5, 146, 8), new THREE.MeshBasicMaterial({ color: 0xcfd6e6 }))
    mast.position.set(X, GY + H + 73, Z)
    scene.add(mast)
    glows.add(X, GY + H + 148, Z, RED, 20, 1.8, 0.3)
    for (let k = 0; k <= 9; k++) {
      const t = k / 9, c = new THREE.Color().setHSL((0.02 + t * 0.8) % 1, 0.85, 0.6)
      glows.add(X, GY + H * t, Z, c, 150 - 50 * Math.abs(t - 0.2), 0.07)
    }
    pool(X, Z, 120, 0xff8a5a, 0.5)
  })()

  /** Floors of light around a smooth tower (the twin towers, the tower's decks, the fair hall's glass). */
  function bands(wall, glow, floor, cols, power = 1) {
    return new THREE.ShaderMaterial({
      uniforms: { ...shared, uWall: { value: new THREE.Color(wall) }, uGlow: { value: new THREE.Color(glow[0], glow[1], glow[2]).multiplyScalar(power) }, uFloor: { value: floor }, uCols: { value: cols } },
      vertexShader: `varying vec3 vW; varying vec3 vN; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vW; varying vec3 vN; varying vec2 vUv; uniform vec3 uWall, uGlow; uniform float uFloor, uCols; ${GLSL}
        void main(){
          float fy = vW.y / uFloor, f = fract(fy), fx = fract(vUv.x * uCols);
          float cell = smoothstep(0.16, 0.3, f) * smoothstep(0.94, 0.82, f) * smoothstep(0.05, 0.16, fx) * smoothstep(0.95, 0.84, fx);
          float lit = 0.35 + 0.65 * step(0.22, hash(vec2(floor(vUv.x * uCols), floor(fy))));
          float g = mix(cell * lit, 0.44, smoothstep(0.25, 0.85, fwidth(fy)));
          float rim = pow(1.0 - abs(dot(normalize(vN), normalize(cameraPosition - vW))), 3.0);
          vec3 col = uWall * 0.35 + uGlow * g + vec3(0.2, 0.13, 0.22) * rim * 0.45;
          gl_FragColor = vec4(haze(col, vW), 1.0); ${OUT}
        }`,
    })
  }

  // ── Malaysia's twin towers: eight-pointed floors stepping in to a pinnacle, and the bridge between them
  ;(() => {
    const Z = -700, XS = [803, 897]
    const steel = bands(0x232a3a, [0.82, 0.9, 1.0], 4, 48, 1.0)
    const shape = [[0, 23], [246, 23], [246, 21.3], [296, 21.3], [296, 18.7], [330, 18.7], [330, 15.5], [354, 15.5], [354, 11.9], [372, 11.9], [372, 8.2], [386, 8.2], [386, 4.6], [398, 4.6], [398, 1.7], [430, 1.1], [452, 0.25]]
    for (const x of XS) {
      const g = new THREE.LatheGeometry(shape.map(([y, r]) => new THREE.Vector2(r, y)), 16), p = g.attributes.position
      for (let i = 0; i <= 16; i++) if (i % 2) for (let j = 0; j < shape.length; j++) { const k = i * shape.length + j; p.setXYZ(k, p.getX(k) * 0.9, p.getY(k), p.getZ(k) * 0.9) }
      g.computeVertexNormals()
      const tower = new THREE.Mesh(g, steel)
      tower.position.set(x, GY, Z)
      scene.add(tower)
      const side = x < 850 ? -1 : 1, annex = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.5, 186, 16), steel)
      annex.position.set(x + side * 30, GY + 93, Z - 6)
      scene.add(annex)
      glows.add(x, GY + 454, Z, WHITE, 11, 1.3, 0)
      glows.add(x, GY + 392, Z, WHITE, 70, 0.1)
      glows.add(x, GY + 200, Z, 0xcfe0ff, 150, 0.045)
      pool(x, Z, 80, 0xbfd3ff, 0.5)
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(XS[1] - XS[0] - 40, 9, 6), steel)
    bridge.position.set((XS[0] + XS[1]) / 2, GY + 174, Z)
    scene.add(bridge)
    const legs = Tubes(), mid = (XS[0] + XS[1]) / 2
    legs.add(V3(mid, GY + 170, Z), V3(XS[0] + 21, GY + 118, Z), 1.1)
    legs.add(V3(mid, GY + 170, Z), V3(XS[1] - 21, GY + 118, Z), 1.1)
    scene.add(new THREE.Mesh(legs.geometry(), new THREE.MeshBasicMaterial({ color: 0x9aa6c0, side: THREE.DoubleSide })))
  })()

  // ── The fair hall on the river: glass front, five arched roofs, its name over the door
  ;(() => {
    const X = 595, Z = -190, W = 300, D = 118, H = 22
    const hall = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), bands(0x1b2230, [0.72, 0.86, 1.0], 7.2, 44, 1.5))
    hall.position.set(X, GY + H / 2, Z)
    scene.add(hall)
    const roof = Solid()
    for (let k = 0; k < 5; k++) {
      const g = new THREE.CylinderGeometry(30.5, 30.5, D + 8, 18, 1, false, -Math.PI / 2, Math.PI)
      g.rotateX(-Math.PI / 2); g.scale(1, 0.3, 1); g.computeVertexNormals(); g.translate(X + (k - 2) * 60, GY + H, Z)
      roof.add(g, 0xc3cad6)
    }
    scene.add(roof.mesh())
    const name = sign("CANTON FAIR", 150, 15, "#0b1433", "#ffffff")
    name.position.set(X, GY + H + 13, Z + D / 2 + 2)
    scene.add(name)
    for (let x = X - 140; x <= X + 140; x += 40) pool(x, Z + D / 2 + 16, 30, 0xbcd6ff, 0.7)
  })()

  // ── Near bank: a street of low houses and shops this side of the road
  for (let x = -1500; x <= 2000; x += R(34, 52)) {
    const w = R(20, 34), d = R(16, 26), h = R(9, 22), g = R(0.45, 0.8)
    block(x, 545 + d / 2 + R(0, 8), w, h, d, { lit: R(0.3, 0.6) * (x < -150 ? 0.3 : 1), cool: R(0, 0.25), base: [1.1 * g, 0.95 * g, 0.8 * g] })
    if (rnd() < 0.5) block(x + R(-8, 8), 610 + R(0, 30), R(18, 30), R(8, 16), R(16, 24), { lit: R(0.25, 0.5) * (x < -150 ? 0.3 : 1), cool: R(0, 0.2), base: [1.0 * g, 0.9 * g, 0.78 * g] })
  }

  // ── Near bank: the university
  ;(() => {
    const X = 130, Z = 345, stone = [1.9, 1.62, 1.2]
    block(X, Z, 130, 26, 26, { lit: 0.72, cool: 0.08, base: stone })
    block(X - 78, Z + 22, 26, 22, 70, { lit: 0.66, cool: 0.08, base: stone })
    block(X + 78, Z + 22, 26, 22, 70, { lit: 0.66, cool: 0.08, base: stone })
    block(X, Z - 2, 14, 56, 14, { lit: 0.3, cool: 0.05, base: stone })
    const s = Solid()
    const cap = new THREE.ConeGeometry(11.5, 14, 4); cap.rotateY(Math.PI / 4); cap.translate(X, GY + 63, Z - 2); s.add(cap, 0x3c5d66)
    s.box(52, 1.6, 12, X, GY + 0.8, Z + 19, 0xd8ccb2)
    for (let i = 0; i < 6; i++) s.cyl(1.3, 1.15, 17, X - 20 + i * 8, GY + 10.1, Z + 21, 0xe3d8c0, 10)
    s.box(52, 3.4, 10, X, GY + 20.3, Z + 19.5, 0xe3d8c0)
    const gable = new THREE.Shape(); gable.moveTo(-26, 0); gable.lineTo(26, 0); gable.lineTo(0, 8.5); gable.closePath()
    const front = new THREE.ExtrudeGeometry(gable, { depth: 10, bevelEnabled: false }); front.translate(X, GY + 22, Z + 14.5); s.add(front, 0xe3d8c0)
    // lawn, the walk to the door, the quad
    s.box(250, 0.5, 96, X, GY + 0.25, Z + 78, 0x1f4229)
    s.box(9, 0.6, 96, X, GY + 0.3, Z + 78, 0x9a927e)
    s.box(250, 0.6, 7, X, GY + 0.3, Z + 62, 0x9a927e)
    scene.add(s.mesh())
    const name = sign("UNIVERSITY", 84, 10, "#0a1230", "#f6e7b4")
    name.position.set(X, GY + 33, Z + 13.4)
    scene.add(name)
    glows.add(X, GY + 49, Z + 5.4, 0xfff1c9, 13, 1.5)
    lamp(X, 26, Z + 52, 0xffc98a, 9000)
    for (let z = Z + 36; z <= Z + 122; z += 22) for (const dx of [-8, 8]) { glows.add(X + dx, GY + 5, z, WARM, 7); pool(X + dx, z, 13, WARM, 0.55) }
    for (let x = X - 112; x <= X + 112; x += 28) { glows.add(x, GY + 5, Z + 58, WARM, 7); pool(x, Z + 62, 13, WARM, 0.5) }
    pool(X, Z + 26, 46, 0xffc98a, 0.8)
  })()

  // ── Near bank: EA's port. Cranes over a berthed ship, containers, the warehouse.
  const TINS = [0x9a3b2a, 0x1f4f8f, 0x2c6e52, 0xc56a1e, 0x8b9199, 0x12204a, 0xb99a2c, 0x7a2f3a]
  const yard = Solid()
  yard.box(610, 0.6, 232, 725, GY + 0.3, 356, 0x3b3e46)
  for (let c = 0; c < 9; c++) for (let r = 0; r < 4; r++) {
    const x0 = 452 + c * 45, z0 = 300 + r * 30
    for (let a = 0; a < 3; a++) for (let b = 0; b < 5; b++) {
      const tiers = Math.floor(R(0, 4.6))
      for (let t = 0; t < tiers; t++) yard.box(12, 2.5, 2.4, x0 + a * 12.4, GY + 0.6 + 1.25 + t * 2.6, z0 + b * 2.56, pick(TINS))
    }
  }
  // the warehouse, EA's colours, its name on the wall that faces the road
  yard.box(150, 16, 56, 938, GY + 8, 420, 0xcdd2da).box(150.6, 1.7, 56.6, 938, GY + 14, 420, 0xd4af37).box(152, 0.8, 58, 938, GY + 16.4, 420, 0x596070)
  for (let i = 0; i < 6; i++) yard.box(11, 8, 0.4, 880 + i * 23, GY + 4.4, 448.2, 0x20283a)
  for (const [x, z] of [[478, 300], [700, 448], [860, 300]]) { yard.box(0.9, 34, 0.9, x, GY + 17, z, 0x8b9199); glows.add(x, GY + 35, z, WHITE, 30, 1.7); pool(x, z, 70, 0xdfe8ff, 0.45) }
  scene.add(yard.mesh())
  const depot = sign("EA TRADE LINK", 104, 10.5, "#0a1230", "#d4af37")
  depot.position.set(938, GY + 21.8, 448.4)
  scene.add(depot)
  for (let i = 0; i < 6; i++) glows.add(880 + i * 23, GY + 9.6, 449, WARM, 7, 1.2)
  lamp(600, 36, 350, 0xdfe8ff, 15000)
  lamp(800, 36, 352, 0xdfe8ff, 15000)
  lamp(938, 22, 478, 0xffc98a, 6000)
  pool(938, 462, 60, WARM, 0.6)

  function crane(x, phase) {
    const g = new THREE.Group(), s = Solid(), RUST = 0xbb472e
    for (const dx of [-12, 12]) { s.box(2.2, 50, 2.2, dx, 25, 0, RUST).box(2.2, 50, 2.2, dx, 25, 28, RUST).box(2, 2.2, 30, dx, 13, 14, RUST).box(1.6, 1.6, 30, dx, 36, 14, RUST) }
    s.box(26, 3, 3, 0, 50, 0, RUST).box(26, 3, 3, 0, 50, 28, RUST)
    s.box(5, 4, 126, 0, 54, -25, RUST)          // the boom, out over the ship
    s.box(9.5, 7, 17, 0, 59.5, 22, 0xe4e7ec)   // the machine house
    for (const dx of [-5, 5]) s.box(1.7, 30, 1.7, dx, 71, 0, RUST)
    s.box(12, 1.7, 1.7, 0, 86, 0, RUST)
    const stays = Tubes()
    stays.add(V3(0, 86, 0), V3(0, 56, -84), 0.45); stays.add(V3(0, 86, 0), V3(0, 56, -44), 0.45); stays.add(V3(0, 86, 0), V3(0, 56, 36), 0.45)
    s.add(stays.geometry(), RUST)
    g.add(s.mesh())
    // the trolley runs out and back with a box on its rope
    const trolley = Solid().box(6, 2.4, 6, 0, 0, 0, 0x30343c).mesh(), load = Solid().box(12.2, 2.5, 2.4, 0, 0, 0, pick(TINS)).mesh()
    const rope = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1, 0.3), new THREE.MeshBasicMaterial({ color: 0x1a1c22 }))
    g.add(trolley, load, rope)
    g.position.set(x, GY + 0.6, 262)
    scene.add(g)
    for (const z of [-84, -50, -16, 18]) glows.add(x, GY + 53, 262 + z, WHITE, 13, 1.3)
    glows.add(x, GY + 89, 262, RED, 13, 1.6, phase)
    movers.push((t) => {
      const k = (t * 0.045 + phase) % 1, out = k < 0.5 ? k * 2 : 2 - k * 2, ease = out * out * (3 - 2 * out)
      const z = 30 - 100 * ease, lift = Math.min(1, Math.min(out, 1 - out) * 6), y = 19 + 26 * lift
      trolley.position.set(0, 51.2, z); load.position.set(0, y, z)
      rope.position.set(0, (50 + y + 1.3) / 2, z); rope.scale.y = 50 - y - 1.3
    })
  }
  crane(520, 0.1); crane(680, 0.45); crane(840, 0.8)

  /** A ship: a real hull with a pointed bow, boxes on deck, the house at the stern, EA's name on the side. */
  function ship(len, beam, o = {}) {
    const g = new THREE.Group(), s = Solid(), L = len / 2, B = beam / 2, H = o.hull ?? 15, deck = H - 4.5
    const plan = new THREE.Shape()
    plan.moveTo(-L, -B * 0.8); plan.lineTo(-L + 5, -B); plan.lineTo(L * 0.6, -B); plan.quadraticCurveTo(L * 0.9, -B * 0.85, L, 0); plan.quadraticCurveTo(L * 0.9, B * 0.85, L * 0.6, B); plan.lineTo(-L + 5, B); plan.lineTo(-L, B * 0.8); plan.closePath()
    const hull = new THREE.ExtrudeGeometry(plan, { depth: H, bevelEnabled: false, curveSegments: 10 })
    hull.rotateX(-Math.PI / 2); hull.translate(0, -4.5, 0)
    s.add(hull, 0x13224a)
    s.box(len * 0.9, 1, beam + 0.3, -L * 0.08, 1.2, 0, 0x9b2c22)
    const rows = Math.floor((beam - 5) / 2.56)
    for (let x = -L + len * 0.2; x < L * 0.55; x += 13.1) {
      const tiers = Math.floor(R(2, (o.tiers ?? 5) + 0.9))
      for (let r = 0; r < rows; r++) for (let t = 0; t < tiers - (rnd() < 0.25 ? 1 : 0); t++) s.box(12.2, 2.5, 2.42, x, deck + 1.25 + t * 2.56, (r - (rows - 1) / 2) * 2.56, pick(TINS))
    }
    const hx = -L + len * 0.1, hh = o.house ?? 24
    s.box(15, hh, beam - 5, hx, deck + hh / 2, 0, 0xe8ebf0).box(19, 1.2, beam - 1, hx, deck + hh - 2.6, 0, 0xe8ebf0)
    s.cyl(3.2, 3.2, 9, hx - 2, deck + hh + 4.5, 0, 0x13224a).cyl(3.3, 3.3, 2, hx - 2, deck + hh + 6, 0, 0xd4af37)
    s.cyl(0.5, 0.3, 14, hx + 5, deck + hh + 7, 0, 0xcfd6e6, 6)
    g.add(s.mesh())
    for (const side of [1, -1]) { const w = cabin(6, Math.round(hh / 4), 14, hh - 4); w.position.set(hx, deck + hh / 2, side * (B - 2.5 + 0.12)); if (side < 0) w.rotation.y = Math.PI; g.add(w) }
    if (o.name) for (const side of [1, -1]) { const n = sign("EA TRADE LINK", len * 0.2, len * 0.022, "#13224a", "#d4af37"); n.position.set(L * 0.3, 6, side * (B + 0.15)); if (side < 0) n.rotation.y = Math.PI; g.add(n) }
    carry(g, hx + 5, deck + hh + 15, 0, WHITE, 16, 1.6)
    carry(g, L - 6, deck + 9, 0, WHITE, 12, 1.2)
    carry(g, hx, deck + hh, B, 0x38e07a, 9, 1.3)
    carry(g, -L + 2, deck + 4, 0, WHITE, 10, 1.1)
    for (let x = -L + len * 0.22; x < L * 0.5; x += len * 0.14) carry(g, x, deck + 16, 0, WARM, 9, 0.9)
    scene.add(g)
    return g
  }
  const berthed = ship(250, 36, { name: true })
  berthed.position.set(680, 0, 205)
  const feeder = ship(128, 22, { tiers: 3, house: 16, hull: 12, name: true })
  feeder.position.z = 78
  movers.push((t) => { feeder.position.x = -1900 + ((t * 9 + 1500) % 4300); feeder.position.y = Math.sin(t * 0.6) * 0.25 })

  /** A river cruise boat, strung with lights. */
  function boat(z, speed, start, hex) {
    const g = new THREE.Group(), s = Solid()
    const plan = new THREE.Shape(); plan.moveTo(-23, -4.4); plan.lineTo(15, -5); plan.quadraticCurveTo(22, -3.5, 25, 0); plan.quadraticCurveTo(22, 3.5, 15, 5); plan.lineTo(-23, 4.4); plan.closePath()
    const hull = new THREE.ExtrudeGeometry(plan, { depth: 4.2, bevelEnabled: false }); hull.rotateX(-Math.PI / 2); hull.translate(0, -1.4, 0)
    s.add(hull, 0xe9edf2).box(31, 5.4, 8, -3, 5.5, 0, 0xf1f3f6).box(33, 0.5, 9, -3, 8.4, 0, 0x2b3350)
    g.add(s.mesh())
    for (const side of [1, -1]) { const w = cabin(14, 2, 30, 4.6, 0.95); w.position.set(-3, 5.5, side * 4.06); if (side < 0) w.rotation.y = Math.PI; g.add(w) }
    for (let x = -18; x <= 12; x += 5) carry(g, x, 9.6, 0, hex, 9, 1.1)
    carry(g, -3, 4, 0, WARM, 40, 0.25)
    if (speed < 0) g.rotation.y = Math.PI
    scene.add(g)
    movers.push((t) => { const span = 4200, x = ((t * Math.abs(speed) + start) % span) - 1900; g.position.set(speed > 0 ? x : 2300 - (x + 1900), Math.sin(t * 0.9 + start) * 0.15, z) })
  }
  boat(-30, 6.5, 900, 0x7fb4ff); boat(148, -5.5, 2600, 0xff8ad8); boat(20, -7.5, 300, 0xffd36a)

  // ── The road behind the port and the campus, with its lamps, EA's lorries and the evening traffic
  const ROAD = 500
  const road = Solid()
  road.box(7000, 0.5, 19, 0, GY + 0.25, ROAD, 0x15171d)
  for (let x = -1700; x <= 2100; x += 26) road.box(9, 0.56, 0.35, x, GY + 0.28, ROAD, 0xbfc3cc)
  for (let x = -1400; x <= 1900; x += 44) { road.box(0.5, 11, 0.5, x, GY + 5.5, ROAD - 11.5, 0x4a4f5c); glows.add(x, GY + 11.4, ROAD - 10.6, SODIUM, 11, x < -150 ? 0.35 : 1.2); pool(x, ROAD - 5, 24, SODIUM, x < -150 ? 0.2 : 0.7) }
  scene.add(road.mesh())
  function wheels(dir, lane, speed, start, build, lights) {
    const g = new THREE.Group()
    g.add(build().mesh())
    if (dir < 0) g.rotation.y = Math.PI
    lights(g)
    scene.add(g)
    movers.push((t) => { const x = ((t * speed + start) % 4400) - 2000; g.position.set(dir > 0 ? x : 2400 - (x + 2000), GY + 0.5, ROAD + lane) })
  }
  const PAINT = [0xd8dce4, 0x20242c, 0x8a1f24, 0x2b4a7a, 0x9aa0aa, 0xe6e2d6]
  for (let i = 0; i < 12; i++) {
    const dir = i % 2 ? 1 : -1, hex = pick(PAINT)
    wheels(dir, dir * 4.4, R(16, 24), i * 371, () => Solid().box(4.6, 1.2, 1.9, 0, 0.9, 0, hex).box(2.5, 0.9, 1.7, -0.2, 1.9, 0, 0x151a24), (g) => { carry(g, 2.6, 1, 0, 0xfff2d6, 8, 1.5); carry(g, -2.5, 1, 0, RED, 6, 1.1) })
  }
  for (let i = 0; i < 3; i++) {
    const dir = i % 2 ? -1 : 1
    wheels(dir, dir * 4.6, 13, 500 + i * 1500, () => Solid().box(3, 3.4, 2.6, 7.6, 1.9, 0, 0xf1f3f6).box(13.4, 3.3, 2.6, -1.2, 2.5, 0, 0x12204a).box(13.5, 0.5, 2.66, -1.2, 1.3, 0, 0xd4af37), (g) => { carry(g, 9.4, 1.4, 0, 0xfff2d6, 10, 1.6); carry(g, -8, 1.6, 0, RED, 7, 1.2); carry(g, 0, 4.4, 0, 0xffb347, 5, 1) })
  }
  // traffic on the far embankment, seen as moving lights
  for (let i = 0; i < 46; i++) {
    const dir = i % 2 ? 1 : -1, speed = R(14, 22), start = R(0, 5200), g = new THREE.Object3D()
    scene.add(g)
    carry(g, 0, 0, 0, dir > 0 ? 0xfff2d6 : RED, 7, dir > 0 ? 1.1 : 0.9)
    movers.push((t) => { const x = ((t * speed + start) % 5200) - 2400; g.position.set(dir > 0 ? x : 2800 - (x + 2400), GY + 1.4, -108 - dir * 3) })
  }

  // ── A plane climbing out over the river
  ;(() => {
    const g = new THREE.Group(), s = Solid(), BODY = 0xe9edf3
    const body = new THREE.CapsuleGeometry(2.7, 44, 8, 14); body.rotateZ(Math.PI / 2); s.add(body, BODY)
    const flat = (pts, thick, y) => { const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) sh.lineTo(p[0], p[1]); sh.closePath(); const e = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false }); e.rotateX(Math.PI / 2); e.translate(0, y, 0); return e }
    for (const k of [1, -1]) { s.add(flat([[-7, 0], [5, 0], [12.5, 27 * k], [9, 27 * k]], 0.7, -0.6), BODY); s.add(flat([[17, 0], [23, 0], [26.5, 9.5 * k], [24.5, 9.5 * k]], 0.5, 0.9), BODY) }
    const fin = new THREE.Shape(); fin.moveTo(15, 1.5); fin.lineTo(24, 1.5); fin.lineTo(27, 12.5); fin.lineTo(24, 12.5); fin.closePath()
    const tail = new THREE.ExtrudeGeometry(fin, { depth: 0.6, bevelEnabled: false }); tail.translate(0, 0, -0.3); s.add(tail, 0x12204a)
    for (const k of [1, -1]) { const e = new THREE.CylinderGeometry(1.5, 1.4, 6.5, 12); e.rotateZ(Math.PI / 2); e.translate(-1, -2.9, 9.5 * k); s.add(e, 0xcfd5de) }
    g.add(s.mesh())
    carry(g, 10.5, -0.6, 27, RED, 9, 1.6); carry(g, 10.5, -0.6, -27, 0x38e07a, 9, 1.6)
    carry(g, 0, -3, 0, RED, 12, 2, 0.4); carry(g, 26, 12, 0, WHITE, 12, 2, 0.9); carry(g, -24, -1, 0, 0xfff6e0, 16, 1.8)
    g.scale.setScalar(1.5)
    scene.add(g)
    movers.push((t) => {
      const k = (t * 0.022 + 0.3) % 1
      g.position.set(2500 - 4300 * k, 150 + 1250 * k * k, 260 - 420 * k)
      g.rotation.set(0, 0.1, -Math.atan2(2500 * k, 4300))
    })
  })()

  // ── Trees and far hills
  ;(() => {
    const spots = []
    const grove = (x0, x1, z0, z1, n) => { for (let i = 0; i < n; i++) spots.push([R(x0, x1), R(z0, z1)]) }
    grove(-2400, -130, 250, 470, 150); grove(-2600, 2600, 660, 980, 220); grove(250, 420, 250, 470, 26)
    for (let x = -40; x <= 300; x += 17) { spots.push([x + R(-2, 2), 468]); if (Math.abs(x - 130) > 14) spots.push([x + R(-2, 2), 395]) }
    const trees = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial(), spots.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color()
    spots.forEach(([x, z], i) => { const r = R(4, 7), h = R(6, 10); m.compose(V3(x, GY + h * 0.75, z), q, V3(r, h, r)); trees.setMatrixAt(i, m); trees.setColorAt(i, c.setHSL(R(0.3, 0.38), R(0.35, 0.5), R(0.16, 0.26))) })
    trees.frustumCulled = false
    scene.add(trees)
    const hills = Solid()
    for (let i = 0; i < 9; i++) { const g = new THREE.SphereGeometry(1, 20, 10); g.scale(R(900, 1500), R(80, 170), 500); g.translate(-3600 + i * 900 + R(-200, 200), GY, R(-3900, -3500)); hills.add(g, 0x0b0d16) }
    scene.add(hills.mesh())
  })()

  // ── Build the window mesh and the pools of light
  ;(() => {
    const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0)
    const n = blocks.length, info = new Float32Array(n * 4), base = new Float32Array(n * 3)
    const mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
      uniforms: shared,
      vertexShader: `attribute vec4 aInfo; attribute vec3 aBase; varying vec3 vW; varying vec3 vN; varying vec2 vUv; varying vec4 vInfo; varying vec3 vBase; varying float vTop;
        void main(){
          vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), lp = position * s;
          vUv = vec2(abs(normal.x) > 0.5 ? lp.z : lp.x, lp.y); vTop = s.y - lp.y;
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vW = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); vInfo = aInfo; vBase = aBase;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `varying vec3 vW; varying vec3 vN; varying vec2 vUv; varying vec4 vInfo; varying vec3 vBase; varying float vTop; ${GLSL}
        void main(){
          vec3 col;
          if (vN.y > 0.5) col = vBase * 0.02 + vec3(0.006, 0.008, 0.016);
          else {
            vec2 g = vUv / vec2(3.6, 3.9), id = floor(g), f = fract(g);
            float seed = vInfo.x + floor(vN.x * 2.0 + vN.z * 5.0 + 0.5) * 3.1;
            float row = hash(vec2(id.y, seed * 91.0));
            float lit = max(step(1.0 - vInfo.y, hash(id + seed * 13.7)) * step(0.14, row), step(0.95, row));
            float win = smoothstep(0.1, 0.17, f.x) * smoothstep(0.9, 0.83, f.x) * smoothstep(0.22, 0.3, f.y) * smoothstep(0.86, 0.78, f.y);
            // From far away single windows are smaller than a dot: show groups of them instead, then an even glow.
            float px = max(fwidth(g.x), fwidth(g.y)), farOff = smoothstep(0.3, 0.8, px);
            vec2 g3 = g / 3.0, id3 = floor(g3), f3 = fract(g3);
            float group = step(1.0 - vInfo.y * 0.8, hash(id3 + seed * 5.3)) * smoothstep(0.1, 0.2, f3.x) * smoothstep(0.9, 0.8, f3.x) * smoothstep(0.15, 0.3, f3.y) * smoothstep(0.85, 0.7, f3.y);
            float coarse = mix(group * (0.4 + 0.5 * hash(id3 * 1.7 + seed)), vInfo.y * 0.2, smoothstep(0.3, 0.8, px / 3.0));
            float glow = mix(win * lit * (0.35 + 0.9 * hash(id * 1.7 + seed)), coarse, farOff);
            vec3 tone = mix(vec3(1.0, 0.72, 0.4), vec3(0.6, 0.78, 1.0), clamp(vInfo.z + (hash(id + 5.1) - 0.5) * 0.5, 0.0, 1.0));
            vec3 wall = vBase * (vec3(0.014, 0.02, 0.045) + vec3(0.16, 0.09, 0.04) * exp(-vUv.y / 13.0) + vec3(0.16, 0.07, 0.035) * max(dot(vN, normalize(vec3(0.35, 0.22, -1.0))), 0.0));
            float rim = pow(1.0 - max(dot(vN, normalize(cameraPosition - vW)), 0.0), 4.0);
            col = wall + vec3(0.06, 0.04, 0.08) * rim + tone * glow * 1.15;
            col += mix(vec3(1.0, 0.76, 0.4), vec3(0.42, 0.72, 1.0), fract(vInfo.x * 7.3)) * vInfo.w * smoothstep(5.5, 3.0, vTop) * 1.2;
          }
          gl_FragColor = vec4(haze(col, vW), 1.0); ${OUT}
        }`,
    }), n)
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V3(0, 1, 0)
    blocks.forEach((b, i) => {
      m.compose(V3(b.x, b.y, b.z), q.setFromAxisAngle(up, b.yaw), V3(b.w, b.h, b.d)); mesh.setMatrixAt(i, m)
      info.set([rnd() * 50, b.lit, b.cool, b.crown], i * 4); base.set(b.base, i * 3)
    })
    g.setAttribute("aInfo", new THREE.InstancedBufferAttribute(info, 4))
    g.setAttribute("aBase", new THREE.InstancedBufferAttribute(base, 3))
    mesh.frustumCulled = false
    scene.add(mesh)

    const disc = new THREE.CircleGeometry(1, 20); disc.rotateX(-Math.PI / 2)
    const tint = new Float32Array(pools.length * 3)
    const light = new THREE.InstancedMesh(disc, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: shared,
      vertexShader: `attribute vec3 aCol; varying vec3 vC; varying vec2 vP; varying vec3 vW; void main(){ vP = position.xz; vC = aCol; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `varying vec3 vC; varying vec2 vP; varying vec3 vW; ${GLSL} void main(){ float a = pow(max(1.0 - length(vP), 0.0), 2.0); float d = length(vW - cameraPosition) * uHazeD; gl_FragColor = vec4(vC * a * 0.16 * exp(-d * d), 1.0); ${OUT} }`,
    }), pools.length)
    pools.forEach(([x, y, z, r, c], i) => { m.compose(V3(x, y, z), q.identity(), V3(r, 1, r)); light.setMatrixAt(i, m); tint.set([c.r, c.g, c.b], i * 3) })
    disc.setAttribute("aCol", new THREE.InstancedBufferAttribute(tint, 3))
    light.frustumCulled = false
    scene.add(light)
  })()

  const p = V3()
  return {
    scene, U,
    tall: [V3(170, GY + 600, -190), V3(803, GY + 454, -700), V3(897, GY + 454, -700)],
    step(t, dt) {
      U.uTime.value = t
      water.material.uniforms.time.value += dt * 0.55
      for (const m of movers) m(t)
      scene.updateMatrixWorld()
      for (const c of carried) glows.move(c.i, p.copy(c.at).applyMatrix4(c.obj.matrixWorld))
    },
  }
}

// Where the camera stands: on a wide screen, on a wide screen with the page's words on the left, and on a phone.
const CAMS = {
  wide: { at: [440, 215, -150], dist: 1560, az: -10, el: 6.2, fov: 32, shift: 0 },
  side: { at: [500, 215, -150], dist: 2050, az: -13, el: 6.2, fov: 32, shift: 0 },
  // a phone: the same city, a little closer, so the places can be told apart on a small screen
  upright: { at: [470, 200, -260], dist: 2120, az: -36, el: 8, fov: 44, shift: 0 },
}

/** For the promo videos (scripts/film/city.mjs): the same city, drawn one frame at a time from any camera. */
export function film(canvas, w, h) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true })
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  renderer.setPixelRatio(1)
  renderer.setSize(w, h, false)
  const W = world(renderer), camera = new THREE.PerspectiveCamera(40, w / h, 2, 30000)
  let last = null
  return (t, pos, look, fov) => {
    camera.fov = fov; camera.position.set(...pos); camera.lookAt(...look); camera.updateProjectionMatrix()
    W.U.uPx.value = (h * 0.5) / Math.tan((fov * Math.PI) / 360)
    W.step(t, last === null ? 0 : Math.max(0, t - last)); last = t
    renderer.render(W.scene, camera)
  }
}

export default function scene(canvas, opts = {}) {
  let renderer
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" }) } catch { opts.onfail?.(); return { start() {}, stop() {}, destroy() {}, failed: true } }
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  const W = world(renderer), camera = new THREE.PerspectiveCamera(32, 1, 5, 30000)
  const span = opts.span || [0, 1], v = new THREE.Vector3()
  let ratio = Math.min(window.devicePixelRatio || 1, 2), cam = CAMS.wide, pull = 1, dx = 0, dy = 0, raf = 0, last = 0, clock = 0, slow = 0, count = 0

  const stand = (t) => {
    const az = ((cam.az + Math.sin(t * 0.06) * 1.1) * Math.PI) / 180, el = ((cam.el + Math.sin(t * 0.045) * 0.25) * Math.PI) / 180, d = cam.dist * pull
    camera.position.set(cam.at[0] + d * Math.sin(az) * Math.cos(el), cam.at[1] + d * Math.sin(el), cam.at[2] + d * Math.cos(az) * Math.cos(el))
    camera.lookAt(cam.at[0], cam.at[1], cam.at[2])
  }
  /** Sizes the picture, then lowers it (and steps back if it must) until the landmarks are clear of the page's words. */
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    const side = !!opts.side && w >= h * 1.25
    cam = h > w * 1.15 ? CAMS.upright : side ? CAMS.side : CAMS.wide
    camera.fov = cam.fov; camera.aspect = w / h; camera.clearViewOffset()
    pull = side ? Math.min(1.35, Math.max(0.92, 1.75 / (w / h))) : 1; dx = 0; dy = 0
    if (side) { stand(0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); v.set(170, 300, -190).project(camera); dx = Math.max(0, (0.6 - (v.x * 0.5 + 0.5)) * w) }
    const need = side ? 0 : (opts.clear ? opts.clear() : 0) + 16
    if (need > 16) for (let k = 0; k < 8; k++, pull *= 1.07) {
      stand(0); camera.updateProjectionMatrix(); camera.updateMatrixWorld()
      let top = h
      for (const p of W.tall) { v.copy(p).project(camera); const x = v.x * 0.5 + 0.5; if (x >= span[0] && x <= span[1]) top = Math.min(top, (0.5 - v.y * 0.5) * h) }
      dy = Math.max(0, need - top)
      if (dy <= h * 0.2) break
    }
    dy = Math.min(dy, h * 0.3)
    if (dx || dy) camera.setViewOffset(w, h, -dx, -dy, w, h)
    camera.updateProjectionMatrix()
    W.U.uPx.value = (h * ratio * 0.5) / Math.tan((cam.fov * Math.PI) / 360)
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min((now - last) / 1000 || 0, 0.1)
    last = now; clock += dt
    stand(clock)
    W.step(clock, dt)
    renderer.render(W.scene, camera)
    // A device that cannot keep up gets a softer picture rather than a stuttering one.
    if (dt > 0.03) slow++
    if (++count >= 50) { if (slow > 30 && ratio > 1) { ratio = Math.max(1, ratio - 0.5); fit() } slow = count = 0 }
  }
  const watch = new ResizeObserver(fit)
  watch.observe(canvas)
  fit()
  return {
    failed: false,
    start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame) } },
    stop() { cancelAnimationFrame(raf); raf = 0 },
    destroy() { cancelAnimationFrame(raf); raf = 0; watch.disconnect(); renderer.dispose() },
  }
}
