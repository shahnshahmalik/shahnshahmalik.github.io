// Pictures for the screens inside the rooms. The big screen shows a screenshot when data.js names one, otherwise a drawing.
import { CanvasTexture, SRGBColorSpace } from './vendor/three.module.min.js';
const O = '#ff8a24', L = '#f2f3f4', M = '#9ba0a7', D = '#2b2d30', P = '#4a4d52';
const W = 1280, H = 720, U = W / 1024, FONT = '"Schibsted Grotesk", "Segoe UI", sans-serif';

function canvas(draw) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = D; g.fillRect(0, 0, W, H); g.save(); g.scale(U, U); draw(g); g.restore();
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
}
const box = (g, x, y, w, h, c, r = 10) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const line = (g, pts, c, w = 8) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const disc = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const type = (g, s, x, y, size, c = L, weight = 700, align = 'left') => { g.fillStyle = c; g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.fillText(s, x, y); };
const bars = (g, x, y, w, h, v, hot) => v.forEach((k, i) => box(g, x + (i * w) / v.length, y + h * (1 - k), w / v.length - 14, h * k, i === hot ? O : M, 6));

const ART = {
  zones(g) {
    g.strokeStyle = L; g.lineWidth = 10; g.strokeRect(70, 60, 884, 456);
    line(g, [[400, 60], [400, 210]], L, 10); line(g, [[400, 300], [400, 516]], L, 10); line(g, [[400, 300], [640, 300]], L, 10); line(g, [[740, 300], [954, 300]], L, 10);
    g.globalAlpha = 0.85; box(g, 110, 100, 250, 180, O); g.globalAlpha = 0.45; box(g, 440, 100, 470, 160, O); g.globalAlpha = 1;
    box(g, 110, 320, 250, 156, P); box(g, 440, 340, 220, 136, P); box(g, 700, 340, 210, 136, P);
    [[110, 100], [360, 100], [110, 280], [360, 280]].forEach(([x, y]) => { box(g, x - 13, y - 13, 26, 26, L, 3); });
  },
  dashboard(g) {
    [0, 1, 2, 3].forEach((i) => { box(g, 50 + i * 236, 44, 216, 116, i ? P : O); box(g, 72 + i * 236, 70, 90, 14, i ? M : D, 6); box(g, 72 + i * 236, 104, 140, 30, i ? L : D, 6); });
    box(g, 50, 184, 570, 346, P); bars(g, 84, 220, 510, 276, [0.35, 0.5, 0.42, 0.66, 0.58, 0.8, 0.95], 6);
    box(g, 644, 184, 330, 346, P); g.lineWidth = 52; [[0, 3.6, O], [3.75, 5.1, L], [5.25, 6.13, M]].forEach(([a, b, c]) => { g.strokeStyle = c; g.beginPath(); g.arc(809, 357, 96, a - 1.57, b - 1.57); g.stroke(); });
  },
  loading(g) {
    type(g, 'Before', 60, 150, 46, M); box(g, 260, 100, 700, 74, M); type(g, 'After', 60, 300, 46); box(g, 260, 250, 420, 74, O);
    [0, 1, 2, 3, 4, 5].forEach((i) => box(g, 60 + i * 152, 400, 136, 110, i < 2 ? O : P));
  },
  live(g) {
    for (let r = 0; r < 5; r++) for (let c = 0; c < 10; c++) disc(g, 96 + c * 92, 92 + r * 76, 27, [3, 7, 12, 13, 18, 21, 26, 27, 34, 38, 41, 46].includes(r * 10 + c) ? O : P);
    line(g, [[60, 520], [180, 500], [300, 524], [420, 470], [540, 496], [660, 456], [780, 490], [964, 452]], L);
  },
  form(g) {
    box(g, 60, 44, 904, 488, P); [0, 1, 2].forEach((r) => [0, 1].forEach((c) => { box(g, 100 + c * 430, 86 + r * 118, 130, 16, M, 6); box(g, 100 + c * 430, 114 + r * 118, 394, 56, D); box(g, 120 + c * 430, 134 + r * 118, 150 + ((r + c) % 3) * 60, 16, L, 6); }));
    box(g, 100, 444, 200, 60, O); box(g, 324, 444, 160, 60, D);
  },
  versions(g) { [12, 13, 14, 15, 16, 17].forEach((v, i) => { const h = 130 + i * 68; box(g, 50 + i * 156, 540 - h, 142, h, v === 17 ? O : P); type(g, v, 121 + i * 156, 522, 66, v === 17 ? D : L, 800, 'center'); }); },
  complete(g) {
    box(g, 60, 60, 904, 210, P); type(g, 'Show installs by', 100, 150, 52); type(g, 'country', 520, 150, 52, O); box(g, 508, 104, 5, 60, L, 2);
    type(g, 'Press Tab to accept', 100, 226, 32, M, 500); [0, 1, 2].forEach((i) => { box(g, 60 + i * 308, 310, 288, 206, i ? P : O); box(g, 90 + i * 308, 344, 150, 20, i ? L : D, 6); box(g, 90 + i * 308, 384, 220, 14, i ? M : D, 6); box(g, 90 + i * 308, 412, 180, 14, i ? M : D, 6); });
  },
  table(g) {
    box(g, 50, 44, 924, 60, O); for (let r = 0; r < 7; r++) { box(g, 50, 116 + r * 60, 924, 52, P, 6); [0, 1, 2, 3].forEach((c) => box(g, 80 + c * 220, 134 + r * 60, 90 + ((r * 3 + c * 5) % 4) * 28, 15, L, 6)); disc(g, 936, 142 + r * 60, 13, r % 3 === 1 ? O : M); }
  },
  map(g) {
    g.strokeStyle = P; g.lineWidth = 26; [[0, 130, 1024, 210], [0, 440, 1024, 380], [220, 0, 300, 576], [760, 0, 690, 576]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
    [240, 165, 90].forEach((r, i) => { g.globalAlpha = 0.2 + i * 0.12; disc(g, 512, 290, r, O); }); g.globalAlpha = 1; disc(g, 512, 290, 24, L);
    [[360, 170], [640, 200], [420, 420], [690, 400], [880, 120], [130, 320]].forEach(([x, y]) => disc(g, x, y, 15, L));
  },
  trend(g) {
    [120, 240, 360, 480].forEach((y) => line(g, [[60, y], [964, y]], P, 4));
    line(g, [[60, 450], [240, 430], [420, 440], [600, 380], [780, 390], [964, 340]], M); line(g, [[60, 470], [240, 400], [420, 360], [600, 260], [780, 220], [964, 100]], O, 14); disc(g, 964, 100, 22, L);
  },
  call(g) {
    [[60, 50], [524, 50]].forEach(([x, y], i) => { box(g, x, y, 440, 380, i ? P : '#6a6e75', 18); disc(g, x + 220, y + 150, 66, i ? M : O); g.beginPath(); g.fillStyle = i ? M : O; g.arc(x + 220, y + 380, 130, Math.PI, 0); g.fill(); });
    [-1, 0, 1].forEach((i) => disc(g, 512 + i * 100, 500, 36, i === 1 ? O : P));
  },
  transfer(g) {
    [[60, L], [724, O]].forEach(([x, c]) => { box(g, x, 150, 240, 170, c, 14); box(g, x + 20, 170, 200, 130, D, 6); box(g, x - 20, 330, 280, 24, c, 8); });
    for (let i = 0; i < 6; i++) box(g, 344 + i * 60, 218, 38, 38, i < 4 ? O : P, 6); box(g, 60, 440, 904, 34, P, 17); box(g, 60, 440, 620, 34, O, 17);
  },
};
function wrap(g, s, x, y, max, size, lead, c, weight) {
  g.font = `${weight} ${size}px ${FONT}`; let row = '';
  for (const w of s.split(' ')) { if (row && g.measureText(row + ' ' + w).width > max) { type(g, row, x, y, size, c, weight); y += lead; row = w; } else row = row ? row + ' ' + w : w; }
  type(g, row, x, y, size, c, weight);
}
export const picture = (name, shot) => {
  const t = canvas(ART[name] ?? (() => {})); if (!shot) return t;
  const i = new Image(); i.onload = () => { t.image.getContext('2d').drawImage(i, 0, 0, W, H); t.needsUpdate = true; }; i.src = shot; return t;
};
export const words = (text) => canvas((g) => { g.fillStyle = L; g.fillRect(0, 0, W, H); wrap(g, text, 60, 120, 900, 62, 78, D, 650); });
export const stat = (big, note) => canvas((g) => { g.fillStyle = O; g.fillRect(0, 0, W, H); type(g, big, 512, 330, big.length > 5 ? 210 : 270, D, 800, 'center'); type(g, note, 512, 460, 64, D, 600, 'center'); });
export const list = (items) => canvas((g) => items.forEach((s, i) => { box(g, 50, 46 + i * 168, 924, 148, i ? P : O, 14); type(g, s, 90, 142 + i * 168, 72, i ? L : D, 700); }));
