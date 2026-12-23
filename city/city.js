// Streets, background blocks and the main buildings.
import * as T from './vendor/three.module.min.js';
import { Batch, FH, clamp, ease, mix, rnd, textures } from './kit.js';

const PITCH = 66, BLOCK = 50, SPREAD = 3.4;
export const tx = textures();
const std = (o) => new T.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...o });
export const night = []; // materials whose glow depends on the theme

const STYLES = {
  fins:      { w: 30, d: 24, pitch: 1.5, pier: 0.16, out: 0.62, span: 0.42, spanOut: 0.12, frame: { color: '#b9bec4', metalness: 0.75, roughness: 0.34 }, trim: { color: '#4c5157', metalness: 0.6, roughness: 0.4 }, glass: '#9fb0bd', top: 0.8, mast: true },
  grid:      { w: 30, d: 24, pitch: 5, pier: 1, out: 0.85, span: 0.95, spanOut: 0.7, mull: 1.25, frame: { map: tx.concrete, color: '#d6d3cd' }, trim: { color: '#2c2f33', metalness: 0.5, roughness: 0.5 }, glass: '#8796a2', top: 0.7 },
  bands:     { w: 32, d: 22, pitch: 8, pier: 0.4, out: 0.1, span: 1.35, spanOut: 0.45, mull: 1.6, frame: { color: '#4d5359', metalness: 0.65, roughness: 0.36 }, trim: { color: '#23262a', metalness: 0.5, roughness: 0.5 }, glass: '#a9b4bc' },
  balconies: { w: 28, d: 22, pitch: 4.67, pier: 1.7, out: 0.4, span: 1, spanOut: 0.36, mull: 1.5, frame: { map: tx.stone, color: '#f1e6d2' }, trim: { color: '#6f655a', roughness: 0.7 }, glass: '#93a1a8', balcony: true, top: 0.72 },
  brick:     { w: 30, d: 22, pitch: 3.75, pier: 1.45, out: 0.4, span: 1.15, spanOut: 0.3, mull: 0.95, frame: { map: tx.brick, color: '#ffffff' }, trim: { map: tx.concrete, color: '#cfc8ba' }, glass: '#7f8d97', sills: true },
  workshop:  { w: 34, d: 24, pitch: 5.67, pier: 0.9, out: 0.35, span: 0.8, spanOut: 0.25, mull: 0.95, frame: { map: tx.brick, color: '#d8c3b4' }, trim: { color: '#2e3236', metalness: 0.5, roughness: 0.5 }, glass: '#93a2ac', saw: true },
};

// Runs fn once per side of a rectangle; put() places a box by its distance along that side.
function sides(w, d, fn) {
  [[0, 1, w], [0, -1, w], [1, 0, d], [-1, 0, d]].forEach(([nx, nz, len]) => fn(len, (b, u, y, out, sw, sh, sd) =>
    (nx ? b.box(nx * (w / 2 + out), y, u, sd, sh, sw) : b.box(u, y, nz * (d / 2 + out), sw, sh, sd)), nz === 1));
}

function facade(s, w, d, y0, n, first) {
  const frame = new Batch(), trim = new Batch(), glass = new Batch(), H = n * FH;
  glass.box(0, y0 + H / 2, 0, w - 0.3, H, d - 0.3, false); frame.box(0, y0 + H - 0.12, 0, w - 0.4, 0.2, d - 0.4);
  sides(w, d, (len, put, front) => {
    const bays = Math.round(len / s.pitch), step = len / bays;
    for (let k = 0; k <= bays; k++) put(frame, -len / 2 + k * step, y0 + H / 2, s.out / 2 - 0.1, s.pier, H, s.out + 0.2);
    if (s.mull) { const m = Math.round(len / s.mull); for (let k = 1; k < m; k++) put(trim, -len / 2 + (k * len) / m, y0 + H / 2, -0.05, 0.09, H, 0.22); }
    for (let f = 0; f < n; f++) {
      const y = y0 + f * FH;
      put(frame, 0, y + s.span / 2 - 0.2, s.spanOut / 2 - 0.1, len + s.spanOut * 2, s.span, s.spanOut + 0.2);
      if (s.mull) put(trim, 0, y + FH * 0.72, -0.05, len, 0.07, 0.2);
      if (s.sills) for (let k = 0; k < bays; k++) put(trim, -len / 2 + (k + 0.5) * step, y + s.span - 0.12, 0.3, step - s.pier + 0.3, 0.16, 0.5);
      if (s.balcony && (front || len > 25)) for (let k = 0; k < bays; k++) if ((k + (first + f) * 2) % 3) {
        const u = -len / 2 + (k + 0.5) * step; put(frame, u, y, 1.05, step - 0.5, 0.22, 1.7);
        put(trim, u, y + 1.1, 1.86, step - 0.5, 0.07, 0.07); for (let q = 0; q <= 8; q++) put(trim, u - (step - 0.6) / 2 + (q * (step - 0.6)) / 8, y + 0.58, 1.86, 0.045, 1, 0.045);
      }
    }
  });
  return { frame, trim, glass };
}

function crown(s, b, w, d, y) {
  sides(w, d, (len, put) => put(b.frame, 0, y + 0.6, 0.1, len + 0.7, 1.6, 0.5));
  if (s.saw) { for (let k = 0; k < 4; k++) { const x = -w / 2 + (k + 0.5) * (w / 4); for (let q = 0; q < 8; q++) b.trim.box(x - w / 8 + (q + 0.5) * (w / 32), y + 0.2 + (7 - q) * 0.21, 0, w / 32 + 0.02, 0.4 + (7 - q) * 0.42, d - 1.4); b.glass.box(x - w / 8 + 0.02, y + 1.9, 0, 0.1, 2.6, d - 2.4); } return; }
  b.frame.box(0, y + 0.1, 0, w - 0.4, 0.3, d - 0.4); b.trim.box(-w * 0.12, y + 1.9, 0, w * 0.42, 3.4, d * 0.44);
  for (let k = 0; k < 4; k++) { b.trim.box(w * 0.26, y + 0.9, -d * 0.3 + k * d * 0.2, 3, 1.5, 2); b.frame.box(w * 0.26, y + 1.75, -d * 0.3 + k * d * 0.2, 2, 0.2, 1.4); }
  if (s.mast) { b.frame.box(-w * 0.12, y + 9, 0, 0.35, 14, 0.35); b.frame.box(-w * 0.12, y + 14, 0, 0.16, 14, 0.16); }
}

function section(s, parts, fades) {
  const g = new T.Group(), mats = [std(s.frame), std(s.trim), new T.MeshStandardMaterial({ map: tx.glass, color: s.glass, metalness: 0.86, roughness: 0.16, emissive: '#ffffff', emissiveMap: tx.lights, envMapIntensity: 1.25 })];
  night.push(mats[2]); if (fades) mats.forEach((m) => { m.transparent = true; });
  g.add(parts.frame.mesh(mats[0]), parts.trim.mesh(mats[1]), parts.glass.mesh(mats[2]));
  g.userData.fade = (o) => { g.visible = o > 0.01; mats.forEach((m) => { m.opacity = o; m.depthWrite = o > 0.5; }); g.children.forEach((c) => { c.castShadow = o > 0.6; }); };
  return g;
}

const slabMat = std({ map: tx.concrete, color: '#a4a5a6' });
export const GLOW = new T.Color('#ff8a24');

export class Building {
  constructor(data) {
    const s = STYLES[data.style], n = data.floors.length, total = Math.max(n + 1, Math.round((data.months * 2) / 3));
    Object.assign(this, { data, s, w: s.w, d: s.d, n, total, height: total * FH });
    this.first = total < 8 ? 1 : Math.max(2, Math.round((total - n) * 0.56));
    this.group = new T.Group(); this.group.position.set(data.at[0], 0.4, data.at[1]);
    // below, one section for each project floor, then everything above
    const low = facade(s, s.w, s.d, 0, this.first, 0); this.lobby(low);
    this.low = section(s, low); this.group.add(this.low);
    this.floors = data.floors.map((f, k) => {
      const g = new T.Group(), skin = section(s, facade(s, s.w, s.d, 0, 1, this.first + k), true), slab = new T.Mesh(new T.BoxGeometry(s.w - 0.2, 0.36, s.d - 0.2), slabMat);
      slab.position.y = -0.02; slab.receiveShadow = slab.castShadow = true; g.add(skin, slab); this.group.add(g);
      const glow = this.outline(s.w + s.out * 2 + 0.5, FH, s.d + s.out * 2 + 0.5); glow.position.y = FH / 2; g.add(glow);
      const hit = new T.Mesh(new T.BoxGeometry(s.w + 2, FH + 1, s.d + 2), new T.MeshBasicMaterial({ visible: false })); hit.position.y = FH / 2; hit.userData = { building: this, floor: k }; g.add(hit);
      return { data: f, group: g, skin, slab, glow, hit, open: 0, hot: 0 };
    });
    const y1 = this.first + n, rest = total - y1, step = s.top && rest > 7 ? Math.round(rest * 0.45) : 0, up = facade(s, s.w, s.d, 0, Math.max(0, rest - step), y1);
    if (step) { const y = (rest - step) * FH, tw = s.w * s.top, td = s.d * s.top, more = facade(s, tw, td, y, step, total - step); crownless(up.frame, s, y); for (const k in up) merge(up[k], more[k]); crown(s, up, tw, td, rest * FH); } else crown(s, up, s.w, s.d, rest * FH);
    this.up = section(s, up, true); this.group.add(this.up);
    const roof = new T.Mesh(new T.BoxGeometry(s.w - 0.2, 0.36, s.d - 0.2), slabMat); this.up.add(roof);
    this.glow = this.outline(s.w + 3, this.height + 2, s.d + 3); this.glow.position.y = this.height / 2; this.group.add(this.glow);
    this.hit = new T.Mesh(new T.BoxGeometry(s.w + 2, this.height, s.d + 2), new T.MeshBasicMaterial({ visible: false })); this.hit.position.y = this.height / 2; this.hit.userData = { building: this }; this.group.add(this.hit);
    this.spread = 0; this.hot = 0; this.pose();
  }
  lobby(b) {
    const { w, d } = this.s; b.trim.box(0, 3.5, d / 2 + 2, 9, 0.35, 4.4); [-4, 4].forEach((x) => b.trim.box(x, 1.7, d / 2 + 3.8, 0.25, 3.4, 0.25));
    b.trim.box(0, 1.5, d / 2 + 0.7, 4.4, 3, 0.3); b.frame.box(0, 0.1, 0, w + 3, 0.5, d + 3); b.frame.box(0, 0.05, d / 2 + 3, 10, 0.3, 4);
  }
  outline(w, h, d) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0, depthWrite: false }));
    const e = new Batch(), t = 0.22; for (const x of [-1, 1]) for (const z of [-1, 1]) e.box((x * w) / 2, 0, (z * d) / 2, t, h, t); for (const y of [-1, 1]) for (const k of [-1, 1]) { e.box(0, (y * h) / 2, (k * d) / 2, w, t, t); e.box((k * w) / 2, (y * h) / 2, 0, t, t, d); }
    m.add(e.mesh(new T.MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0 }), false)); m.userData.set = (v) => { m.visible = v > 0.01; m.material.opacity = v * 0.16; m.children[0].material.opacity = v; }; m.userData.set(0); return m;
  }
  floorY(k, spread = this.spread) { return (this.first + k) * FH + k * SPREAD * spread + spread * 1.2; }
  // Places every part from two numbers: how far the floors are spread, and how open each floor is.
  pose() {
    const lift = (k) => this.floors.reduce((m, f, j) => (j < k ? Math.max(m, f.open) : m), 0);
    const rise = (o) => ease(o / 0.62) * 46, fade = (o) => 1 - clamp((o - 0.12) / 0.36);
    this.floors.forEach((f, k) => {
      const above = lift(k); f.group.position.y = this.floorY(k) + rise(above); f.group.visible = fade(above) > 0.01; f.slab.visible = fade(above) > 0.4;
      f.skin.userData.fade(Math.min(fade(above), 1 - clamp((f.open - 0.1) / 0.35))); f.glow.userData.set(f.hot * (1 - clamp(f.open * 4)));
    });
    const above = lift(this.n); this.up.position.y = this.floorY(this.n) + rise(above); this.up.userData.fade(fade(above));
    this.glow.userData.set(this.hot);
  }
  top(k = this.n) { return this.group.position.y + this.floorY(k) + (k === this.n ? (this.total - this.first - this.n) * FH : 0); }
}
const crownless = (b, s, y) => b.box(0, y + 0.1, 0, s.w - 0.4, 0.3, s.d - 0.4) && sides(s.w, s.d, (len, put) => put(b, 0, y + 0.5, 0.1, len + 0.6, 1.3, 0.4));
const merge = (a, b) => { const k = a.p.length / 3; a.p.push(...b.p); a.n.push(...b.n); a.u.push(...b.u); a.i.push(...b.i.map((v) => v + k)); };

// Streets -----------------------------------------------------------------
export function streets(scene, taken) {
  const isMain = (x, z) => taken.some((t) => t.x === x && t.z === z);
  const ground = new Batch().box(0, -0.5, 0, 1500, 1, 1500).mesh(std({ map: tx.asphalt, color: '#a9abae', roughness: 0.95 }), false); scene.add(ground);
  const pave = new Batch(), lawn = new Batch(), paint = new Batch(), lamp = new Batch(), bulb = new Batch(), walls = tx.walls.map(() => new Batch()), roofs = new Batch(), trees = [];
  const R = 5;
  for (let i = -R; i <= R; i++) for (let j = -R; j <= 3; j++) {
    const x = i * PITCH, z = j * PITCH, main = isMain(x, z), near = Math.abs(i) < 3 && j < 3; seed(i, j);
    pave.box(x, 0.2, z, BLOCK, 0.4, BLOCK);
    if (near) {
      for (let q = -5; q <= 5; q++) { paint.box(x + PITCH / 2, 0.02, z + q * 5, 0.16, 0.04, 2.6); paint.box(x + q * 5, 0.02, z + PITCH / 2, 2.6, 0.04, 0.16); }
      for (let q = -4; q <= 4; q++) { paint.box(x + PITCH / 2 + q * 1.5, 0.02, z + 27.2, 0.7, 0.04, 3); paint.box(x + 27.2, 0.02, z + PITCH / 2 + q * 1.5, 3, 0.04, 0.7); }
      for (const [a, b] of [[-23.6, -12], [-23.6, 12], [23.6, -12], [23.6, 12]]) { lamp.box(x + a, 3.6, z + b, 0.16, 7, 0.16); lamp.box(x + a + Math.sign(a) * 0.9, 7, z + b, 2, 0.12, 0.16); bulb.box(x + a + Math.sign(a) * 1.6, 6.9, z + b, 0.7, 0.1, 0.3); }
    }
    const park = !main && ((j > 0 && rnd() < 0.55) || rnd() < 0.08 || (i === 0 && j === 1));
    if (main || park) for (const a of park ? [0] : [-1, 1]) lawn.box(x + a * 20.5, 0.42, z + (park ? 0 : -2), park ? 42 : 6, 0.12, park ? 42 : 34);
    if (main) { for (let q = 0; q < 6; q++) for (const a of [-1, 1]) trees.push([x + a * 20.5, z - 17 + q * 6, rnd(0.75, 1.05)]); for (const q of [-17, -11, 11, 17]) trees.push([x + q, z + 21.5, rnd(0.7, 0.95)]); continue; }
    if (park) { for (let q = 0; q < 26; q++) trees.push([x + rnd(-19, 19), z + rnd(-19, 19), rnd(0.8, 1.4)]); continue; }
    const far = Math.hypot(i, j), cap = j > 0 ? 14 : far < 2.3 ? 46 : 74, parts = rnd() < 0.4 ? [[0, 0, 40, 38]] : [[-11.5, 0, 20, rnd(30, 42)], [11.5, rnd(-4, 4), 20, rnd(24, 40)]];
    for (const [a, b, w, d] of parts) {
      const h = Math.round(rnd(cap * 0.3, cap) / FH) * FH, k = Math.floor(rnd(4)); walls[k].box(x + a, h / 2 + 0.4, z + b, w, h, d);
      roofs.box(x + a, h + 0.7, z + b, w + 0.5, 0.8, d + 0.5); roofs.box(x + a + rnd(-4, 4), h + 2.2, z + b + rnd(-6, 6), rnd(5, 9), 3, rnd(5, 9)); for (let q = 0; q < 4; q++) roofs.box(x + a + rnd(-7, 7), h + 1.7, z + b + rnd(-10, 10), 2, 1.6, 1.6);
    }
  }
  scene.add(pave.mesh(std({ map: tx.paving, color: '#f2f3f4' })), lawn.mesh(std({ map: tx.grass })), paint.mesh(std({ color: '#d9d9d6' }), false), lamp.mesh(std({ color: '#3a3d41', metalness: 0.5 })), roofs.mesh(std({ map: tx.concrete, color: '#b4b6b8' })));
  const bulbs = new T.MeshStandardMaterial({ color: '#fff2dd', emissive: '#ffb45e' }); night.push(bulbs); scene.add(bulb.mesh(bulbs, false));
  walls.forEach((b, k) => { const m = std({ map: tx.walls[k], emissive: '#ffffff', emissiveMap: tx.lights, roughness: 0.75 }); m.userData.far = true; night.push(m); if (b.p.length) scene.add(b.mesh(m)); });
  // trees: a trunk and three clumps of leaves
  const O = new T.Object3D(), leaf = new T.IcosahedronGeometry(1, 2), pos = leaf.attributes.position;
  for (let k = 0; k < pos.count; k++) { const a = pos.getX(k), b = pos.getY(k), c = pos.getZ(k), v = 1 + 0.16 * Math.sin(a * 7 + b * 5) * Math.cos(c * 6 - b * 4); pos.setXYZ(k, a * v, b * v, c * v); } leaf.computeVertexNormals();
  const crowns = new T.InstancedMesh(leaf, std({ color: '#ffffff', roughness: 1 }), trees.length * 3), trunks = new T.InstancedMesh(new T.CylinderGeometry(0.13, 0.2, 3, 6), std({ color: '#5b4a3c' }), trees.length), col = new T.Color();
  trees.forEach(([x, z, s], k) => { O.rotation.set(0, 0, 0); O.position.set(x, 1.8, z); O.scale.set(s, s, s); O.updateMatrix(); trunks.setMatrixAt(k, O.matrix);
    [[0, 4.6, 0, 1.75], [0.9, 3.9, 0.5, 1.25], [-0.8, 4, -0.5, 1.3]].forEach(([a, b, c, r], q) => { O.position.set(x + a * s, b * s + 0.3, z + c * s); O.rotation.y = rnd(6); O.scale.setScalar(r * s); O.updateMatrix(); crowns.setMatrixAt(k * 3 + q, O.matrix); crowns.setColorAt(k * 3 + q, col.setHSL(rnd(0.2, 0.27), rnd(0.2, 0.32), rnd(0.22, 0.33))); }); });
  crowns.castShadow = crowns.receiveShadow = trunks.castShadow = true; scene.add(crowns, trunks);
  // cars
  const N = 70, body = new Batch().box(0, 0.62, 0, 1.85, 0.62, 4.4).box(0, 0.35, 0, 1.7, 0.4, 3.9), cab = new Batch().box(0, 1.2, -0.2, 1.6, 0.62, 2.3), lit = new Batch().box(-0.6, 0.68, 2.2, 0.36, 0.16, 0.08).box(0.6, 0.68, 2.2, 0.36, 0.16, 0.08), rear = new Batch().box(-0.6, 0.72, -2.2, 0.4, 0.14, 0.08).box(0.6, 0.72, -2.2, 0.4, 0.14, 0.08);
  const kit = [[body, std({ color: '#ffffff', metalness: 0.4, roughness: 0.35 })], [cab, std({ color: '#1d2126', metalness: 0.7, roughness: 0.2 })], [lit, new T.MeshBasicMaterial({ color: '#fff4dc' })], [rear, new T.MeshBasicMaterial({ color: '#e0321c' })]].map(([b, m]) => { const mesh = new T.InstancedMesh(b.mesh(m).geometry, m, N); mesh.frustumCulled = false; scene.add(mesh); return mesh; });
  const paints = ['#e9e9e7', '#2c2f33', '#8f959b', '#ff8a24', '#5a636c', '#d8d9da'];
  const cars = Array.from({ length: N }, (_, k) => { kit[0].setColorAt(k, col.set(paints[Math.floor(rnd(paints.length))])); return { across: rnd() < 0.5, line: (Math.floor(rnd(6)) - 3.5) * PITCH, dir: rnd() < 0.5 ? 1 : -1, at: rnd(-300, 300), v: rnd(6, 11) }; });
  return (dt) => {
    cars.forEach((c, k) => { c.at += c.v * dt; if (c.at > 300) c.at -= 600; const lane = c.line + (c.across ? 1 : -1) * c.dir * 2.6, s = c.at * c.dir; O.scale.setScalar(1); O.position.set(c.across ? s : lane, 0, c.across ? lane : s); O.rotation.set(0, c.across ? (c.dir * Math.PI) / 2 : c.dir > 0 ? 0 : Math.PI, 0); O.updateMatrix(); kit.forEach((m) => m.setMatrixAt(k, O.matrix)); });
    kit.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  };
}
const seed = (i, j) => { for (let k = 0; k < ((i + 9) * 7 + (j + 9) * 13) % 11; k++) rnd(); };
