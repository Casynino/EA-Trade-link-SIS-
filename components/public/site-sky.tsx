"use client"

import { useEffect, useRef } from "react"

/**
 * The public site's background, fixed behind every page: the evening sky over the Pearl River, thin cloud moving
 * slowly through the last light, a few stars, and at the foot of the screen the places EA works with — the Canton
 * Tower, the twin towers, the city and the port — with windows going on and off. The skyline is dim while there are
 * words over it and comes up at the end of a page, where the footer leaves room for it. Scrolling moves the cloud a
 * little. Drawn live (one small shader at reduced size, 30 pictures a second, never while the tab is hidden);
 * without WebGL the gradient in `.site-sky` shows, and with reduced motion it is one still picture.
 */
const FRAG = `
precision highp float;
uniform vec2 uR; uniform float uT, uS;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + vec2(13.1, 7.7); a *= 0.5; } return s; }
void main(){
  vec2 uv = gl_FragCoord.xy / uR; float A = uR.x / uR.y, y = uv.y;
  float glow = exp(-abs(uv.x - 0.72) * (A > 1.0 ? 1.7 : 1.0));                 // where the sun went down, behind the city
  vec3 low = mix(vec3(0.115, 0.085, 0.235), vec3(0.66, 0.30, 0.19), glow);
  vec3 col = mix(low, vec3(0.05, 0.05, 0.165), smoothstep(0.0, 0.36, y));
  col = mix(col, vec3(0.018, 0.027, 0.082), smoothstep(0.26, 0.92, y));
  float star = step(0.9992, hash(floor(gl_FragCoord.xy))) * smoothstep(0.35, 0.75, y) * (0.6 + 0.4 * sin(uT * 1.2 + hash(floor(gl_FragCoord.xy) + 3.0) * 40.0));
  // long thin cloud, near at the top of the screen and far at the horizon
  float z = 0.36 / (y + 0.17);
  vec2 P = vec2((uv.x - 0.5) * A * z * 1.5 + uT * 0.012, z * 3.4 - uS * 0.22 + uT * 0.004);
  float h = fbm(P * vec2(1.0, 1.9) + fbm(P * 0.6) * 1.2), under = fbm((P + vec2(-0.1, -0.14)) * vec2(1.0, 1.9) + fbm(P * 0.6) * 1.2);
  float cover = smoothstep(0.5, 0.72, h) * smoothstep(0.0, 0.14, y);
  float warm = exp(-y * 2.8) * (0.3 + 0.7 * glow), shade = clamp(0.5 + (h - under) * 4.0, 0.0, 1.0);
  vec3 dark = mix(vec3(0.04, 0.055, 0.15), vec3(0.2, 0.12, 0.23), warm), lit = mix(vec3(0.17, 0.2, 0.4), vec3(0.8, 0.42, 0.3), warm);
  col += vec3(0.8, 0.86, 1.0) * star * (1.0 - cover) * 0.8;
  col = mix(col, mix(dark, lit, shade), cover * 0.78);
  vec2 v = uv - 0.5; col *= 1.0 - dot(v, v) * 0.28;
  col += (hash(gl_FragCoord.xy + fract(uT)) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`

// The skyline is worked out once, the same on the server and in the browser.
const SKY = (() => {
  let seed = 4127
  const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  const G = 262 // the waterline
  const far: number[][] = [], near: number[][] = [], lights: (number | string)[][] = []
  for (let x = -10; x < 1610; ) { const w = 26 + r() * 44, h = 46 + r() * r() * 130; far.push([x, G - h, w, h]); x += w + r() * 5 }
  for (let x = -10; x < 1610; ) {
    const w = 22 + r() * 40
    let h = 22 + r() * r() * 96
    if (Math.abs(x + w / 2 - 700) < 46 || (x > 1000 && x < 1190)) h = Math.min(h, 26)
    near.push([x, G - h, w, h])
    for (let wy = 7; wy < h - 4; wy += 7) for (let wx = 4; wx < w - 4; wx += 6) if (r() < 0.3) lights.push([+(x + wx).toFixed(1), +(G - h + wy).toFixed(1), r() < 0.25 ? "#bcd4ff" : "#ffd08a", r() < 0.14 ? 1 + Math.floor(r() * 3) : 0])
    x += w + r() * 8
  }
  // Canton Tower: wide foot, narrow waist, wider crown
  const TH = 196, half = (t: number) => (t < 0.62 ? 7.5 + 11.5 * Math.pow(1 - t / 0.62, 1.6) : 7.5 + 5 * Math.pow((t - 0.62) / 0.38, 1.5))
  const left: string[] = [], right: string[] = []
  for (let i = 0; i <= 14; i++) { const t = i / 14, y = (G - TH * t).toFixed(1); left.push(`${(700 - half(t)).toFixed(1)},${y}`); right.unshift(`${(700 + half(t)).toFixed(1)},${y}`) }
  // A twin tower: floors stepping in to a pinnacle
  const steps = [[0, 10], [0.55, 10], [0.55, 9], [0.66, 9], [0.66, 7.5], [0.74, 7.5], [0.74, 6], [0.8, 6], [0.8, 4.2], [0.85, 4.2], [0.85, 2.4], [0.89, 1], [1, 0.3]]
  const twin = (cx: number) => [...steps.map(([t, w]) => `${cx - w},${(G - 150 * t).toFixed(1)}`), ...steps.slice().reverse().map(([t, w]) => `${cx + w},${(G - 150 * t).toFixed(1)}`)].join(" ")
  return { G, far, near, lights, tower: [...left, ...right].join(" "), top: G - TH, twins: [twin(905), twin(948)] }
})()

export function SiteSky() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const root = useRef<HTMLDivElement>(null)

  // The skyline comes up as the room left for it at the end of the page scrolls into view.
  useEffect(() => {
    let raf = 0
    const light = () => {
      raf = 0
      const gap = document.querySelector("[data-skyline-view]")?.getBoundingClientRect(), h = window.innerHeight
      root.current?.style.setProperty("--seen", (gap ? Math.min(1, Math.max(0, (h - gap.top) / Math.max(1, gap.height))) : 0).toFixed(3))
      // under a full-screen banner the skyline stays down until the banner has begun to leave, so it never shows through the banner's soft foot
      const hero = document.querySelector(".hero")?.getBoundingClientRect()
      root.current?.style.setProperty("--clear", (hero ? Math.min(1, Math.max(0, (h * 0.78 - hero.bottom) / (h * 0.3))) : 1).toFixed(3))
    }
    const ask = () => { raf ||= requestAnimationFrame(light) }
    ask()
    window.addEventListener("scroll", ask, { passive: true })
    window.addEventListener("resize", ask)
    return () => { cancelAnimationFrame(raf); window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask) }
  }, [])

  useEffect(() => {
    const c = canvas.current
    const gl = c?.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" })
    if (!c || !gl) return
    const prog = gl.createProgram()!
    for (const [type, src] of [[gl.VERTEX_SHADER, "attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }"], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s)
    }
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const at = gl.getAttribLocation(prog, "p")
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    const uR = gl.getUniformLocation(prog, "uR"), uT = gl.getUniformLocation(prog, "uT"), uS = gl.getUniformLocation(prog, "uS")

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let raf = 0, last = 0, t = 20, scroll = window.scrollY / Math.max(1, window.innerHeight)
    const size = () => {
      const w = c.clientWidth, h = c.clientHeight, k = Math.min(0.6, Math.sqrt(480_000 / Math.max(1, w * h))) // cloud is soft: half size is plenty
      const cw = Math.max(2, Math.round(w * k)), ch = Math.max(2, Math.round(h * k))
      if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; gl.viewport(0, 0, cw, ch) }
      gl.uniform2f(uR, cw, ch)
    }
    const draw = (dt: number) => {
      t += dt
      scroll += (window.scrollY / Math.max(1, window.innerHeight) - scroll) * (still ? 1 : 1 - Math.exp(-dt * 3))
      gl.uniform1f(uT, t); gl.uniform1f(uS, scroll)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      c.dataset.live = "true"
    }
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (now - last < 31) return
      draw(Math.min(0.1, (now - (last || now)) / 1000))
      last = now
    }
    const wake = () => { cancelAnimationFrame(raf); last = 0; if (!document.hidden && !still) raf = requestAnimationFrame(frame) }
    const resize = () => { size(); if (still) draw(0) }
    size(); draw(0); wake()
    window.addEventListener("resize", resize)
    document.addEventListener("visibilitychange", wake)
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); document.removeEventListener("visibilitychange", wake) }
  }, [])

  const { G } = SKY
  return (
    <div ref={root} aria-hidden="true" className="site-sky">
      <canvas ref={canvas} />
      <svg viewBox="0 0 1600 300" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="sky-tower" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor="#ff7a3d" /><stop offset="0.22" stopColor="#ffd23f" /><stop offset="0.45" stopColor="#4fd08a" /><stop offset="0.68" stopColor="#4a8dff" /><stop offset="1" stopColor="#c05cf0" />
          </linearGradient>
          <linearGradient id="sky-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1030" /><stop offset="1" stopColor="#060a1c" /></linearGradient>
          <linearGradient id="sky-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.3" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
          <pattern id="sky-lattice" width="4.4" height="4.4" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><path d="M0 0H4.4M0 0V4.4" stroke="#0a0f2a" strokeWidth="1.5" /></pattern>
          <pattern id="sky-floors" width="4" height="3.2" patternUnits="userSpaceOnUse"><path d="M0 0H4" stroke="#0c1230" strokeWidth="1.5" /></pattern>
        </defs>
        {SKY.far.map(([x, y, w, h], i) => <rect key={i} x={x.toFixed(1)} y={y.toFixed(1)} width={w.toFixed(1)} height={h.toFixed(1)} fill="#1b1f48" />)}
        {/* the twin towers and their bridge */}
        {SKY.twins.map((pts, i) => <g key={i}><polygon points={pts} fill="#cdd9f5" /><polygon points={pts} fill="url(#sky-floors)" /></g>)}
        <rect x="914" y={G - 64} width="25" height="3.4" fill="#cdd9f5" />
        {/* the Canton Tower */}
        <polygon points={SKY.tower} fill="url(#sky-tower)" />
        <polygon points={SKY.tower} fill="url(#sky-lattice)" />
        <path d={`M700 ${SKY.top}V${SKY.top - 58}`} stroke="#dfe6f6" strokeWidth="1.6" />
        <circle className="site-sky-beacon" cx="700" cy={SKY.top - 59} r="2.2" fill="#ff4a3d" />
        {SKY.near.map(([x, y, w, h], i) => <rect key={i} x={x.toFixed(1)} y={y.toFixed(1)} width={w.toFixed(1)} height={h.toFixed(1)} fill="#0c1029" />)}
        {SKY.lights.map(([x, y, fill, tw], i) => <rect key={i} className={tw ? `site-sky-w${tw}` : undefined} x={x} y={y} width="2.2" height="2.6" fill={fill as string} opacity="0.8" />)}
        {/* the port: three cranes over a ship */}
        {[1040, 1092, 1144].map((x) => (
          <g key={x} stroke="#c24d31" strokeWidth="2" fill="none" strokeLinecap="round">
            <path d={`M${x - 7} ${G}V${G - 34}M${x + 7} ${G}V${G - 34}M${x - 9} ${G - 34}H${x + 9}M${x - 34} ${G - 37}H${x + 14}M${x} ${G - 37}V${G - 54}M${x} ${G - 54}L${x - 32} ${G - 37}M${x} ${G - 54}L${x + 13} ${G - 37}`} />
            <circle className="site-sky-beacon" cx={x} cy={G - 56} r="1.5" fill="#ff4a3d" stroke="none" />
          </g>
        ))}
        <rect x="0" y={G} width="1600" height={300 - G} fill="url(#sky-water)" />
        <path d={`M1012 ${G - 7}H1148L1158 ${G - 9}V${G + 3}H1018Z`} fill="#14224c" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} x={1022 + i * 13} y={G - 7 - 4 - (i % 3) * 3.4} width="11.5" height={4 + (i % 3) * 3.4} fill={["#9a3b2a", "#1f4f8f", "#c56a1e", "#2c6e52"][i % 4]} />)}
        <rect x="1128" y={G - 22} width="9" height="15" fill="#e8ebf0" />
        {/* the lights lying on the river */}
        <rect x="692" y={G} width="16" height={300 - G} fill="url(#sky-tower)" opacity="0.22" />
        <rect x="896" y={G} width="18" height={300 - G} fill="url(#sky-fade)" /><rect x="939" y={G} width="18" height={300 - G} fill="url(#sky-fade)" />
        {SKY.near.filter((_, i) => i % 3 === 0).map(([x, , w], i) => <rect key={i} x={(x + w / 2 - 1).toFixed(1)} y={G} width="2.4" height={(10 + (i % 5) * 5).toFixed(0)} fill="#ffc27a" opacity="0.2" />)}
      </svg>
    </div>
  )
}
