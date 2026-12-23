// Shared parts: geometry batching, procedural textures, sky.
import * as T from './vendor/three.module.min.js';

let seed = 7;
export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };

// Collects boxes into one mesh. Texture coordinates follow position in metres, so patterns run on across pieces.
export class Batch {
  p = []; n = []; u = []; i = [];
  box(x, y, z, w, h, d, lids = true) {
    const X = w / 2, Y = h / 2, Z = d / 2;
    const F = [[0, 0, 1, 1, 0, 0], [0, 0, -1, -1, 0, 0], [1, 0, 0, 0, 0, -1], [-1, 0, 0, 0, 0, 1]];
    for (const [nx, , nz, rx, , rz] of F) this.quad([nx, 0, nz], [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + nx * X + rx * a * X, y + b * Y, z + nz * Z + rz * a * Z]), (q) => [nx ? q[2] : q[0], q[1]]);
    if (lids) for (const s of [1, -1]) this.quad([0, s, 0], [[-1, s], [1, s], [1, -s], [-1, -s]].map(([a, b]) => [x + a * X, y + s * Y, z + b * Z]), (q) => [q[0], q[2]]);
    return this;
  }
  quad(n, pts, uv) {
    const k = this.p.length / 3;
    for (const q of pts) { this.p.push(...q); this.n.push(...n); this.u.push(...uv(q)); }
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  mesh(mat, shadow = true) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i);
    const m = new T.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m;
  }
}

function tex(size, metres, draw, colour = true) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / metres[0], 1 / metres[1]); t.anisotropy = 8;
  if (colour) t.colorSpace = T.SRGBColorSpace; return t;
}
const grain = (g, s, amount, blotches = 60) => {
  for (let k = 0; k < blotches; k++) { const x = rnd(s), y = rnd(s), r = rnd(s * 0.04, s * 0.2), v = rnd() < 0.5 ? 0 : 255, a = rnd(0.015, 0.05);
    for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) { if (x + dx < -r || x + dx > s + r || y + dy < -r || y + dy > s + r) continue; const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); q.addColorStop(0, `rgba(${v},${v},${v},${a})`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(0, 0, s, s); } }
  const d = g.getImageData(0, 0, s, s); for (let k = 0; k < d.data.length; k += 4) { const v = (rnd() - 0.5) * amount; d.data[k] += v; d.data[k + 1] += v; d.data[k + 2] += v; } g.putImageData(d, 0, 0);
};
const fill = (g, s, c) => { g.fillStyle = c; g.fillRect(0, 0, s, s); };

export const FH = 3.6; // storey height
// One texture covers 16 bays by 16 storeys; each cell is a window with its own blinds and lights.
function windows(kind, wall) {
  return tex(1024, [24, FH * 16], (g, s) => {
    seed = 99; fill(g, s, kind === 'light' ? '#000' : wall || '#8d99a3');
    for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) {
      const x = c * 64, y = r * 64, lit = rnd() < (wall ? 0.16 : 0.3), blind = rnd() < 0.4 ? rnd(8, 34) : 0, warm = rnd(), px = wall ? 9 : 1, py = wall ? 13 : 1, w = 64 - px * 2, h = 64 - py * 2;
      if (kind === 'light') {
        if (lit) { const q = g.createLinearGradient(0, y, 0, y + 64); q.addColorStop(0, warm > 0.3 ? '#ffcf8f' : '#e6ecf2'); q.addColorStop(1, warm > 0.3 ? '#7a4a1e' : '#4d565f'); g.fillStyle = q; g.fillRect(x + px, y + py, w, h); g.fillStyle = '#fff3dc'; g.fillRect(x + px + 6, y + py + 5, w * 0.6, 3); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x + px + rnd(4, 30), y + py + h * 0.62, 16, h * 0.38); }
        if (blind) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x + px, y + py, w, Math.min(blind, h)); }
      } else {
        const v = rnd(wall ? 82 : 105, wall ? 108 : 150); g.fillStyle = `rgb(${v * 0.92},${v},${v * 1.06})`; g.fillRect(x + px, y + py, w, h);
        if (blind) { g.fillStyle = `rgba(205,203,196,${wall ? 0.28 : 0.45})`; g.fillRect(x + px, y + py, w, Math.min(blind, h)); }
        if (wall) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + px, y + py, w, 3); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + px - 2, y + py + h, w + 4, 3); }
      }
    }
  });
}
export function textures() {
  return {
    concrete: tex(512, [7, 7], (g, s) => { fill(g, s, '#c9c8c4'); grain(g, s, 18, 90); g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = 2; g.strokeRect(0, 0, s, s); }),
    stone: tex(512, [4.8, 3.6], (g, s) => { fill(g, s, '#cbc0ae'); for (let r = 0; r < 6; r++) for (let c = -1; c < 4; c++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '90,60,30' : '255,245,225'},${rnd(0.02, 0.14)})`; g.fillRect(c * 128 + (r % 2) * 64, r * 85.3, 126, 83); } grain(g, s, 16, 40); }),
    brick: tex(512, [2.4, 2.4], (g, s) => { fill(g, s, '#a79d92'); for (let r = 0; r < 32; r++) for (let c = -1; c < 10; c++) { const v = rnd(0.72, 1.12); g.fillStyle = `rgb(${142 * v},${74 * v},${54 * v})`; g.fillRect(c * 51.2 + (r % 2) * 25.6 + 1.5, r * 16 + 1.5, 48, 13); } grain(g, s, 22, 40); }),
    paving: tex(512, [6, 6], (g, s) => { fill(g, s, '#8b8c8d'); for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { g.fillStyle = `rgba(${rnd() < 0.5 ? 0 : 255},0,0,0)`; const v = rnd(128, 152); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(c * 64 + 1, r * 64 + 1, 62, 62); } grain(g, s, 14, 50); }),
    asphalt: tex(512, [16, 16], (g, s) => { fill(g, s, '#66686b'); grain(g, s, 30, 90); }),
    grass: tex(512, [12, 12], (g, s) => { fill(g, s, '#5d6b45'); grain(g, s, 40, 120); }),
    oak: tex(512, [4, 4], (g, s) => { fill(g, s, '#b08a62'); for (let c = 0; c < 16; c++) { const v = rnd(0.84, 1.1), y = rnd(s); g.fillStyle = `rgb(${176 * v},${136 * v},${96 * v})`; g.fillRect(c * 32, 0, 31, s); g.fillStyle = 'rgba(40,20,5,.5)'; g.fillRect(c * 32, y, 31, 2); for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(70,40,15,${rnd(0.04, 0.16)})`; g.fillRect(c * 32 + rnd(30), 0, 1, s); } } grain(g, s, 10, 10); }),
    carpet: tex(256, [2, 2], (g, s) => { fill(g, s, '#73777d'); grain(g, s, 46, 20); g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); }),
    glass: windows('glass'), lights: windows('light'),
    walls: ['#bdbcb8', '#aeb0b2', '#b5aea5', '#9ea2a6'].map((c) => windows('glass', c)),
  };
}

export const SKY = new T.ShaderMaterial({
  side: T.BackSide, depthWrite: false, fog: false, toneMapped: true,
  uniforms: { top: { value: new T.Color() }, low: { value: new T.Color() }, ground: { value: new T.Color() }, flatCol: { value: new T.Color() }, flatten: { value: 0 }, sun: { value: new T.Vector3() }, glow: { value: new T.Color() } },
  vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 top,low,ground,flatCol,sun,glow; uniform float flatten;
  float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
  void main(){ vec3 v=normalize(d); float y=v.y; vec3 c=mix(low,top,pow(clamp(y,0.,1.),.45));
    if(y>0.){ vec2 q=v.xz/(y+.12)*1.3; float f=n(q)*.5+n(q*2.1)*.27+n(q*4.3)*.15+n(q*9.)*.08; c=mix(c,mix(low,vec3(1.),.25)*1.05,smoothstep(.45,.8,f)*.6*smoothstep(0.,.22,y)); }
    c+=glow*(pow(max(dot(v,sun),0.),6.)*.35+pow(max(dot(v,sun),0.),90.)*2.); c=mix(c,ground,smoothstep(0.,-.06,y));
    gl_FragColor=vec4(mix(c,flatCol,flatten),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
});
