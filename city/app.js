import * as T from './vendor/three.module.min.js';
import { BUILDINGS, ROOMS, siteName } from './data.js?v=2';
import { SKY, clamp, ease, mix } from './kit.js';
import { Building, night, streets } from './city.js';
import { Plan } from './plan.js';

const $ = (s) => document.querySelector(s), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const visit = (f) => { const a = el('a', 'visit', f.action ?? `Open ${siteName(f.site)}`); a.href = f.site; a.target = '_blank'; a.rel = 'noopener'; return a; };
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Routes: #appcarry, #appcarry-upgrade, #appcarry-upgrade-result
const routes = new Map([['', {}]]);
BUILDINGS.forEach((b, bi) => { routes.set(b.id, { b: bi }); b.floors.forEach((f, fi) => { const id = `${b.id}-${f.id}`; routes.set(id, { b: bi, f: fi }); roomsOf(f).forEach((r) => routes.set(`${id}-${r}`, { b: bi, f: fi, r })); }); });
function roomsOf(f) { return Object.keys(ROOMS).filter((k) => k !== 'result' || f.result); }
const idOf = ({ b, f, r }) => (b === undefined ? '' : [BUILDINGS[b].id, f !== undefined && BUILDINGS[b].floors[f].id, r].filter(Boolean).join('-'));
const go = (v) => { const id = idOf(v); if (id === location.hash.slice(1)) return; if (id) location.hash = id; else { history.pushState(null, '', location.pathname + location.search); route(); } };

// The plain text version always exists, for search, screen readers and devices without 3D
$('#text').append(...BUILDINGS.map((b) => { const s = el('section'); s.append(el('h2', '', b.name), el('p', 'meta', `${b.role}. ${b.where}. ${b.dates}.`), el('p', '', b.about)); b.floors.forEach((f) => { s.append(el('h3', '', f.name)); const d = el('dl'); roomsOf(f).forEach((r) => d.append(el('dt', '', ROOMS[r]), el('dd', '', r === 'tools' ? f.tools.join(', ') : f[r]))); s.append(d); if (f.site) s.append(visit(f)); }); return s; }));
$('#open-text').onclick = () => $('#plain').showModal();
$('#close-text').onclick = () => $('#plain').close();

function start() {
  const stage = $('#stage'), layer = $('#labels'), panel = $('#panel');
  const gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false; gl.toneMapping = T.ACESFilmicToneMapping; stage.prepend(gl.domElement);
  let ratio = Math.min(devicePixelRatio, 2);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 1, 1600), sky = new T.Mesh(new T.SphereGeometry(900, 48, 24), SKY); scene.add(sky);
  scene.fog = new T.Fog('#888', 200, 700);
  const sun = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#fff', '#555', 1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.25; scene.add(sun, sun.target, hemi);

  const drive = streets(scene, BUILDINGS.map((b) => ({ x: b.at[0], z: b.at[1] })));
  const towers = BUILDINGS.map((d) => { const t = new Building(d); scene.add(t.group); return t; }); drive(0);

  // Light: late afternoon, or dusk in dark mode
  const sunDir = new T.Vector3(), flat = new T.Color(), fogBase = new T.Color(), pm = new T.PMREMGenerator(gl); let env;
  function light() {
    const forced = document.documentElement.dataset.theme, dark = forced ? forced === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches, u = SKY.uniforms;
    sunDir.set(...(dark ? [-0.8, 0.3, 0.52] : [-0.62, 0.55, 0.56])).normalize(); u.sun.value.copy(sunDir);
    u.top.value.set(dark ? '#23282f' : '#7d8894'); u.low.value.set(dark ? '#46474b' : '#cfd1d2'); u.ground.value.set(dark ? '#26282b' : '#8b8b8a'); u.glow.value.set(dark ? '#8a4418' : '#ffb870'); fogBase.set(dark ? '#46474b' : '#cfd1d2'); flat.set(dark ? '#232527' : '#4a4d52'); u.flatCol.value.copy(flat);
    sun.color.set(dark ? '#ffbd92' : '#fff0dc'); sun.intensity = dark ? 1.9 : 3.3; hemi.color.set(dark ? '#7f8b9a' : '#dfe6ee'); hemi.groundColor.set(dark ? '#3a3735' : '#8a8178'); hemi.intensity = dark ? 1.5 : 0.75; gl.toneMappingExposure = dark ? 1 : 0.92; night.forEach((m) => { m.emissiveIntensity = (dark ? 1.5 : 0.36) * (m.userData.far ? (dark ? 0.22 : 0.55) : 1); });
    u.flatten.value = 0; const s = new T.Scene(); s.add(new T.Mesh(new T.SphereGeometry(100, 48, 24), SKY)); env?.dispose(); env = pm.fromScene(s, 0.01); scene.environment = env.texture; scene.environmentIntensity = dark ? 0.6 : 0.7; u.ground.value.copy(fogBase); dirty = 3;
  }

  // Labels -----------------------------------------------------------------
  const v3 = new T.Vector3(), labels = [];
  function label(kind, title, sub, target, pos, show) {
    const e = el('button', `label ${kind}`); e.type = 'button'; e.append(el('b', '', title)); if (sub) e.append(el('span', '', sub)); if (!target) { e.disabled = true; } else { e.onclick = () => go(target); e.onfocus = () => { hover = target; }; e.onblur = () => { hover = null; }; e.onpointerenter = () => { hover = target; }; e.onpointerleave = () => { hover = null; }; }
    layer.append(e); const l = { e, kind, pos, show, target, a: 0, w: 0, h: 0 }; labels.push(l); return l;
  }
  towers.forEach((t, b) => {
    label('tower', t.data.name, t.data.dates, { b }, (p) => p.set(t.group.position.x, t.top() + 5, t.group.position.z), (v) => v.b === undefined);
    t.floors.forEach((f, k) => label('floor', f.data.name, '', { b, f: k }, (p) => { // the corner of the building furthest right on screen
      let best = -Infinity, bx = 0, bz = 0; for (const x of [-1, 1]) for (const z of [-1, 1]) { const X = t.group.position.x + (x * t.w) / 2, Z = t.group.position.z + (z * t.d) / 2; p.set(X, t.floorY(k), Z).project(cam); if (p.x > best) { best = p.x; bx = X; bz = Z; } }
      if (compact()) { bx = t.group.position.x; bz = t.group.position.z + t.d / 2; } p.set(bx, t.group.position.y + t.floorY(k) + 1.8, bz); }, (v) => v.b === b && v.f === undefined));
  });
  function furnish(b, k) {
    const t = towers[b], f = t.floors[k]; if (f.plan) return f.plan;
    f.plan = new Plan(f.data, t.w, t.d); f.group.add(f.plan.group);
    const at = (p, x, y, z) => p.set(t.group.position.x + x, t.group.position.y + f.group.position.y + y, t.group.position.z + z), here = (v) => v.b === b && v.f === k && f.open > 0.86;
    for (const r in f.plan.rooms) { const m = f.plan.rooms[r]; label('room', ROOMS[r], '', { b, f: k, r }, (p) => at(p, m.label[0], 0.4, m.label[1]), (v) => here(v) && !v.r); const [x, z, h, s] = m.note; label('note', s, '', null, (p) => at(p, x, h + 0.9, z - 1), (v) => here(v) && v.r === r); }
    if (f.data.site) { const e = visit(f.data), [x, z] = f.plan.rooms.built.note; e.classList.add('label'); layer.append(e); f.plan.link = e; labels.push({ e, kind: 'visit', pos: (p) => at(p, x, 0.1, z + 0.9), show: (v) => here(v) && (!v.r || v.r === 'built'), target: null, a: 0, w: 0, h: 0 }); }
    f.plan.places.forEach(([s, x, z]) => label('place', s, '', null, (p) => at(p, x, 1, z), (v) => here(v) && !v.r && !compact()));
    return f.plan;
  }

  // Views ------------------------------------------------------------------
  let W = 1, H = 1, view = {}, hover = null, dirty = 3, tween = null, drag = null, turn = 0, tilt = 0, zoom = 1, px = 0, py = 0, sx = 0, sy = 0, last = 0, slow = 0;
  const narrow = () => W < 760, short = () => !narrow() && H < 520, compact = () => narrow() || short(), pose = { x: 0, y: 40, z: -30, r: 900, th: -0.5, ph: 0.3, ox: 0, oy: 0, flat: 0, box: 190 };
  function aim(v) {
    const side = narrow() ? 0 : Math.min(400, W * 0.36), sheet = narrow() ? H * (v.f !== undefined ? 0.42 : 0.36) : 0, vf = Math.tan((cam.fov * Math.PI) / 360);
    const fit = (w, h, panel = true) => { const aw = W - (panel ? side : 0), ah = H - (panel ? sheet : 0) - 90; return Math.max((w / 2 / vf) * (H / aw), (h / 2 / vf) * (H / ah)); };
    if (v.b === undefined) return { x: 0, y: !narrow() ? 58 : W > 520 ? 66 : 44, z: -36, r: fit(narrow() ? 178 : 215, narrow() ? 232 : short() ? 205 : 196, false), th: 0.42, ph: 0.31, ox: 0, oy: narrow() ? -clamp((800 - H) * 0.6, 0, 100) : short() ? -42 : 0, flat: 0, box: 190 };
    const t = towers[v.b], g = t.group.position, s = t.data;
    if (v.f === undefined) return { x: g.x, y: g.y + t.floorY(0, 1) + (t.n * 7 - 3.4) / 2, z: g.z, r: fit(compact() ? 38 : 84, t.n * 7 + 15), th: s.az, ph: 0.2, ox: side / 2 + (compact() ? 0 : 95), oy: sheet / 2, flat: 0, box: 60 };
    const y = g.y + t.floorY(v.f, 1);
    if (!v.r) return { x: g.x, y, z: g.z + 0.6, r: fit(t.w + 8, t.d + 5), th: s.az * 0.35, ph: 0.98, ox: side / 2, oy: narrow() ? sheet / 2 - 26 : short() ? -20 : -14, flat: 1, box: 24 };
    const m = furnish(v.b, v.f).rooms[v.r];
    if (v.r === 'built') { const [mx, mz, mh] = m.note; return { x: g.x + mx, y: y + mh / 2 + 0.3, z: g.z + mz, r: fit(mh * 2.2, mh * 1.75), th: s.az * 0.2, ph: 0.42, ox: side / 2, oy: narrow() ? sheet / 2 - 20 : 0, flat: 1, box: 24 }; } // close enough to read the big screen
    return { x: g.x + m.centre[0], y: y + 1, z: g.z + m.centre[1] - 0.6, r: fit(m.size[0] + 1.5, m.size[1] + 1), th: s.az * 0.2, ph: 0.72, ox: side / 2, oy: sheet / 2, flat: 1, box: 24 };
  }
  const parts = () => towers.flatMap((t) => [[t, 'spread'], ...t.floors.map((f) => [f, 'open'])]);
  function move(v, instant) {
    const before = view; view = v; if (v.f !== undefined) furnish(v.b, v.f); turn = tilt = 0; zoom = 1; hover = null;
    const to = aim(v), goal = (o, k) => (v.b === undefined ? 0 : k === 'spread' ? +(o === towers[v.b]) : +(v.f !== undefined && o === towers[v.b].floors[v.f]));
    const from = { ...pose }; to.th = from.th + Math.atan2(Math.sin(to.th - from.th), Math.cos(to.th - from.th));
    const jobs = parts().map(([o, k]) => ({ o, k, a: o[k], z: goal(o, k) })).filter((j) => j.a !== j.z), building = jobs.length > 0;
    const long = before.b !== v.b && before.b !== undefined && v.b !== undefined ? 2.6 : building && v.f !== undefined ? 2.8 : building ? 2.1 : 1.2;
    tween = { from, to, jobs, t: 0, d: instant || calm.matches ? 0.001 : long }; describe(); document.title = [v.f !== undefined && BUILDINGS[v.b].floors[v.f].name, v.b !== undefined && BUILDINGS[v.b].name, 'Shahnshah'].filter(Boolean).join(', ');
  }
  function advance(dt) {
    if (!tween) return; tween.t = Math.min(1, tween.t + dt / tween.d); const e = ease(tween.t), { from, to } = tween;
    for (const k in to) pose[k] = k === 'r' || k === 'box' ? Math.exp(mix(Math.log(from[k]), Math.log(to[k]), e)) : mix(from[k], to[k], e);
    tween.jobs.forEach((j) => { j.o[j.k] = j.k === 'spread' ? mix(j.a, j.z, ease(tween.t * 1.25)) : mix(j.a, j.z, tween.t); }); if (tween.jobs.length) dirty = 2;
    if (tween.t === 1) { tween = null; dirty = 2; }
  }

  // Panel and breadcrumb ---------------------------------------------------
  function describe() {
    const { b, f, r } = view, d = BUILDINGS[b], fl = d?.floors[f]; document.body.dataset.level = b === undefined ? 'city' : f === undefined ? 'building' : 'floor';
    const crumbs = $('#crumbs'); crumbs.textContent = ''; [['City', {}], d && [d.name, { b }], fl && [fl.name, { b, f }], r && [ROOMS[r], view]].filter(Boolean).forEach(([s, to], i, all) => { const e = el('button', '', s); e.type = 'button'; if (i === all.length - 1) e.setAttribute('aria-current', 'page'); else e.onclick = () => go(to); crumbs.append(e); });
    panel.textContent = ''; panel.hidden = !d; if (!d) return; const body = el('div', 'body');
    if (!fl) { body.append(el('h2', '', d.name), el('p', 'meta', d.role), el('p', 'meta', `${d.where}. ${d.dates}.`), el('p', '', d.about), el('h3', '', 'Choose a floor')); const list = el('div', 'list'); d.floors.map((q, k) => [q, k]).reverse().forEach(([q, k]) => { const e = el('button', '', q.name); e.type = 'button'; hint(e, { b, f: k }); list.append(e); }); body.append(list); }
    else {
      body.append(el('p', 'meta', d.name), el('h2', '', fl.name)); const list = el('div', 'rooms'); roomsOf(fl).forEach((k) => { const e = el('button'); e.type = 'button'; if (k === r) e.setAttribute('aria-pressed', 'true'); e.append(el('b', '', ROOMS[k]), el('span', '', k === 'tools' ? fl.tools.join(', ') : fl[k])); hint(e, k === r ? { b, f } : { b, f, r: k }); list.append(e); }); body.append(list);
      if (d.nda) body.append(el('p', 'meta', 'This work is under NDA, so the big screen shows the company’s public website.'));
      if (fl.site) body.append(visit(fl));
      if (d.floors.length > 1) { const nav = el('div', 'nav'); [[f - 1, 'Floor below'], [f + 1, 'Floor above']].forEach(([k, s]) => { const e = el('button', '', s); e.type = 'button'; e.disabled = !d.floors[k]; e.onclick = () => go({ b, f: k }); nav.append(e); }); body.append(nav); }
    }
    panel.append(body); panel.scrollTop = 0; if (r) panel.querySelector('[aria-pressed]')?.scrollIntoView({ block: 'nearest' });
  }
  function hint(e, to) { e.onclick = () => go(to); e.onpointerenter = e.onfocus = () => { hover = to; }; e.onpointerleave = e.onblur = () => { hover = null; }; }

  // Pointer ----------------------------------------------------------------
  const ray = new T.Raycaster(), mouse = new T.Vector2();
  function pick(x, y) {
    const q = stage.getBoundingClientRect(); mouse.set(((x - q.left) / W) * 2 - 1, 1 - ((y - q.top) / H) * 2); ray.setFromCamera(mouse, cam); if (tween) return null;
    if (view.b === undefined) { const h = ray.intersectObjects(towers.map((t) => t.hit), false)[0]; return h && { b: towers.indexOf(h.object.userData.building) }; }
    const t = towers[view.b]; if (view.f === undefined) { const h = ray.intersectObjects(t.floors.map((f) => f.hit), false)[0]; return h && { b: view.b, f: h.object.userData.floor }; }
    const plan = t.floors[view.f].plan, rooms = Object.entries(plan.rooms); if (view.r === 'built' && plan.link && ray.intersectObject(plan.screen, false)[0]) return { open: plan.link };
    const h = ray.intersectObjects(rooms.map(([, m]) => m.tile), false)[0]; return h && { b: view.b, f: view.f, r: h.object.userData.room };
  }
  const cv = gl.domElement;
  const touches = new Map(); let gap = 0; // two fingers zoom
  const spread = () => { const [a, b] = touches.values(); return Math.hypot(a.x - b.x, a.y - b.y); };
  cv.onpointerdown = (e) => { touches.set(e.pointerId, e); cv.setPointerCapture(e.pointerId); if (touches.size === 2) { gap = spread(); drag = null; return; } drag = { x: e.clientX, y: e.clientY, turn, tilt, moved: false }; };
  cv.onpointermove = (e) => {
    if (touches.has(e.pointerId)) touches.set(e.pointerId, e);
    if (touches.size === 2) { const g = spread(); zoom = clamp((zoom * gap) / g, 0.6, 1.3); gap = g; return; }
    if (e.pointerType === 'mouse') { px = (e.clientX / W) * 2 - 1; py = (e.clientY / H) * 2 - 1; }
    if (drag) { const a = e.clientX - drag.x, b = e.clientY - drag.y; if (Math.hypot(a, b) > 6) drag.moved = true; if (drag.moved) { const lim = view.b === undefined ? 1.1 : 0.7; turn = clamp(drag.turn - a * 0.005, -lim, lim); tilt = clamp(drag.tilt + b * 0.004, -0.22, 0.42); hover = null; } return; }
    if (e.pointerType === 'mouse') { hover = pick(e.clientX, e.clientY) || null; cv.style.cursor = hover ? 'pointer' : 'grab'; }
  };
  cv.onpointerup = (e) => { touches.delete(e.pointerId); const d = drag; drag = null; if (!d || d.moved) return; const h = pick(e.clientX, e.clientY); if (h?.open) h.open.click(); else if (h) go(h.r && h.r === view.r ? { b: h.b, f: h.f } : h); };
  cv.onpointercancel = (e) => { touches.delete(e.pointerId); drag = null; }; cv.onpointerleave = () => { if (!drag) hover = null; };
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom = clamp(zoom * Math.exp(e.deltaY * 0.0008), 0.6, 1.3); }, { passive: false });
  const up = () => go(view.r ? { b: view.b, f: view.f } : view.f !== undefined ? { b: view.b } : {}); $('#back').onclick = up;
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('#plain').open && view.b !== undefined) up(); });

  // Frame ------------------------------------------------------------------
  const same = (a, b) => a && b && a.b === b.b && a.f === b.f && a.r === b.r;
  function place(dt) {
    sx += (px - sx) * Math.min(1, dt * 3); sy += (py - sy) * Math.min(1, dt * 3); const quiet = calm.matches ? 0 : 1, sway = quiet * (view.b === undefined ? 0.05 : 0.03);
    const th = pose.th + turn - sx * sway, ph = clamp(pose.ph + tilt + sy * sway * 0.6, 0.06, 1.45), r = pose.r * zoom;
    cam.position.set(pose.x + r * Math.cos(ph) * Math.sin(th), Math.max(3, pose.y + r * Math.sin(ph)), pose.z + r * Math.cos(ph) * Math.cos(th)); cam.near = Math.max(0.5, r * 0.02); cam.far = 1900; cam.lookAt(pose.x, pose.y, pose.z); cam.setViewOffset(W, H, pose.ox, pose.oy, W, H); cam.updateMatrixWorld(); sky.position.copy(cam.position);
    scene.fog.color.copy(fogBase).lerp(flat, pose.flat); scene.fog.near = mix(r + 60, r + 18, pose.flat); scene.fog.far = mix(r + 400, r + 62, pose.flat); SKY.uniforms.flatten.value = pose.flat;
    const s = sun.shadow.camera, q = pose.box; sun.target.position.set(pose.x, pose.flat > 0.5 ? pose.y : Math.max(20, pose.y * 0.8), pose.z); sun.position.copy(sun.target.position).addScaledVector(sunDir, 320); if (s.right !== q) { s.left = s.bottom = -q; s.right = s.top = q; s.near = 20; s.far = 700; s.updateProjectionMatrix(); dirty = Math.max(dirty, 1); }
  }
  function tags(dt) {
    const placed = [];
    labels.slice().reverse().forEach((l) => { // nearest buildings first, so labels behind them move out of the way
      const want = l.show(view) && (!tween || tween.t > 0.72), k = Math.min(1, dt * (want ? 6 : 14)); l.a = calm.matches ? +want : l.a + (want - l.a) * k; const on = l.a > 0.02; if (on !== l.on) { l.on = on; l.e.hidden = !on; } if (!on) return;
      if (!l.w || l.size !== W) { l.w = l.e.offsetWidth; l.h = l.e.offsetHeight; l.size = W; } l.pos(v3); v3.project(cam); let x = ((v3.x + 1) / 2) * W, y = ((1 - v3.y) / 2) * H, stem = 0;
      if (l.kind === 'floor' && !compact()) { x += 56; y -= l.h / 2; } else { x -= l.w / 2; y -= l.kind === 'tower' ? l.h + 16 : l.h / 2; }
      x = clamp(x, 8, W - l.w - 8);
      if (l.kind === 'tower') { const y0 = y; for (let n = 0; n < 3; n++) for (const o of placed) if (x < o.x + o.w + 6 && x + l.w + 6 > o.x && y < o.y + o.h + 6 && y + l.h + 6 > o.y) y = o.y - l.h - 6; stem = y0 - y; placed.push({ x, y, w: l.w, h: l.h }); }
      l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; l.e.style.opacity = l.a; l.e.style.setProperty('--stem', `${(stem + 14).toFixed(0)}px`); l.e.classList.toggle('hot', !!same(hover, l.target)); l.e.style.pointerEvents = want ? 'auto' : 'none';
    });
  }
  function heat(dt) {
    const k = Math.min(1, dt * 10), to = (o, on) => { o.hot += (on - o.hot) * k; };
    towers.forEach((t, b) => { to(t, +(view.b === undefined && hover?.b === b)); t.floors.forEach((f, q) => { to(f, +(view.b === b && view.f === undefined && hover?.f === q)); if (f.plan) { for (const r in f.plan.rooms) to(f.plan.rooms[r], +(view.f === q && hover?.r === r && view.r !== r)); f.plan.paint(); if (f.open !== f.was) f.plan.set((f.was = f.open)); } }); t.pose(); });
  }
  function frame(now) {
    requestAnimationFrame(frame); const gap = (now - last) / 1000; last = now; if (document.hidden) return; const dt = Math.min(0.05, Math.max(0, gap));
    if (gap < 0.5 && ratio > 1) { slow += gap > 0.03 ? 1 : -0.5; if (slow > 40) { ratio = Math.max(1, ratio * 0.75); gl.setPixelRatio(ratio); slow = 0; } if (slow < 0) slow = 0; } // lower the resolution on slower machines
    advance(dt); if (!calm.matches && pose.flat < 0.9) drive(dt); heat(dt); place(dt); if (dirty > 0) { gl.shadowMap.needsUpdate = true; dirty--; } gl.render(scene, cam); tags(dt);
  }
  function size() { W = stage.clientWidth; H = stage.clientHeight; gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); if (tween) tween.to = { ...aim(view), th: tween.to.th }; else if (last) Object.assign(pose, aim(view)); }
  route = () => { const v = routes.get(location.hash.slice(1)) || {}; if (idOf(v) !== idOf(view)) move(v); };
  addEventListener('hashchange', () => route()); addEventListener('popstate', () => route());
  new ResizeObserver(size).observe(stage); size(); light(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', light); new MutationObserver(light).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  move(routes.get(location.hash.slice(1)) || {}); tween.d = calm.matches ? 0.001 : 3; labels.forEach((l) => { l.on = true; });
  requestAnimationFrame((n) => { last = n; frame(n); document.body.classList.add('ready'); });
}
let route = () => {};
try { await document.fonts?.load('700 40px "Schibsted Grotesk"').catch(() => {}); start(); } catch (e) { console.error(e); document.body.classList.add('no3d'); $('#plain').show(); }
