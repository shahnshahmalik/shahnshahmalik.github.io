// The floor plan: lines are drawn first, then walls and furniture grow out of them.
import * as T from './vendor/three.module.min.js';
import { Batch, clamp, ease } from './kit.js';
import { GLOW, tx } from './city.js';
import { list, picture, stat, words } from './art.js';

const std = (o) => new T.MeshStandardMaterial({ roughness: 0.8, ...o });
const M = {
  wall: std({ color: '#e6e5e1' }), cap: new T.MeshStandardMaterial({ color: '#25282b', roughness: 0.9 }), oak: std({ map: tx.oak, color: '#ffffff', roughness: 0.6 }), dark: std({ color: '#2d3034', roughness: 0.5, metalness: 0.3 }), white: std({ color: '#eceae5', roughness: 0.5 }),
  grey: std({ color: '#6d7278' }), orange: std({ color: '#e97816' }), leaf: std({ color: '#5a7043' }), paper: std({ color: '#c9b9a0' }), glass: new T.MeshStandardMaterial({ color: '#bcd0dc', transparent: true, opacity: 0.25, roughness: 0.1, metalness: 0.4, depthWrite: false }),
};
const WALL = 2.1;

// Furniture. put(material, x, y, z, w, h, d) works in the piece's own space; q turns it by quarter turns.
class Room {
  constructor() { this.b = {}; this.marks = []; }
  at(x, z, q = 0) { const c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q]; return (m, a, y, b, w, h, d) => (this.b[m] ??= new Batch()).box(x + a * c + b * s, y, z - a * s + b * c, q % 2 ? d : w, h, q % 2 ? w : d); }
  mark(x, z, w, d) { this.marks.push([x, z, w, d]); }
  chair(x, z, q, m = 'grey') { const p = this.at(x, z, q); p(m, 0, 0.47, 0, 0.5, 0.09, 0.5); p(m, 0, 0.78, -0.24, 0.48, 0.5, 0.07); p('dark', 0, 0.24, 0, 0.07, 0.4, 0.07); p('dark', 0, 0.04, 0, 0.5, 0.05, 0.08); p('dark', 0, 0.04, 0, 0.08, 0.05, 0.5); }
  desk(x, z, q = 0) { const p = this.at(x, z, q); p('oak', 0, 0.74, 0, 1.7, 0.06, 0.8); for (const a of [-0.78, 0.78]) p('dark', a, 0.36, 0, 0.06, 0.72, 0.7); p('dark', 0, 1.13, -0.2, 0.86, 0.5, 0.05); p('dark', 0, 0.83, -0.2, 0.08, 0.16, 0.08); p('white', 0, 0.785, 0.14, 0.46, 0.03, 0.16); this.mark(x, z, q % 2 ? 0.8 : 1.7, q % 2 ? 1.7 : 0.8); const c = [0, 1, 0, -1][q], s = [1, 0, -1, 0][q]; this.chair(x + c * 0.75, z + s * 0.75, (q + 2) % 4); }
  table(x, z, w, d, seats) { const p = this.at(x, z); p('oak', 0, 0.74, 0, w, 0.07, d); for (const a of [-1, 1]) p('dark', (a * w) / 3, 0.36, 0, 0.12, 0.7, d * 0.6); for (let k = 0; k < seats; k++) { const a = -w / 2 + ((k + 0.5) * w) / seats; this.chair(x + a, z - d / 2 - 0.35, 0); this.chair(x + a, z + d / 2 + 0.35, 2); } p('white', w * 0.18, 0.79, 0.1, 0.34, 0.02, 0.24); p('dark', -w * 0.2, 0.79, -0.1, 0.36, 0.02, 0.26); this.mark(x, z, w, d); }
  sofa(x, z, q, m = 'orange') { const p = this.at(x, z, q); p(m, 0, 0.25, 0, 2.2, 0.32, 0.9); p(m, 0, 0.6, -0.38, 2.2, 0.55, 0.2); for (const a of [-1.05, 1.05]) p(m, a, 0.45, 0, 0.2, 0.42, 0.9); p('grey', -0.45, 0.45, 0.05, 0.85, 0.12, 0.62); p('grey', 0.45, 0.45, 0.05, 0.85, 0.12, 0.62); this.mark(x, z, q % 2 ? 0.9 : 2.2, q % 2 ? 2.2 : 0.9); }
  plant(x, z) { const p = this.at(x, z); p('white', 0, 0.25, 0, 0.46, 0.5, 0.46); for (let k = 0; k < 9; k++) { const a = k * 2.4, r = 0.1 + k * 0.026; p('leaf', Math.cos(a) * r, 0.7 + (k % 4) * 0.2, Math.sin(a) * r, 0.24, 0.32, 0.24); } this.mark(x, z, 0.46, 0.46); }
  shelf(x, z, w, q) { const p = this.at(x, z, q); p('oak', 0, 0.95, -0.17, w, 1.9, 0.05); for (let r = 0; r < 5; r++) { p('oak', 0, 0.05 + r * 0.45, 0, w, 0.04, 0.38); if (r < 4) for (let k = 0; k < w * 6; k++) if ((k * 7 + r * 5) % 9 > 1) p(['paper', 'grey', 'white', 'orange', 'dark'][(k * 3 + r) % 5], -w / 2 + 0.1 + k / 6, 0.24 + r * 0.45, 0, 0.09, 0.26 + ((k + r) % 3) * 0.04, 0.25); } this.mark(x, z, q % 2 ? 0.38 : w, q % 2 ? w : 0.38); }
  rug(x, z, w, d, m = 'grey') { this.at(x, z)(m, 0, 0.03, 0, w, 0.03, d); }
}

export class Plan {
  constructor(floor, w, d) {
    this.group = new T.Group(); this.group.position.y = 0.17; this.rooms = {}; this.floor = floor;
    const W = w - 1, D = d - 1, x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2, a = z0 + D * 0.5, b = a + 2.5, split = floor.result ? x0 + W * 0.6 : null, c0 = -4, c1 = 4;
    const R = { built: [x0, split ?? x1, z0, a], ...(floor.result && { result: [split, x1, z0, a] }), brief: [x0, c0, b, z1], tools: [c1, x1, b, z1] };
    // walls: [horizontal?, fixed, from, to, doors]
    const mid = ([p, q]) => (p + q) / 2, runs = [
      [1, a, x0, x1, floor.result ? [mid(R.built), mid(R.result)] : [x0 + W * 0.25, x0 + W * 0.75]], [1, b, x0, x1, [mid(R.brief), -2.4, mid(R.tools)]],
      [0, c0, b, z1, []], [0, c1, b, z1, []], [0, 0, b, z1, []], ...(floor.result ? [[0, split, z0, a, []]] : []) ];
    const wall = new Batch(), cap = new Batch(), glass = new Batch(), lines = [], seg = (p, q, r, s) => lines.push(p, 0, q, r, 0, s), DOOR = 1.5;
    const solid = (h, f, s, e, t = 0.2, y = WALL) => { const m = (s + e) / 2, l = e - s; h ? wall.box(m, y / 2, f, l, y, t) : wall.box(f, y / 2, m, t, y, l); h ? cap.box(m, y + 0.02, f, l, 0.05, t + 0.02) : cap.box(f, y + 0.02, m, t + 0.02, 0.05, l); for (const o of [-t / 2, t / 2]) h ? seg(s, f + o, e, f + o) : seg(f + o, s, f + o, e); };
    runs.forEach(([h, f, s, e, doors]) => { let p = s; doors.slice().sort((q, r) => q - r).forEach((m) => { solid(h, f, p, m - DOOR / 2); p = m + DOOR / 2; for (let k = 0; k < 10; k++) { const A = (k / 10) * 1.57, B = ((k + 1) / 10) * 1.57; seg(m - DOOR / 2 + Math.cos(A) * DOOR, f - Math.sin(A) * DOOR, m - DOOR / 2 + Math.cos(B) * DOOR, f - Math.sin(B) * DOOR); } seg(m - DOOR / 2, f, m - DOOR / 2, f - DOOR); }); solid(h, f, p, e); });
    for (const [h, f, s, e] of [[1, z0, x0, x1], [1, z1, x0, x1], [0, x0, z0, z1], [0, x1, z0, z1]]) { solid(h, f, s - 0.15, e + 0.15, 0.34, 0.6); const n = Math.round((e - s) / 3.4); h ? glass.box((s + e) / 2, 1.3, f, e - s, 1.4, 0.05) : glass.box(f, 1.3, (s + e) / 2, 0.05, 1.4, e - s); for (let k = 0; k <= n; k++) { const m = s + ((e - s) * k) / n; h ? wall.box(m, WALL / 2, f, 0.42, WALL, 0.42) && cap.box(m, WALL + 0.02, f, 0.44, 0.05, 0.44) : wall.box(f, WALL / 2, m, 0.42, WALL, 0.42) && cap.box(f, WALL + 0.02, m, 0.44, 0.05, 0.44); } }
    this.walls = new T.Group(); this.walls.add(wall.mesh(M.wall), cap.mesh(M.cap), glass.mesh(M.glass, false)); this.group.add(this.walls);

    const base = new T.Mesh(new T.PlaneGeometry(W, D), std({ color: '#4a4d52', roughness: 1 })); base.rotation.x = -Math.PI / 2; base.position.y = 0.012; base.receiveShadow = true; this.group.add(base);
    this.tiles = [];
    const surface = (key, [p, q, r, s], mat) => { const g = new Batch(); g.quad([0, 1, 0], [[p, 0, s], [q, 0, s], [q, 0, r], [p, 0, r]], (v) => [v[0], v[2]]); mat.transparent = true; const m = g.mesh(mat, false); m.position.y = 0.024; m.userData.room = key; this.group.add(m); this.tiles.push(m); return m; };
    surface(null, [x0, x1, a, b], std({ map: tx.concrete, color: '#a9acaf' })); surface(null, [c0, c1, b, z1], std({ map: tx.concrete, color: '#85898d' }));

    for (const key in R) {
      const [p, q, r, s] = R[key], cx = (p + q) / 2, cz = (r + s) / 2, rw = q - p, rd = s - r, f = new Room(), big = key === 'built', wide = big && !floor.result;
      const sw = big ? Math.min(7.4, rw * 0.5) : Math.min(5, rw * 0.62), sx = cx, sz = r + 0.55 + sw * 0.23, label = { brief: 'Whiteboard: the problem', built: floor.company ? 'Company website' : 'Big screen: ' + floor.name, result: 'What changed', tools: 'Tools on this project' }[key];
      if (key === 'brief') { f.rug(cx, cz + 0.9, rw * 0.72, rd * 0.55); f.table(cx, cz + 1, Math.min(4.4, rw * 0.5), 1.4, 4); f.plant(p + 0.7, s - 0.8); f.plant(q - 0.7, s - 0.8); }
      if (key === 'tools') { f.shelf(q - 0.4, cz + 0.4, rd * 0.55, 3); f.desk(cx - 1.6, cz + 1.7, 0); f.desk(cx + 1, cz + 1.7, 0); f.plant(p + 0.7, s - 0.8); }
      if (key === 'built') { const n = wide ? 5 : 3; for (let k = 0; k < n; k++) { const u = p + ((k + 0.5) * rw) / n; f.desk(u - 0.95, cz + 1.4, 0); f.desk(u + 0.95, cz + 1.4, 0); } f.plant(p + 0.8, r + 0.9); f.plant(q - 0.8, r + 0.9); f.sofa(p + 1, cz - 1.2, 1); if (wide) f.shelf(q - 0.4, cz - 1, 3, 3); }
      if (key === 'result') { f.rug(cx, cz + 0.8, rw * 0.62, rd * 0.44, 'paper'); f.sofa(cx - 1.3, cz + 2.3, 2); f.sofa(cx + 1.3, cz + 2.3, 2, 'grey'); f.at(cx, cz + 0.7)('oak', 0, 0.36, 0, 1.7, 0.07, 0.8); f.at(cx, cz + 0.7)('dark', 0, 0.17, 0, 1.2, 0.3, 0.4); f.plant(q - 0.8, s - 0.9); f.plant(p + 0.8, r + 0.9); }
      f.mark(sx, sz, sw, 0.5);
      f.marks.forEach(([x, z, mw, md]) => { const [A, B, C, E] = [x - mw / 2, x + mw / 2, z - md / 2, z + md / 2]; seg(A, C, B, C); seg(B, C, B, E); seg(B, E, A, E); seg(A, E, A, C); });
      const g = new T.Group(), inner = new T.Group(); g.position.set(cx, 0.03, cz); inner.position.set(-cx, 0, -cz); g.add(inner); for (const m in f.b) inner.add(f.b[m].mesh(M[m]));
      // a screen on a stand, leaning back so it reads from above
      const sh = (sw * 9) / 16, map = { brief: () => words(floor.brief), built: () => picture(floor.art, floor.shot), result: () => stat(floor.stat, floor.statNote), tools: () => list(floor.tools) }[key](), stand = new T.Group(); stand.position.set(sx, 0.35, sz); stand.rotation.x = -0.42;
      const face = new T.Mesh(new T.PlaneGeometry(sw, sh), new T.MeshBasicMaterial({ map, toneMapped: false })); face.position.set(0, sh / 2, 0.07); if (big) this.screen = face; const frame = new T.Mesh(new T.BoxGeometry(sw + 0.18, sh + 0.18, 0.1), M.dark); frame.position.y = sh / 2; frame.castShadow = true; stand.add(face, frame); inner.add(stand); const foot = new Batch().box(sx, 0.18, sz, sw * 0.7, 0.36, 0.5).mesh(M.dark); inner.add(foot);
      const tile = surface(key, R[key], std({ map: big || key === 'result' ? tx.oak : tx.carpet, color: big ? '#ffffff' : key === 'result' ? '#e9d8c4' : '#c3c6ca', emissive: GLOW, emissiveIntensity: 0 }));
      this.rooms[key] = { group: g, tile, hot: 0, centre: [cx, cz], size: [rw, rd], label: [cx, s - 0.5], note: [sx, sz, sh, label] };
      this.group.add(g);
    }
    // lift and stairs
    const core = new Room(), p = core.at(2, (b + z1) / 2); for (let k = 0; k < 9; k++) p('white', -0.9, 0.1 + k * 0.1, 2 - k * 0.42, 1.5, 0.2 + k * 0.2, 0.42); const l = core.at(-2, (b + z1) / 2 - 0.6); for (const u of [-0.95, 0.95]) { l('dark', u, 0.5, 0.9, 1.7, 1, 2.2); l('orange', u, 1.02, 0.9, 1.4, 0.04, 1.8); }
    core.marks.push([1.1, (b + z1) / 2 + 0.3, 1.5, 3.8], [-2.95, (b + z1) / 2 + 0.3, 1.7, 2.2], [-1.05, (b + z1) / 2 + 0.3, 1.7, 2.2]); core.marks.forEach(([x, z, mw, md]) => { const [A, B, C, E] = [x - mw / 2, x + mw / 2, z - md / 2, z + md / 2]; seg(A, C, B, C); seg(B, C, B, E); seg(B, E, A, E); seg(A, E, A, C); });
    this.core = new T.Group(); for (const m in core.b) this.core.add(core.b[m].mesh(M[m])); this.group.add(this.core);
    this.places = [['Lift', -2, (b + z1) / 2 + 0.3], ['Stairs', 1.2, (b + z1) / 2]];
    // the drawing, with a fine grid behind it
    const grid = []; for (let x = Math.ceil(x0); x <= x1; x++) grid.push(x, 0, z0, x, 0, z1); for (let z = Math.ceil(z0); z <= z1; z++) grid.push(x0, 0, z, x1, 0, z);
    const ls = (pts, color, y) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); const m = new T.LineSegments(g, new T.LineBasicMaterial({ color, transparent: true, toneMapped: false })); m.position.y = y; this.group.add(m); return m; };
    this.grid = ls(grid, '#7d828a', 0.03); this.lines = ls(lines, '#ffb066', 0.05); this.count = lines.length / 3; this.w = W; this.d = D; this.set(0);
  }
  // t runs from 0 (closed) to 1 (furnished)
  set(t) {
    this.group.visible = t > 0.08; const drawn = clamp((t - 0.16) / 0.36), up = ease((t - 0.46) / 0.34);
    this.lines.geometry.setDrawRange(0, Math.floor((this.count * drawn) / 2) * 2); this.lines.material.opacity = 1 - up * 0.8; this.grid.material.opacity = 0.6 * clamp((t - 0.1) / 0.15) * (1 - up);
    this.walls.visible = this.core.visible = up > 0.001; this.walls.scale.y = this.core.scale.y = Math.max(0.001, up);
    this.tiles.forEach((m) => { m.material.opacity = up; m.visible = up > 0.001; });
    Object.values(this.rooms).forEach((r, k) => { const q = clamp((t - 0.6 - k * 0.05) / 0.24), s = q <= 0 ? 0 : 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2; r.group.visible = s > 0.001; r.group.scale.set(Math.min(1, 0.85 + s * 0.15), Math.max(0.001, s), Math.min(1, 0.85 + s * 0.15)); });
  }
  paint() { for (const k in this.rooms) this.rooms[k].tile.material.emissiveIntensity = this.rooms[k].hot * 0.42; }
}
