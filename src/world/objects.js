// The library of giant objects. Each one is about 11 units tall and stands on y = 0, facing +z.
// To add one: write it here, add its name and tags in src/lib/objects.ts, then run scripts/render-stills.mjs.
import * as THREE from 'three';
import { Kit, letter } from './kit.js';

export const PALETTES = [
  { a: '#1B4BA0', b: '#FFC815', c: '#FFF4D6' }, { a: '#E5482D', b: '#FFF4D6', c: '#FFC815' },
  { a: '#1E8A7A', b: '#FFC815', c: '#FFF4D6' }, { a: '#F08A24', b: '#1B4BA0', c: '#FFF4D6' },
  { a: '#D9527A', b: '#FFF4D6', c: '#FFC815' }, { a: '#2F9BD6', b: '#E5482D', c: '#FFF4D6' },
];
const INK = '#15181C', SCREEN = '#22303C', GREEN = '#38E08A', STEEL = '#C9CFD2';
const TAU = Math.PI * 2;
const gearShape = (r, teeth) => {
  const s = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const at = (k, q) => { const t = ((i + k) / teeth) * TAU; return [Math.cos(t) * q, Math.sin(t) * q]; };
    s[i ? 'lineTo' : 'moveTo'](...at(0, r)); s.lineTo(...at(0.12, r * 1.2)); s.lineTo(...at(0.42, r * 1.2)); s.lineTo(...at(0.54, r));
  }
  s.closePath();
  s.holes.push(new THREE.Path().absarc(0, 0, r * 0.34, 0, TAU, true));
  return s;
};
const roundRect = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };

// k: shapes that stand still. part(kit => ..., [x, y, z], (group, time) => ...): a piece that moves.
const LIB = {
  robot(k, { a, b, c }, part) {
    k.box(5.4, 4.6, 3.8, a, { p: [0, 4.3, 0], round: 0.7 }).box(3.2, 1.9, 0.3, c, { p: [0, 4.7, 1.9] })
      .box(1.5, 2, 1.8, INK, { p: [-1.4, 1, 0] }).box(1.5, 2, 1.8, INK, { p: [1.4, 1, 0] });
    [-0.9, 0, 0.9].forEach((x, i) => k.cyl(0.28, 0.28, 0.3, [GREEN, b, '#E5482D'][i], { p: [x, 4.7, 2.05], r: [Math.PI / 2, 0, 0], to: 'glow' }));
    part((h) => { h.box(4.6, 3.4, 3.6, b, { p: [0, 1.7, 0], round: 0.8 }).box(3.6, 1.7, 0.3, SCREEN, { p: [0, 1.8, 1.75], round: 0.14 }).cyl(0.12, 0.12, 1.3, INK, { p: [0, 3.9, 0] }).ball(0.42, '#E5482D', { p: [0, 4.7, 0], to: 'glow' }); [-0.85, 0.85].forEach((x) => h.ball(0.42, GREEN, { p: [x, 1.85, 1.85], s: [1, 1, 0.5], to: 'glow' })); }, [0, 6.8, 0], (g, t) => { g.rotation.y = Math.sin(t * 0.8) * 0.3; });
    [-1, 1].forEach((d) => part((h) => h.box(1.2, 3.8, 1.3, a, { p: [d * 0.6, -1.6, 0], round: 0.5 }).ball(0.85, b, { p: [d * 0.6, -3.6, 0] }), [d * 2.9, 6, 0], (g, t) => { g.rotation.z = d > 0 ? 2.5 + Math.sin(t * 3) * 0.25 : -0.12; }));
  },
  wordtiles(k, { a, b, c }) {
    const tile = (ch, x, y, s, col, rz) => { k.box(s, s, 1.6, col, { p: [x, y, 0], r: [0, 0, rz], round: 0.4 }); const f = letter(ch, s * 0.74, s * 0.74, INK, col); f.position.set(x, y, 0.83); f.rotation.z = rz; return f; };
    return [tile('A', -2.4, 2.1, 4.1, b, 0), tile('अ', 2.2, 2.1, 4.1, c, 0), tile('?', -0.6, 6, 3.7, a === '#1B4BA0' ? '#F08A24' : '#8FC6E8', 0.06), tile('{ }', 1, 9.4, 3.1, b, -0.12)];
  },
  blocks(k, { a, b, c }, part) {
    const brick = (kk, w, x, y, col) => { kk.box(w, 2.3, 3.8, col, { p: [x, y, 0], round: 0.2 }); for (let i = 0; i < w / 1.9 - 0.4; i++) [-0.95, 0.95].forEach((z) => kk.cyl(0.55, 0.55, 0.5, col, { p: [x - w / 2 + 0.95 + i * 1.9, y + 1.35, z] })); };
    brick(k, 7.6, 0, 1.15, a); brick(k, 3.8, -1.9, 3.45, b); brick(k, 3.8, 1.9, 3.45, '#E5482D'); brick(k, 5.7, -0.4, 5.75, c);
    part((h) => brick(h, 3.8, 0, 0, a === '#1E8A7A' ? '#F08A24' : '#1E8A7A'), [0.4, 8.4, 0], (g, t) => { g.position.y = 8.55 + Math.max(0, Math.sin(t * 1.4)) * 1.4; });
  },
  database(k, { a, b, c }) {
    [0, 1, 2].forEach((i) => { k.cyl(3.5, 3.5, 2.7, [a, b, a][i], { p: [0, 1.6 + i * 3.15, 0], seg: 40 }).cyl(3.6, 3.6, 0.3, c, { p: [0, 3 + i * 3.15, 0], seg: 40 }); [0, 1, 2].forEach((j) => k.ball(0.26, j === i ? '#E5482D' : GREEN, { p: [Math.sin(-0.35 + j * 0.3) * 3.5, 1.6 + i * 3.15, Math.cos(-0.35 + j * 0.3) * 3.5], to: 'glow' })); });
    k.cyl(2.7, 2.7, 0.3, '#E8DCB4', { p: [0, 9.4, 0], seg: 40 });
  },
  browser(k, { a, b, c }, part) {
    k.box(10.4, 7.8, 1.2, INK, { p: [0, 5.6, 0], round: 0.5 }).box(9.7, 5.7, 0.2, c, { p: [0, 4.95, 0.62], round: 0.08 }).box(9.7, 1.1, 0.2, a, { p: [0, 8.55, 0.62], round: 0.08 })
      .box(4.2, 2.6, 0.24, b, { p: [-2.3, 5.9, 0.72], round: 0.1 }).box(2.6, 1.7, 2.2, INK, { p: [0, 0.8, 0] });
    [0, 1, 2].forEach((i) => k.ball(0.24, ['#E5482D', '#FFC815', GREEN][i], { p: [-4.2 + i * 0.75, 8.55, 0.8], to: 'glow' }).box([3.6, 3, 3.4][i], 0.42, 0.2, '#6E6A5C', { p: [2.4, 6.8 - i * 0.95, 0.74], round: 0.08 }));
    [0, 1].forEach((i) => k.box(8.8 - i * 2, 0.4, 0.2, '#B9AE8A', { p: [-i, 3.8 - i * 0.85, 0.74], round: 0.08 }));
    part((h) => h.slab([[0, 0], [0, -2.6], [0.65, -2], [1.05, -2.9], [1.5, -2.7], [1.1, -1.85], [1.9, -1.8]], 0.4, '#FFFFFF').slab([[-0.2, 0.35], [-0.2, -3.1], [0.6, -2.4], [0.95, -3.3], [1.85, -2.9], [1.45, -2.1], [2.4, -2.05]], 0.25, INK, { p: [0, 0, -0.2] }), [2, 5, 1.5], (g, t) => { g.position.x = 1.6 + Math.sin(t) * 0.9; g.position.y = 4.8 + Math.cos(t * 1.3) * 0.5; });
  },
  terminal(k, { a, b, c }, part) {
    k.box(9.6, 7.4, 1.6, a, { p: [0, 6, 0], round: 0.6 }).box(8.4, 6.1, 0.2, SCREEN, { p: [0, 6.05, 0.8], round: 0.08 }).box(2, 2, 1.4, INK, { p: [0, 1.7, 0] }).box(6, 0.7, 3.4, a, { p: [0, 0.4, 0.4] });
    k.slab([[0, 0], [1.1, 0.9], [0, 1.8], [0, 1.2], [0.4, 0.9], [0, 0.6]], 0.15, GREEN, { p: [-3.6, 6.2, 1], bevel: 0.02, to: 'glow' });
    [[2.6, 8.4, b], [4, 7.6, c], [3.2, 4.6, c], [2, 3.9, b]].forEach(([w, y, col], i) => k.box(w, 0.36, 0.16, col, { p: [-3.6 + w / 2 + (i === 1 ? 0.5 : 0), y, 0.95], round: 0.05, to: 'glow' }));
    part((h) => h.box(1.3, 0.34, 0.16, GREEN, { round: 0.05, to: 'glow' }), [-1.4, 6.3, 0.98], (g, t) => { g.visible = t % 1 < 0.6; });
  },
  cloud(k, { a, b }, part) {
    part((h) => [[0, 0, 0, 3], [-2.9, -0.7, 0, 2.2], [2.9, -0.6, 0, 2.3], [-1.3, 1.5, -0.2, 2.2], [1.6, 1.6, 0, 2]].forEach(([x, y, z, r]) => h.ball(r, '#FFFFFF', { p: [x, y, z], s: [1, 0.92, 0.8] })), [0, 8, 0], (g, t) => { g.position.y = 8 + Math.sin(t * 1.1) * 0.3; });
    [-2.4, 0, 2.4].forEach((x, i) => { k.box(1.9, 2.6, 2, i === 1 ? b : a, { p: [x, 1.3, 0] }).cyl(0.1, 0.1, 3.4, INK, { p: [x, 4.2, 0] }).box(1, 0.24, 0.1, GREEN, { p: [x, 1.8, 1.05], to: 'glow', round: 0.03 }); });
  },
  lock(k, { a, b }, part) {
    k.box(7, 6, 2.8, b === '#FFF4D6' ? '#FFC815' : b, { p: [0, 3, 0], round: 0.8 }).cyl(0.95, 0.95, 0.4, INK, { p: [0, 3.7, 1.35], r: [Math.PI / 2, 0, 0] }).box(0.8, 2, 0.4, INK, { p: [0, 2.5, 1.35], round: 0.1 });
    part((h) => h.ring(2.2, 0.62, STEEL, { arc: Math.PI, p: [0, 2.3, 0] }).cyl(0.62, 0.62, 2.6, STEEL, { p: [-2.2, 1.1, 0] }).cyl(0.62, 0.62, 2.6, STEEL, { p: [2.2, 1.1, 0] }), [0, 5.8, 0], (g, t) => { g.position.y = 5.8 + Math.max(0, Math.sin(t * 0.9)) * 0.9; });
    k.ring(0.9, 0.26, a, { p: [5, 1.2, 1], r: [0, 0.4, 0] }).box(0.45, 3.2, 0.45, a, { p: [5, 3.6, 1] }).box(1, 0.4, 0.4, a, { p: [5.4, 4.9, 1] }).box(0.8, 0.4, 0.4, a, { p: [5.3, 4.1, 1] });
  },
  phone(k, { a, b, c }, part) {
    k.box(6, 11, 1.1, INK, { p: [0, 5.5, 0], round: 0.55 }).box(5.2, 9.6, 0.2, c, { p: [0, 5.5, 0.55], round: 0.09 }).box(5.2, 1.7, 0.2, a, { p: [0, 9.4, 0.62], round: 0.08 });
    [0, 1, 2].forEach((i) => k.box(4.4, 1.5, 0.3, [b === c ? '#FFC815' : b, '#8FC6E8', '#E8DCB4'][i], { p: [0, 7.4 - i * 1.9, 0.68], round: 0.12 }));
    k.box(1.6, 0.2, 0.2, INK, { p: [0, 1.1, 0.66], round: 0.05 });
    part((h) => h.box(3.2, 2, 0.6, '#E5482D', { round: 0.29 }).slab([[-0.4, 0], [0.4, 0], [-0.5, -0.9]], 0.4, '#E5482D', { p: [-0.6, -0.8, 0] }).box(1.8, 0.24, 0.1, '#FFFFFF', { p: [0, 0.3, 0.34], round: 0.03 }).box(1.2, 0.24, 0.1, '#FFFFFF', { p: [-0.3, -0.25, 0.34], round: 0.03 }), [3.2, 9, 1.3], (g, t) => { g.scale.setScalar(1 + Math.sin(t * 2.4) * 0.05); });
  },
  chart(k, { a, b, c }, part) {
    k.box(10, 0.7, 3, INK, { p: [0, 0.35, 0] });
    [2.6, 4.4, 3.6, 6.4].forEach((h, i) => k.box(1.7, h, 1.9, [a, b, c, '#E5482D'][i], { p: [-3.6 + i * 2.4, 0.7 + h / 2, 0], round: 0.15 }));
    const pts = [[-3.6, 5], [-1.2, 6.8], [1.2, 6.1], [3.6, 9.4]];
    pts.forEach(([x, y], i) => { k.ball(0.5, INK, { p: [x, y, 0] }); if (i) { const [px, py] = pts[i - 1], l = Math.hypot(x - px, y - py); k.cyl(0.16, 0.16, l, INK, { p: [(x + px) / 2, (y + py) / 2, 0], r: [0, 0, Math.atan2(y - py, x - px) - Math.PI / 2] }); } });
    part((h) => h.slab([[-0.9, 0], [0.9, 0], [0, 1.5]], 0.5, '#1E8A7A'), [3.6, 10.2, 0], (g, t) => { g.position.y = 10.2 + Math.abs(Math.sin(t * 1.6)) * 0.5; });
  },
  gears(k, { a, b }, part) {
    k.box(9, 0.8, 3, INK, { p: [0, 0.4, 0] }).cyl(0.35, 0.35, 5, INK, { p: [-1.6, 2.8, -0.9] }).cyl(0.35, 0.35, 8, INK, { p: [2.5, 4, -0.9] });
    part((h) => h.slab(gearShape(3.1, 12), 1.1, a).cyl(0.6, 0.6, 1.8, INK, { r: [Math.PI / 2, 0, 0] }), [-1.6, 4.6, 0], (g, t) => { g.rotation.z = t * 0.4; });
    part((h) => h.slab(gearShape(2.05, 8), 1.1, b === '#FFF4D6' ? '#FFC815' : b).cyl(0.45, 0.45, 1.8, INK, { r: [Math.PI / 2, 0, 0] }), [2.7, 8.35, 0], (g, t) => { g.rotation.z = -t * 0.6 + 0.2; });
  },
  book(k, { a, b, c }, part) {
    k.box(8.4, 1.8, 6, a, { p: [0, 0.9, 0], round: 0.25 }).box(8, 1.3, 5.7, '#FFFFFF', { p: [0.3, 0.9, 0.3], round: 0.05 }).box(7.6, 1.6, 5.4, '#E5482D', { p: [0.2, 2.6, 0], r: [0, 0.2, 0], round: 0.25 });
    [-1, 1].forEach((d) => { k.box(5, 6.6, 0.5, b, { p: [d * 2.3, 6.9, -0.4], r: [-0.12, -d * 0.38, 0] }).box(4.5, 6, 0.8, '#FFFDF4', { p: [d * 2.2, 6.95, 0], r: [-0.12, -d * 0.38, 0], round: 0.12 }); [0, 1, 2, 3].forEach((i) => k.box(3.2 - (i % 2) * 0.7, 0.26, 0.1, i || d > 0 ? '#8d8872' : a, { p: [d * 2.2, 8.7 - i * 1.05, 0.7 - i * 0.12], r: [-0.12, -d * 0.38, 0], round: 0.03 })); });
    part((h) => h.box(0.8, 3.2, 0.2, c === b ? '#E5482D' : c, { round: 0.05, p: [0, -1.6, 0] }), [0.1, 9.9, 0.6], (g, t) => { g.rotation.z = Math.sin(t * 1.4) * 0.08; });
  },
  puzzle(k, { a, b, c }, part) {
    const piece = (h, col, x, y) => h.box(3.9, 3.9, 1.4, col, { p: [x, y, 0], round: 0.22 });
    piece(k, a, -2.05, 2.05); piece(k, b, 2.05, 2.05); piece(k, c === b ? '#8FC6E8' : c, -2.05, 6.15);
    k.cyl(0.8, 0.8, 1.44, a, { p: [0.35, 2.05, 0], r: [Math.PI / 2, 0, 0] }).cyl(0.8, 0.8, 1.44, a, { p: [-2.05, 4.45, 0], r: [Math.PI / 2, 0, 0] });
    part((h) => { piece(h, '#E5482D', 0, 0); h.cyl(0.8, 0.8, 1.42, '#E5482D', { p: [-2.3, 0, 0], r: [Math.PI / 2, 0, 0] }).cyl(0.8, 0.8, 1.42, '#E5482D', { p: [0, -2.3, 0], r: [Math.PI / 2, 0, 0] }); }, [3.6, 8, 0], (g, t) => { const u = Math.sin(t * 0.9) * 0.5 + 0.5; g.position.set(2.05 + u * 1.5, 6.15 + u * 1.7, 0); g.rotation.z = -u * 0.22; });
  },
  gameboard(k, { a, b, c }, part) {
    k.box(10, 10, 1, b === '#FFF4D6' ? '#FFC815' : b, { p: [0, 5.4, 0], round: 0.4 });
    for (const q of [-1.55, 1.55]) k.box(0.36, 8.6, 0.4, INK, { p: [q, 5.4, 0.5], round: 0.1 }).box(8.6, 0.36, 0.4, INK, { p: [0, 5.4 + q, 0.5], round: 0.1 });
    const X = (h, x, y) => [-1, 1].forEach((d) => h.box(2.5, 0.62, 0.5, a, { p: [x, y, 0.7], r: [0, 0, d * Math.PI / 4], round: 0.2 }));
    const O = (h, x, y) => h.ring(0.85, 0.3, a === '#E5482D' ? '#1B4BA0' : '#E5482D', { p: [x, y, 0.75] });
    X(k, -3.05, 8.4); X(k, 0, 5.4); O(k, 0, 8.4); O(k, -3.05, 2.4); O(k, 3.05, 5.4);
    part((h) => X(h, 0, 0), [3.05, 2.4, 0], (g, t) => { const u = Math.max(0, Math.sin(t * 1.2)); g.position.z = u * 2.2; g.rotation.z = u * 0.35; });
    k.box(1.4, 1.4, 3.4, INK, { p: [-3, 0.5, 0] }).box(1.4, 1.4, 3.4, INK, { p: [3, 0.5, 0] });
  },
  rocket(k, { a, b, c }, part) {
    k.cyl(3, 3.4, 0.8, INK, { p: [0, 0.4, 0] }).box(0.7, 9, 0.7, '#8d8872', { p: [-3.4, 4.6, -0.8] });
    [3, 5.4, 7.8].forEach((y) => k.box(1.8, 0.35, 0.5, '#8d8872', { p: [-2.5, y, -0.7], round: 0.08 }));
    part((h) => {
      const body = new THREE.LatheGeometry([[0, 0], [1.3, 0], [1.75, 1.4], [1.85, 3.4], [1.6, 5.6], [1.05, 7.2]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
      const nose = new THREE.LatheGeometry([[1.05, 7.2], [0.6, 8.2], [0, 8.9]].map(([x, y]) => new THREE.Vector2(x, y)), 28);
      h.add(body, '#FFFDF4').add(nose, a).cyl(0.95, 0.95, 0.4, b, { p: [0, 4.9, 1.6], r: [Math.PI / 2, 0, 0] }).cyl(0.65, 0.65, 0.5, SCREEN, { p: [0, 4.9, 1.65], r: [Math.PI / 2, 0, 0] }).cyl(1.87, 1.87, 0.5, a, { p: [0, 2.7, 0], seg: 28 });
      [0, 1, 2].forEach((i) => { const t = (i / 3) * TAU + 0.5; h.slab([[1.3, 0.2], [3.2, -1.2], [3.2, 0.6], [1.6, 3]], 0.3, a, { r: [0, t, 0] }); });
      h.cyl(0.7, 0.15, 1.3, c, { p: [0, -0.7, 0], to: 'glow' });
    }, [0, 2.4, 0], (g, t) => { g.position.y = 2.5 + Math.sin(t * 1.5) * 0.22; });
  },
  clock(k, { a, b, c }, part) {
    const Q = [Math.PI / 2, 0, 0];
    k.cyl(4.2, 4.2, 1.8, a, { p: [0, 5.4, 0], r: Q, seg: 44 }).cyl(3.6, 3.6, 0.2, '#FFFDF4', { p: [0, 5.4, 0.95], r: Q, seg: 44 });
    for (let i = 0; i < 12; i++) { const t = (i / 12) * TAU; k.box(0.24, i % 3 ? 0.5 : 0.9, 0.15, INK, { p: [Math.sin(t) * 3, 5.4 + Math.cos(t) * 3, 1.08], r: [0, 0, -t], round: 0.05 }); }
    [-1, 1].forEach((d) => k.ball(1.3, b, { p: [d * 2.7, 9.4, 0], s: [1, 0.8, 1] }).cyl(0.35, 0.35, 2.4, INK, { p: [d * 2.4, 0.9, 0], r: [0, 0, d * 0.35] }));
    k.cyl(0.2, 0.2, 1, INK, { p: [0, 10.1, 0] }).box(1.5, 0.6, 0.9, c, { p: [0, 10.7, 0] });
    part((h) => h.box(0.36, 2.1, 0.16, INK, { p: [0, 0.8, 0], round: 0.06 }), [0, 5.4, 1.2], (g, t) => { g.rotation.z = -0.9 - t * 0.03; });
    part((h) => h.box(0.26, 3, 0.16, '#E5482D', { p: [0, 1.2, 0], round: 0.06 }).cyl(0.36, 0.36, 0.3, INK, { r: Q }), [0, 5.4, 1.35], (g, t) => { g.rotation.z = -t * 0.36; });
  },
  bulb(k, { a, b }, part) {
    k.box(5, 0.9, 4, a, { p: [0, 0.45, 0], round: 0.3 }).cyl(1.6, 1.4, 2.2, STEEL, { p: [0, 2, 0] });
    [0, 1, 2].forEach((i) => k.ring(1.6, 0.16, '#8D959A', { p: [0, 1.4 + i * 0.6, 0], r: [Math.PI / 2, 0, 0] }));
    k.add(new THREE.LatheGeometry([[1.5, 0], [1.9, 1], [3, 2.6], [3.3, 4.1], [2.9, 5.7], [1.7, 6.9], [0, 7.4]].map(([x, y]) => new THREE.Vector2(x, y)), 32), '#FFDF6B', { p: [0, 3, 0], to: 'glow' });
    part((h) => { for (let i = 0; i < 7; i++) { const t = -1.9 + i * 0.633; h.box(0.4, 1.4, 0.4, b === '#FFF4D6' ? '#F08A24' : b, { p: [Math.sin(t) * 4.9, Math.cos(t) * 4.9, 0], r: [0, 0, -t] }); } }, [0, 7, 0], (g, t) => { g.scale.setScalar(1 + Math.sin(t * 2) * 0.04); });
  },
  toolbox(k, { a, b, c }, part) {
    k.box(9, 4.2, 4.2, a, { p: [0, 2.1, 0], round: 0.4 }).box(9.3, 0.7, 4.5, INK, { p: [0, 4.2, 0] }).box(1.4, 1.2, 0.4, b, { p: [0, 3.6, 2.2] });
    k.box(0.9, 5.6, 0.9, '#9A6A3C', { p: [-2.8, 6.6, 0], r: [0, 0, 0.12], round: 0.3 }).box(3.6, 1.5, 1.5, STEEL, { p: [-3.1, 9.6, 0], r: [0, 0, 0.12], round: 0.25 });
    k.cyl(0.65, 0.65, 2.4, '#E5482D', { p: [3.3, 8.8, 0], r: [0, 0, -0.1] }).cyl(0.24, 0.24, 4, STEEL, { p: [3, 5.8, 0], r: [0, 0, -0.1] });
    part((h) => h.box(1.1, 5.4, 0.6, c, { p: [0, 0, 0] }).ring(1.05, 0.42, c, { p: [0, 3.4, 0], arc: Math.PI * 1.55, r: [0, 0, 2.2] }), [0.4, 6.6, 0.2], (g, t) => { g.rotation.z = Math.sin(t * 1.1) * 0.07; });
  },
};

export const makeObject = (name, seed = 0) => {
  const colors = PALETTES[seed % PALETTES.length];
  const kit = new Kit(), group = new THREE.Group(), moving = [];
  const extra = LIB[name](kit, colors, (fill, at, tick) => {
    const k = new Kit();
    fill(k);
    const g = k.build();
    g.position.set(...at);
    group.add(g);
    moving.push((t) => tick(g, t));
  });
  group.add(kit.build(), ...(extra ?? []));
  moving.forEach((f) => f(0.7));
  return { group, tick: (t) => moving.forEach((f) => f(t)), colors };
};
export const names = Object.keys(LIB);
