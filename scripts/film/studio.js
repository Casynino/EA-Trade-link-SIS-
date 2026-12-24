// @ts-nocheck
/* The camera room: every frame is the average of many passes. Each pass lights the set from another point of the dusk sky
   (soft shade and contact shadows), with the lens moved a hair (smooth edges), then bloom and a film curve. */
import * as THREE from "three";
import { buildSet } from "/scene.js";

const FS = "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}";
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const mat = (f, u) => new THREE.ShaderMaterial({ vertexShader: FS, fragmentShader: "varying vec2 v;" + f, uniforms: Object.fromEntries(Object.entries(u).map(([k, x]) => [k, { value: x }])), depthTest: false, depthWrite: false, toneMapped: false });

let R, set, W, H, cam, one, sum, mips, copy, down, blur, fin;
window.setup = async (w, h, shot) => {
  W = w; H = h;
  R = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: true }); R.setSize(W, H); R.setPixelRatio(1); document.body.append(R.domElement);
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace;
  set = await buildSet(h > w, shot); cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 1500);
  const pm = new THREE.PMREMGenerator(R); set.scene.environment = pm.fromScene(set.env, 0.02, 1, 1000).texture; set.scene.environmentIntensity = 0.35;
  const T = (a, b, type = THREE.HalfFloatType, o = {}) => new THREE.WebGLRenderTarget(a, b, { type, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  one = T(W, H, THREE.HalfFloatType, { samples: 0 }); sum = T(W, H, THREE.FloatType, { depthBuffer: false });
  mips = []; for (let i = 1, a = W >> 1, b = H >> 1; i < 7; i++, a >>= 1, b >>= 1) mips.push([T(a, b), T(a, b)]);
  copy = mat("uniform sampler2D a;uniform float k;void main(){gl_FragColor=min(texture2D(a,v),vec4(40.))*k;}", { a: null, k: 1 }); copy.blending = THREE.CustomBlending; copy.blendSrc = THREE.OneFactor; copy.blendDst = THREE.OneFactor; copy.blendSrcAlpha = THREE.OneFactor; copy.blendDstAlpha = THREE.OneFactor; copy.transparent = true;
  down = mat("uniform sampler2D a;uniform float th;void main(){vec4 c=texture2D(a,v);c.rgb=mix(max(c.rgb-th,0.),max(c.rgb-th,0.)*c.a,step(.0001,th));gl_FragColor=vec4(c.rgb,1.);}", { a: null, th: 0 });
  blur = mat("uniform sampler2D a;uniform vec2 s;void main(){vec4 c=texture2D(a,v)*.227;c+=(texture2D(a,v+s*1.385)+texture2D(a,v-s*1.385))*.316;c+=(texture2D(a,v+s*3.231)+texture2D(a,v-s*3.231))*.0703;gl_FragColor=c;}", { a: null, s: new THREE.Vector2() });
  fin = mat(`uniform sampler2D a,b0,b1,b2,b3,b4,b5;uniform float ev;
    vec3 srgb(vec3 c){return mix(12.92*c,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));}
    vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec4 c=texture2D(a,v);vec3 g=(texture2D(b0,v)*.3+texture2D(b1,v)*.28+texture2D(b2,v)*.24+texture2D(b3,v)*.2+texture2D(b4,v)*.15+texture2D(b5,v)*.1).rgb;
    float k=clamp(c.a,0.,1.);vec2 q=v-.5;float vg=1.-dot(q,q)*.5;vec3 t=film((c.rgb+g*.34)*ev*vg);t=mix(vec3(dot(t,vec3(.2126,.7152,.0722))),t,1.12);
    vec3 o=mix(srgb(c.rgb),srgb(t),k);float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);gl_FragColor=vec4(o+(n-.5)/255.,1.);}`, { a: null, b0: null, b1: null, b2: null, b3: null, b4: null, b5: null, ev: 1 });
  return Object.fromEntries(Object.entries(set.anchors).map(([k, a]) => { const c = set[shot](0); cam.fov = c.fov; cam.position.copy(c.pos); cam.lookAt(c.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); const p = new THREE.Vector3(a.x, a.mark, 0).project(cam); const q = new THREE.Vector3(a.x + a.w / 2, a.mark + a.h / 2, 0).project(cam); return [k, { x: (p.x + 1) / 2, y: (1 - p.y) / 2, w: (q.x - p.x), h: (q.y - p.y) }]; }));
};
const draw = (m, t) => { quad.material = m; R.setRenderTarget(t); R.render(qs, qc); };
const hal = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
window.frame = async ({ shot, t, n = 32, ev = 1.25, loop = 0 }) => {
  const still = true, view = (x) => set[shot](x);
  const blurT = still ? 0.00035 : 0.0075; // shutter: how far the world moves while one frame is open
  R.setRenderTarget(sum); R.setClearColor(0, 0); R.clear();
  set.place(t, shot);
  for (let i = 0; i < n; i++) {
    const s = blurT * (i / n - 0.5), q = still ? view(t + s) : view(Math.min(1, Math.max(0, t + s * (t > 0.97 || t < 0.02 ? 0 : 1))));
    cam.fov = q.fov; cam.position.copy(q.pos); cam.lookAt(q.look); cam.setViewOffset(W, H, hal(i + 1, 2) - 0.5, hal(i + 1, 3) - 0.5, W, H); cam.updateProjectionMatrix();
    const u = hal(i + 1, 5), a = hal(i + 1, 7) * Math.PI * 2, y = Math.sqrt(1 - u * 0.96), r = Math.sqrt(1 - y * y); // a point on the sky dome
    const d = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), west = Math.max(0, d.dot(new THREE.Vector3(-0.5, 0.1, 0.85)));
    set.key.position.copy(d).multiplyScalar(90).add(set.key.target.position);
    set.key.color.setRGB(0.46 + west * 0.5, 0.6 + west * 0.1, 1.0 - west * 0.3); set.key.intensity = 0.72;
    R.setClearColor(0, 1); R.setRenderTarget(one); R.clear(); R.render(set.scene, cam);
    R.autoClear = false; copy.uniforms.a.value = one.texture; copy.uniforms.k.value = 1 / n; draw(copy, sum); R.autoClear = true;
  }
  let src = sum.texture;
  mips.forEach(([a, b], i) => { down.uniforms.a.value = src; down.uniforms.th.value = i ? 0 : 0.9; draw(down, a); blur.uniforms.a.value = a.texture; blur.uniforms.s.value.set(1 / a.width, 0); draw(blur, b); blur.uniforms.a.value = b.texture; blur.uniforms.s.value.set(0, 1 / a.height); draw(blur, a); src = a.texture; fin.uniforms["b" + i].value = a.texture; });
  fin.uniforms.a.value = sum.texture; fin.uniforms.ev.value = ev; draw(fin, null);
  const blob = await new Promise((r) => R.domElement.toBlob(r, "image/jpeg", 0.96));
  await fetch("/frame", { method: "POST", body: blob });
  return blob.size;
};
