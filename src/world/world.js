// One continuous railway. `head` is where the front of the engine is, in units along the track.
// Everything you see is worked out from that one number, so scrolling back plays it all in reverse.
import * as THREE from 'three';
import { Kit, MAT, random, sign } from './kit.js';
import { makeObject } from './objects.js';
import { makeTrain } from './train.js';

const D = 176, A = 10, FRONT = 21; // station spacing, curve of the track, how far past the middle the engine stops
const INK = '#15181C', YELLOW = '#FFC815', CREAM = '#FFF4D6', RED = '#E5482D', BLUE = '#1B4BA0', STONE = '#D8C49A';
const trackZ = (x) => A * Math.sin((Math.PI * x) / D);
const slope = (x) => ((A * Math.PI) / D) * Math.cos((Math.PI * x) / D);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// Morning, noon, golden evening, dusk, night
const SKY = [
  { top: '#8CC9E8', low: '#FFE9BF', sun: '#FFE3AE', power: 2.7, fill: 1.5, ground: '#B9A878', at: [-30, 34, 34], night: 0 },
  { top: '#4FB0E3', low: '#D3EEF6', sun: '#FFF9E8', power: 2.9, fill: 1.7, ground: '#B8B083', at: [-12, 52, 26], night: 0 },
  { top: '#F2A65A', low: '#FFE2A0', sun: '#FFB45C', power: 2.7, fill: 1.25, ground: '#B98C5A', at: [-38, 22, 28], night: 0.12 },
  { top: '#6C5B8C', low: '#F7946A', sun: '#FF9360', power: 1.7, fill: 1.05, ground: '#80607A', at: [-40, 15, 24], night: 0.6 },
  { top: '#0E1A36', low: '#2C4470', sun: '#9DBBFF', power: 0.75, fill: 0.72, ground: '#28324F', at: [26, 40, 30], night: 1 },
].map((s) => ({ ...s, top: new THREE.Color(s.top), low: new THREE.Color(s.low), sun: new THREE.Color(s.sun), ground: new THREE.Color(s.ground), at: new THREE.Vector3(...s.at) }));

export const createWorld = (canvas, posts, { small = false, still = false } = {}) => {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.75 : 2);
  gl.setPixelRatio(ratio);
  gl.shadowMap.enabled = true;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 520);
  const N = posts.length, END = (N - 1) * D + 128, rnd = random(42);

  /* ---- What lies between the stations ---- */
  const gaps = [];
  for (let i = 0; i < N - 1; i++) {
    const x = i * D, last = i === N - 2;
    const kind = last ? (N > 3 ? 'viaduct' : 'open') : ['bridge', 'open', 'crossing', 'bridge'][i % 4];
    const tunnel = last || i % 4 === 1 ? (kind === 'viaduct' ? [x + 91, x + 125] : [x + 62, x + 108]) : null;
    gaps.push({ x, kind, tunnel, mid: kind === 'viaduct' ? x + 59 : x + D / 2, i });
  }
  const rivers = gaps.filter((g) => g.kind === 'bridge').map((g) => ({ x: g.mid, half: 23, deep: 8 }));
  const valleys = gaps.filter((g) => g.kind === 'viaduct').map((g) => ({ x: g.mid, half: 25, deep: 17 }));
  const dips = [...rivers, ...valleys];
  const tunnels = gaps.filter((g) => g.tunnel).map((g) => g.tunnel);
  const dipAt = (x, z) => dips.reduce((y, d) => { const q = Math.abs(x - d.x - Math.sin(z * 0.03) * 7) / d.half; return y - d.deep * smooth(1, 0.45, q); }, 0);
  const groundY = (x, z) => {
    const off = Math.abs(z - trackZ(x));
    const hills = smooth(46, 130, z < 0 ? off : 0) * (9 + 7 * Math.sin(x * 0.021 + 1) + 5 * Math.sin(x * 0.047 + z * 0.05));
    return dipAt(x, z) + Math.max(0, hills) * mix(0.12, 1, smooth(40, 120, x));
  };

  /* ---- Ground: a patchwork of fields ---- */
  {
    const X0 = -150, X1 = END + 190, SX = 4.4, SZ = 6, Z0 = -168, Z1 = 120;
    const nx = Math.ceil((X1 - X0) / SX), nz = Math.ceil((Z1 - Z0) / SZ), pos = [], col = [];
    const shades = ['#A9BF68', '#9DB65C', '#B7C873', '#C9C56A', '#8FAE58', '#DDBF4E', '#A3B863'].map((c) => new THREE.Color(c));
    const mud = new THREE.Color('#B99B66'), c = new THREE.Color();
    const pick = (i, j) => shades[Math.floor(random(Math.floor(i / 6) * 73 + Math.floor((j + Math.floor(i / 6) % 2) / 3) * 991)() * shades.length)];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = X0 + i * SX, z = Z0 + j * SZ, p = [[x, z], [x, z + SZ], [x + SX, z + SZ], [x + SX, z]].map(([a, b]) => [a, groundY(a, b) - 0.05, b]);
      pos.push(...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]);
      c.copy(pick(i, j)).lerp(mud, smooth(-1, -6, dipAt(x + 2, z + 3)) * 0.85);
      for (let n = 0; n < 6; n++) c.toArray(col, col.length);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, MAT.solid);
    m.receiveShadow = true;
    scene.add(m);
    const far = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0 + 900, 900).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#9DB65C' }));
    far.position.set((X0 + X1) / 2, -0.4, Z0 - 445);
    scene.add(far);
  }
  const water = new THREE.MeshLambertMaterial({ color: '#4FA9C9' });
  dips.forEach((d) => {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(d.half * 2, 290).rotateX(-Math.PI / 2), water);
    w.position.set(d.x, -d.deep + (d.deep > 10 ? 1.2 : 2.6), -45);
    w.receiveShadow = true;
    scene.add(w);
  });

  /* ---- Track ---- */
  const X0 = -120, X1 = END + 32;
  const inDip = (x, k = 1) => dips.some((d) => Math.abs(x - d.x) < d.half * k);
  const ribbon = (half, y, off, colour, step = 2, skip = () => false) => {
    const pos = [], at = (x, o, h) => [x - o * slope(x), h, trackZ(x) + o];
    for (let x = X0; x < X1; x += step) {
      if (skip(x + step / 2)) continue;
      const a = at(x, off - half, y), b = at(x, off + half, y), e = at(x + step, off + half, y), f = at(x + step, off - half, y);
      const b0 = at(x, off + half * 1.25, y - 0.28), e0 = at(x + step, off + half * 1.25, y - 0.28);
      pos.push(...a, ...b, ...e, ...a, ...e, ...f, ...b, ...b0, ...e0, ...b, ...e0, ...e);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: colour }));
    m.receiveShadow = true;
    scene.add(m);
  };
  ribbon(2.3, 0.14, 0, '#B8A583', 2, (x) => inDip(x));
  [-0.95, 0.95].forEach((o) => ribbon(0.09, 0.42, o, '#6E6A66'));
  const place = (geo, mat, list, shadow = true) => {
    if (!list.length) return null;
    const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color();
    list.forEach((it, i) => {
      o.position.set(it.x, it.y ?? 0, it.z); o.rotation.set(0, it.r ?? 0, 0); o.scale.setScalar(it.s ?? 1); o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (it.c) m.setColorAt(i, c.set(it.c));
    });
    m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  const sleepers = [];
  for (let x = X0; x < X1; x += 1.15) sleepers.push({ x, y: 0.2, z: trackZ(x), r: -Math.atan(slope(x)) });
  place(new THREE.BoxGeometry(0.42, 0.18, 3), new THREE.MeshLambertMaterial({ color: '#6B5240' }), sleepers, false);

  /* ---- Bridges, viaducts, tunnels, crossings ---- */
  const along = (x, build) => { const k = new Kit(); build(k); const g = k.build(); g.position.set(x, 0, trackZ(x)); g.rotation.y = -Math.atan(slope(x)); scene.add(g); return g; };
  const crossings = [];
  for (const g of gaps) {
    if (g.kind === 'bridge') {
      const seg = 9.6;
      for (let i = -2; i <= 2; i++) along(g.mid + i * seg, (k) => {
        k.box(seg + 0.3, 0.7, 4.6, '#7E3B2C', { p: [0, -0.32, 0], round: 0.05 });
        [-2.35, 2.35].forEach((z) => {
          k.box(seg + 0.3, 0.42, 0.36, RED, { p: [0, 6.2, z], round: 0.05 });
          const l = Math.hypot(seg / 2, 6.1), t = Math.atan2(6.1, seg / 2);
          k.box(l, 0.36, 0.3, RED, { p: [-seg / 4, 3.1, z], r: [0, 0, t], round: 0.05 }).box(l, 0.36, 0.3, RED, { p: [seg / 4, 3.1, z], r: [0, 0, -t], round: 0.05 });
        });
        k.box(0.3, 0.3, 4.7, RED, { p: [0, 6.2, 0], round: 0.05 });
        if (i > -2) k.box(2.2, 9, 5.4, STONE, { p: [-seg / 2, -5.1, 0], round: 0.2 }).box(2.8, 0.7, 6, '#C4AD80', { p: [-seg / 2, -0.95, 0] });
      });
    }
    if (g.kind === 'viaduct') {
      const seg = 9.2;
      for (let i = -3; i <= 3; i++) along(g.mid + i * seg, (k) => {
        const arch = new THREE.Shape();
        arch.moveTo(-seg / 2 - 0.1, 0); arch.lineTo(seg / 2 + 0.1, 0); arch.lineTo(seg / 2 + 0.1, -18); arch.lineTo(3.3, -18); arch.lineTo(3.3, -5); arch.absarc(0, -5, 3.3, 0, Math.PI, false); arch.lineTo(-3.3, -18); arch.lineTo(-seg / 2 - 0.1, -18); arch.closePath();
        k.slab(arch, 4.6, STONE, { bevel: 0 });
        [-2.6, 2.6].forEach((z) => k.box(seg + 0.3, 1.3, 0.45, '#C4AD80', { p: [0, 0.3, z], round: 0.08 }));
        k.box(seg + 0.2, 0.2, 5, '#B8A583', { p: [0, 0.02, 0], round: 0 }).box(seg + 0.2, 0.4, 5.6, '#C4AD80', { p: [0, -0.8, 0], round: 0.05 });
      });
    }
    if (g.tunnel) {
      const [a, b] = g.tunnel, W = 34, R = 4.4, H = (u) => 12 + 13 * Math.pow(Math.sin(Math.PI * clamp(u)), 0.7);
      const shape = (v) => Math.pow(Math.max(0, 1 - v * v), 0.8);
      const pos = [], NU = 16, NV = 26, P = (u, v) => { const x = mix(a, b, u); return [x, H(u) * shape(v) - 0.3, trackZ(x) + v * W]; };
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
        const p = P(i / NU, (j / NV) * 2 - 1), q = P(i / NU, ((j + 1) / NV) * 2 - 1), r = P((i + 1) / NU, ((j + 1) / NV) * 2 - 1), s = P((i + 1) / NU, (j / NV) * 2 - 1);
        pos.push(...p, ...q, ...r, ...p, ...r, ...s);
      }
      const hill = new THREE.BufferGeometry();
      hill.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      hill.computeVertexNormals();
      const hm = new THREE.Mesh(hill, new THREE.MeshLambertMaterial({ color: '#86A652' }));
      hm.receiveShadow = true; hm.castShadow = true;
      scene.add(hm);
      // End walls with an arch in them, and a lining you can fly through.
      [[a, -1], [b, 1]].forEach(([x, dir]) => {
        const wall = new THREE.Shape();
        const w = 11, top = 12.4;
        wall.moveTo(-w, -0.4); wall.lineTo(-w, 7.5); wall.lineTo(-w + 2.5, 7.5); wall.lineTo(-w + 2.5, 10); wall.lineTo(-5.5, 10); wall.lineTo(-5.5, top); wall.lineTo(5.5, top); wall.lineTo(5.5, 10); wall.lineTo(w - 2.5, 10); wall.lineTo(w - 2.5, 7.5); wall.lineTo(w, 7.5); wall.lineTo(w, -0.4);
        wall.lineTo(R, -0.4); wall.lineTo(R, 3.2); wall.absarc(0, 3.2, R, 0, Math.PI, false); wall.lineTo(-R, -0.4); wall.closePath();
        const slopeEnd = new THREE.Shape();
        slopeEnd.moveTo(-W, -0.4);
        for (let v = -1; v <= 1.001; v += 0.08) slopeEnd.lineTo(v * W, H(0) * shape(v) - 0.32);
        slopeEnd.lineTo(W, -0.4); slopeEnd.lineTo(R, -0.4); slopeEnd.lineTo(R, 3.2); slopeEnd.absarc(0, 3.2, R, 0, Math.PI, false); slopeEnd.lineTo(-R, -0.4); slopeEnd.closePath();
        const k = new Kit(), q = [0, Math.PI / 2, 0];
        k.slab(wall, 1.6, STONE, { r: q, p: [dir * 0.4, 0, 0], bevel: 0.1 }).slab(slopeEnd, 0.2, '#86A652', { r: q, bevel: 0 });
        k.ring(R + 0.45, 0.55, '#C4AD80', { r: q, p: [dir * 1.2, 3.2, 0], arc: Math.PI });
        k.box(0.5, 1.3, 1.5, YELLOW, { p: [dir * 1.4, 10.6, 0], round: 0.08 });
        const e = k.build(); e.position.set(x, 0, trackZ(x)); e.rotation.y = -Math.atan(slope(x));
        scene.add(e);
      });
      const inside = [], NS = 14, NL = 18, Q = (i, j) => { const x = mix(a - 0.6, b + 0.6, i / NL), t = (j / NS) * Math.PI * 1.56 - Math.PI * 0.28; return [x, 3.2 + Math.sin(t) * (R + 0.05), trackZ(x) + Math.cos(t) * (R + 0.05)]; };
      for (let i = 0; i < NL; i++) for (let j = 0; j < NS; j++) inside.push(...Q(i, j), ...Q(i + 1, j), ...Q(i + 1, j + 1), ...Q(i, j), ...Q(i + 1, j + 1), ...Q(i, j + 1));
      const lg = new THREE.BufferGeometry();
      lg.setAttribute('position', new THREE.Float32BufferAttribute(inside, 3));
      scene.add(new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ color: '#2A2420', side: THREE.DoubleSide, fog: false })));
      for (let x = a; x < b; x += 4) along(x + 2, (k) => k.box(4.2, 0.1, R * 2, '#3A322B', { p: [0, 0.04, 0], round: 0, to: 'glow' }));
      for (let x = a + 4; x < b - 2; x += 6) along(x, (k) => k.box(0.9, 0.24, 0.24, '#FFD98A', { p: [0, 5.6, -R * 0.78], to: 'glow', round: 0.05 }).box(0.9, 0.24, 0.24, '#FFD98A', { p: [0, 5.6, R * 0.78], to: 'glow', round: 0.05 }));
    }
    if (g.kind === 'crossing') {
      const x = g.mid;
      const road = new THREE.Mesh(new THREE.PlaneGeometry(7, 118).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#8C8578' }));
      road.position.set(x, 0.1, trackZ(x) - 4); road.receiveShadow = true;
      scene.add(road);
      along(x, (k) => {
        [-1, 1].forEach((d) => k.box(6.6, 0.16, 1, '#6B5240', { p: [0, 0.36, d * 1.75], round: 0.04 }));
        for (let z = -54; z < 50; z += 6) if (Math.abs(z) > 6) k.box(0.3, 0.05, 2.6, CREAM, { p: [0, 0.14, z], round: 0 });
        [[4.9, 6.5], [-4.9, -6.5]].forEach(([px, pz]) => { k.box(0.5, 3.4, 0.5, INK, { p: [px, 1.7, pz] }).box(1.5, 1.5, 0.3, YELLOW, { p: [px, 3.8, pz], r: [0, 0, Math.PI / 4], round: 0.1 }); });
        // A yellow and green auto rickshaw waits on the near side, a truck on the far side.
        const auto = [1.6, 0, 11.5];
        k.box(1.9, 1, 3.2, '#2E8B57', { p: [auto[0], 0.95, auto[2]], round: 0.3 }).box(1.9, 0.35, 3, YELLOW, { p: [auto[0], 2.6, auto[2] + 0.1] }).box(1.7, 1, 0.1, '#23313C', { p: [auto[0], 2, auto[2] - 1.35], r: [0.25, 0, 0], round: 0.02 });
        [-0.8, 0.8].forEach((q) => k.box(0.12, 1.4, 0.12, INK, { p: [auto[0] + q, 1.9, auto[2] + 1.4], round: 0 }).cyl(0.42, 0.42, 0.25, INK, { p: [auto[0] + q, 0.44, auto[2] + 1], r: [0, 0, Math.PI / 2] }));
        k.cyl(0.42, 0.42, 0.25, INK, { p: [auto[0], 0.44, auto[2] - 1.4], r: [0, 0, Math.PI / 2] });
        k.box(2.7, 2.4, 5.4, '#F08A24', { p: [-1.6, 2.2, -14.4] }).box(2.6, 2.4, 2, BLUE, { p: [-1.6, 2, -10.5], round: 0.35 }).box(2.3, 0.9, 0.1, '#BFE0EA', { p: [-1.6, 2.5, -9.48], round: 0.03 });
        [-0.1, -3.1].forEach((q) => [-11, -15.6].forEach((z) => k.cyl(0.6, 0.6, 0.4, INK, { p: [q, 0.62, z], r: [0, 0, Math.PI / 2] })));
      });
      [[4.9, 6.5, Math.PI], [-4.9, -6.5, 0]].forEach(([px, pz, r]) => {
        const k = new Kit();
        for (let i = 0; i < 7; i++) k.box(1.25, 0.28, 0.24, i % 2 ? CREAM : RED, { p: [0.6 + i * 1.25, 0, 0], round: 0.04 });
        const arm = k.build(), pivot = new THREE.Group();
        pivot.add(arm); pivot.position.set(x + px, 1.5, trackZ(x) + pz); pivot.rotation.y = r;
        scene.add(pivot);
        crossings.push({ arm, x });
      });
    }
  }

  /* ---- Stations ---- */
  const nameBoard = (p) => sign(11, 5.6, 70, (g, W, H) => {
    g.fillStyle = INK; g.fillRect(0, 0, W, H);
    g.fillStyle = YELLOW; g.fillRect(W * 0.018, H * 0.035, W * 0.964, H * 0.93);
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const fit = (t, size, w, weight) => { do { g.font = `${weight} ${size}px Khand`; size -= 2; } while (g.measureText(t).width > w && size > 20); };
    if (p.titleHi) { fit(p.titleHi, H * 0.2, W * 0.9, 600); g.fillText(p.titleHi, W / 2, H * 0.24); }
    // English name: one line if it is short, otherwise two even lines
    const words = p.title.split(' ');
    let best = [p.title];
    g.font = `700 ${H * 0.3}px Khand`;
    if (g.measureText(p.title).width > W * 0.92 && words.length > 1) {
      let gap = Infinity;
      for (let i = 1; i < words.length; i++) { const l = words.slice(0, i).join(' '), r = words.slice(i).join(' '), q = Math.abs(g.measureText(l).width - g.measureText(r).width); if (q < gap) { gap = q; best = [l, r]; } }
    }
    let size = best.length > 1 ? H * 0.225 : H * 0.32;
    g.font = `700 ${size}px Khand`;
    const wide = Math.max(...best.map((l) => g.measureText(l).width));
    size = Math.min(size, (size * W * 0.92) / wide);
    g.font = `700 ${size}px Khand`;
    best.forEach((l, i) => g.fillText(l, W / 2, H * (best.length > 1 ? 0.465 : 0.58) + i * H * 0.205));
    g.fillRect(W * 0.05, H * 0.755, W * 0.9, H * 0.018);
    g.font = `600 ${H * 0.13}px Khand`;
    g.textAlign = 'left'; g.fillText(`${p.line} line`, W * 0.13, H * 0.9);
    g.textAlign = 'right'; g.fillText(p.foot, W * 0.94, H * 0.9);
    g.fillStyle = p.color; g.beginPath(); g.arc(W * 0.085, H * 0.86, H * 0.07, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `700 ${H * 0.115}px Khand`; g.fillText(p.letter, W * 0.085, H * 0.9);
  });

  const people = [], lamps = [], signals = [], stations = [];
  const CLOTHES = ['#E5482D', '#1B4BA0', '#FFC815', '#1E8A7A', '#D9527A', '#FFF4D6', '#F08A24'];
  posts.forEach((p, i) => {
    const r = random(p.seed), pick = (a) => a[Math.floor(r() * a.length)], g = new THREE.Group(), k = new Kit();
    const base = pick(['#E3D3A4', '#D9C7B0', '#D3D3C0', '#E6C9A0']), trim = pick([BLUE, '#1E8A7A', '#B8452F', '#7A2E5D']), flip = r() < 0.5 ? -1 : 1;
    k.box(46, 1.3, 9, base, { p: [0, 0.55, -7.3], round: 0.12 }).box(46.1, 0.24, 0.7, YELLOW, { p: [0, 1.16, -3.2], round: 0.04 });
    // Shelter
    const sx = -15.2;
    k.box(13, 0.5, 6.4, trim, { p: [sx, 6.6, -8], r: [0.07, 0, 0] }).box(13.1, 0.5, 0.3, CREAM, { p: [sx, 6.35, -4.85], round: 0.05 });
    [-5, 0, 5].forEach((q) => k.box(0.4, 5.4, 0.4, CREAM, { p: [sx + q, 3.9, -9.6] }));
    k.box(6.6, 3.8, 2.6, pick(['#F3E2B6', '#EFC9A6', '#CFE0D2']), { p: [sx + 2, 3, -10.6] }).box(1.5, 2.5, 0.2, trim, { p: [sx + 0.4, 2.4, -9.25], round: 0.05 }).box(1.9, 1.3, 0.2, '#fff', { p: [sx + 3, 3.1, -9.25], to: 'window', round: 0.05 });
    k.box(3.2, 0.24, 1, '#9A6A3C', { p: [sx - 3.4, 2, -8.6] }).box(3.2, 0.7, 0.2, '#9A6A3C', { p: [sx - 3.4, 2.6, -9.1] }).box(0.2, 0.9, 0.9, INK, { p: [sx - 4.6, 1.6, -8.6] }).box(0.2, 0.9, 0.9, INK, { p: [sx - 2.2, 1.6, -8.6] });
    // Board legs, plinth for the giant object
    k.box(0.5, 9.4, 0.5, INK, { p: [-7.4, 4.7, -11.95] }).box(0.5, 9.4, 0.5, INK, { p: [2.4, 4.7, -11.95] }).box(11.3, 5.9, 0.3, INK, { p: [-2.5, 8, -11.5], round: 0.1 });
    k.cyl(7.4, 7.8, 1.6, base, { p: [12.6, 0.8, -14], seg: 44 }).cyl(7.45, 7.45, 0.3, trim, { p: [12.6, 1.6, -14], seg: 44 });
    // Lamps
    [-21, 21.4].forEach((x) => { k.cyl(0.13, 0.18, 6, INK, { p: [x, 4, -5.4] }).ball(0.5, '#FFE9A8', { p: [x, 7.1, -5.4], to: 'glow' }); });
    // Scenery chosen by the seed of the post
    const hut = (x, z, c) => k.box(5, 3.2, 4, c, { p: [x, 1.6, z] }).slab([[-3.1, 0], [3.1, 0], [0, 2.3]], 4.6, pick(['#B8452F', '#9A6A3C', '#C98F3E']), { p: [x, 3.1, z] }).box(1.1, 2, 0.2, trim, { p: [x - 1.1, 1.1, z + 2], round: 0.03 }).box(1, 0.9, 0.2, '#fff', { p: [x + 1.2, 1.9, z + 2], to: 'window', round: 0.03 });
    const extras = [
      () => { for (let q = 0; q < 3; q++) k.add(new THREE.ConeGeometry(2, 3.4, 18), '#D9B24C', { p: [-32 + q * 4.6, 1.7, -19 - (q % 2) * 4] }); hut(-31, -30, '#F3E2B6'); },
      () => { hut(-32, -22, '#CFE0D2'); hut(-24, -27, '#F3D3B0'); hut(33, -24, '#F3E2B6'); },
      () => { k.cyl(1.6, 1.8, 7, '#E3D3A4', { p: [37, 3.5, -24] }).cyl(3.2, 3.2, 3.2, BLUE, { p: [37, 8.6, -24], seg: 28 }).add(new THREE.ConeGeometry(3.5, 1.5, 28), CREAM, { p: [37, 10.9, -24] }); hut(-31, -24, '#EFC9A6'); },
      () => { k.box(1.6, 9, 1.6, CREAM, { p: [38, 4.5, -25] }); [0, 1, 2, 3].forEach((q) => k.box(0.6, 8.6, 0.2, RED, { p: [38 + Math.sin(0.4 + q * Math.PI / 2) * 3.9, 8.6 + Math.cos(0.4 + q * Math.PI / 2) * 3.9, -24], r: [0, 0, -(0.4 + q * Math.PI / 2)], round: 0.06 })); hut(-31, -24, '#CFE0D2'); },
    ];
    extras[Math.floor(r() * extras.length)]();
    if (flip > 0) for (let q = 0; q < 14; q++) k.box(0.2, 1.1, 0.2, CREAM, { p: [-26 + q * 4, 0.55, 8.5], round: 0.04 }).box(4, 0.16, 0.12, CREAM, { p: [-24 + q * 4, 0.8, 8.5], round: 0.02 });
    g.add(k.build());
    const b = nameBoard(p); b.position.set(-2.5, 8, -11.28);
    const o = makeObject(p.object, p.seed); o.group.position.set(12.6, 1.75, -14); o.group.rotation.y = -0.16;
    g.add(b, o.group);
    const X = i * D;
    g.position.set(X, 0, trackZ(X)); g.rotation.y = -Math.atan(slope(X));
    scene.add(g);
    g.updateMatrixWorld(true);
    const w = new THREE.Vector3();
    for (let q = 0; q < 11; q++) { g.localToWorld(w.set(-20 + q * 3.9 + r() * 2, 1.2, -5 - r() * 2.4)); people.push({ x: w.x, y: w.y, z: w.z, r: r() * 6, s: 0.85 + r() * 0.3, c: pick(CLOTHES), beat: 1.6 + r() * 1.6, phase: r() * 6 }); }
    g.localToWorld(w.set(17, 6, -3)); lamps.push(w.clone());
    // Signal at the end of the platform
    const s = new Kit();
    s.box(0.34, 6.4, 0.34, INK, { p: [0, 3.2, 0] }).box(1.3, 2.7, 0.8, INK, { p: [0, 7, 0], round: 0.35 });
    const post = s.build(); g.localToWorld(w.set(27, 0, -3.6)); post.position.copy(w); post.rotation.y = -0.35;
    const lens = (y) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 10), new THREE.MeshBasicMaterial()); m.position.set(0, y, 0.34); post.add(m); return m.material.color; };
    signals.push({ red: lens(7.6), green: lens(6.4), stop: X + FRONT });
    scene.add(post);
    stations.push(o);
  });
  const personGeo = (() => { const k = new Kit(); k.add(new THREE.CapsuleGeometry(0.42, 0.8, 4, 12), '#ffffff', { p: [0, 0.82, 0] }).ball(0.4, '#ffffff', { p: [0, 1.95, 0] }); return k.merged(); })();
  const headGeo = (() => { const k = new Kit(); k.ball(0.43, '#8A5A3C', { p: [0, 1.95, 0] }).ball(0.45, '#2B1D16', { p: [0, 2.1, -0.08], s: [1, 0.75, 1] }); return k.merged(); })();
  const crowd = [place(personGeo, new THREE.MeshLambertMaterial(), people), place(headGeo, MAT.solid, people.map(({ c, ...q }) => q), false)];

  /* ---- The last stop ---- */
  along(END, (k) => {
    k.box(40, 1.3, 9, '#E3D3A4', { p: [0, 0.55, -7.3], round: 0.12 }).box(40.1, 0.24, 0.7, YELLOW, { p: [0, 1.16, -3.2], round: 0.04 });
    k.box(26, 7, 6, '#EFC9A6', { p: [2, 4.4, -15] }).box(27, 0.7, 7, CREAM, { p: [2, 8.1, -15] }).box(7, 6.4, 6.4, '#EFC9A6', { p: [2, 11, -15] }).box(7.8, 0.6, 7.2, CREAM, { p: [2, 14.3, -15] }).add(new THREE.SphereGeometry(3, 24, 12, 0, 6.3, 0, Math.PI / 2), '#1E8A7A', { p: [2, 14.5, -15] });
    k.cyl(1.9, 1.9, 0.3, '#FFF2C4', { p: [2, 11.3, -11.7], r: [Math.PI / 2, 0, 0], seg: 30, to: 'glow' }).box(0.2, 1.3, 0.1, INK, { p: [2, 11.8, -11.5], round: 0 }).box(0.9, 0.2, 0.1, INK, { p: [2.4, 11.3, -11.5], round: 0 });
    for (let q = -4; q <= 4; q++) if (q) k.box(1.5, 3, 0.2, '#fff', { p: [2 + q * 2.75, 4.2, -11.95], to: 'window', round: 0.06 });
    k.box(2.4, 4, 0.2, '#1B4BA0', { p: [2, 3.2, -11.95], round: 0.06 });
    [-18, -6, 10, 19].forEach((x) => k.cyl(0.13, 0.18, 6, INK, { p: [x, 4, -5.2] }).ball(0.5, '#FFE9A8', { p: [x, 7.1, -5.2], to: 'glow' }));
    // Buffer stop
    [-1, 1].forEach((d) => k.box(0.5, 2.6, 0.5, INK, { p: [27, 1.3, d] }).cyl(0.4, 0.4, 0.7, STONE, { p: [26.5, 1.4, d], r: [0, 0, Math.PI / 2] }));
    k.box(0.6, 1.1, 3.8, RED, { p: [27, 2, 0] }).ball(0.34, '#FF5A3C', { p: [27, 3.1, 0], to: 'glow' });
  });
  lamps.push(new THREE.Vector3(END + 4, 7, trackZ(END) - 3));

  /* ---- Trees, bushes, poles, clouds, hills ---- */
  const busy = (x, z) => {
    const off = z - trackZ(x);
    if (inDip(x, 1.05) || tunnels.some(([a, b]) => x > a - 5 && x < b + 5 && Math.abs(off) < 38)) return true;
    for (let i = 0; i < N; i++) if (Math.abs(x - i * D) < 40 && off > -34) return true;
    if (Math.abs(x - END) < 34 && off > -24) return true;
    return gaps.some((g) => g.kind === 'crossing' && Math.abs(x - g.mid) < 7);
  };
  const round = [], palms = [], bushes = [], poles = [];
  const LEAF = ['#5E8F47', '#6E9E4B', '#4F7F45', '#7FA84E'];
  for (let q = 0; q < (small ? 420 : 640); q++) {
    const x = mix(-110, END + 150, rnd()), z = trackZ(x) - 13 - Math.pow(rnd(), 1.3) * 115;
    if (busy(x, z)) continue;
    if (x < 60 && z < -58) continue;
    (rnd() < 0.24 ? palms : round).push({ x, y: groundY(x, z) - 0.1, z, r: rnd() * 6, s: 0.75 + rnd() * 0.75, c: LEAF[Math.floor(rnd() * 4)] });
  }
  for (let q = 0; q < (small ? 260 : 460); q++) {
    const x = mix(-100, END + 100, rnd()), z = trackZ(x) + (rnd() < 0.7 ? 6 + rnd() * 26 : -7 - rnd() * 14);
    if (busy(x, z) && !(z > trackZ(x) + 10 && !inDip(x, 1.05) && !tunnels.some(([a, b]) => x > a - 5 && x < b + 5) && !gaps.some((g) => g.kind === 'crossing' && Math.abs(x - g.mid) < 7))) continue;
    bushes.push({ x, y: groundY(x, z), z, r: rnd() * 6, s: 0.4 + rnd() * 0.6, c: rnd() < 0.22 ? '#FFC815' : LEAF[Math.floor(rnd() * 4)] });
  }
  for (let x = -100; x < END + 90; x += 17.6) { const near = Math.abs(((x + D / 2) % D + D) % D - D / 2) < 30 && x < END - 40; if (!near && !inDip(x, 1.1) && Math.abs(x - END) > 26 && !tunnels.some(([a, b]) => x > a - 3 && x < b + 3)) poles.push({ x, z: trackZ(x) - 5.2 }); }
  const white = new THREE.MeshLambertMaterial(), geo = (f) => { const k = new Kit(); f(k); return k.merged(); };
  const trunk = MAT.solid;
  place(geo((k) => k.ball(2.2, '#fff', { p: [0, 4.3, 0], s: [1, 0.86, 1], seg: 12 }).ball(1.6, '#fff', { p: [1.4, 3.5, 0.6], seg: 10 }).ball(1.5, '#fff', { p: [-1.4, 3.7, -0.3], seg: 10 })), white, round);
  place(geo((k) => k.cyl(0.28, 0.42, 3.4, '#7A5A40', { p: [0, 1.6, 0], seg: 7 })), trunk, round.map(({ c, ...t }) => t));
  place(geo((k) => { for (let i = 0; i < 8; i++) { const t = (i / 8) * 6.283; k.add(new THREE.ConeGeometry(0.6, 3.6, 4), '#fff', { p: [Math.cos(t) * 1.6, 7.1, Math.sin(t) * 1.6], r: [Math.sin(t) * 1.95, 0, -Math.cos(t) * 1.95], s: [1, 1, 1] }); } }), white, palms);
  place(geo((k) => { for (let i = 0; i < 5; i++) k.cyl(0.24, 0.32, 1.6, '#9A7850', { p: [Math.sin(i * 0.4) * 0.35 - 0.35, 0.75 + i * 1.45, 0], seg: 7 }); }), trunk, palms.map(({ c, ...t }) => t));
  place(geo((k) => k.ball(1, '#fff', { p: [0, 0.6, 0], seg: 9 }).ball(0.7, '#fff', { p: [0.9, 0.4, 0.2], seg: 8 })), white, bushes, false);
  place(geo((k) => k.cyl(0.13, 0.17, 8, '#6B5240', { p: [0, 4, 0], seg: 7 }).box(0.16, 0.16, 2.6, '#6B5240', { p: [0, 7.3, 0], round: 0 }).box(0.16, 0.16, 1.9, '#6B5240', { p: [0, 6.5, 0], round: 0 })), trunk, poles);
  const cloudMat = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false });
  const clouds = place(geo((k) => k.ball(5, '#fff', { s: [1.4, 0.5, 0.7], seg: 14 }).ball(3.6, '#fff', { p: [4.6, 1, 0], s: [1.2, 0.62, 0.7], seg: 14 }).ball(3.4, '#fff', { p: [-4.4, 0.7, 0], s: [1.2, 0.55, 0.7], seg: 14 })), cloudMat, Array.from({ length: 34 }, () => ({ x: mix(-160, END + 200, rnd()), y: 46 + rnd() * 34, z: -150 - rnd() * 60, s: 0.8 + rnd() * 1.1 })), false);
  const hillMat = new THREE.MeshLambertMaterial({ color: '#7E9F66' });
  place(new THREE.SphereGeometry(1, 24, 12, 0, 6.3, 0, Math.PI / 2), hillMat, Array.from({ length: 40 }, (_, i) => ({ x: -190 + (i / 40) * (END + 420), y: i < 13 ? -13 : -6, z: -190 - rnd() * 50, s: i < 13 ? 22 + rnd() * 10 : 26 + rnd() * 26 })), false);

  /* ---- Light and sky ---- */
  const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  sun.shadow.radius = 4; sun.shadow.normalBias = 0.08; sun.shadow.bias = -0.0004;
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 40, bottom: -34, near: 1, far: 190 });
  const lampLight = new THREE.PointLight('#FFC874', 0, 60, 1.4), beam = new THREE.PointLight('#FFE3A0', 0, 34, 1.4);
  scene.add(hemi, sun, sun.target, lampLight, beam);
  scene.fog = new THREE.Fog('#fff', 130, 330);
  const skyU = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, night: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 top, low; uniform float night;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec3 n = normalize(d); float y = clamp(n.y * 2.4 + .02, 0., 1.);
        vec3 c = mix(low, top, pow(y, .75));
        vec2 g = vec2(atan(n.x, n.z) * 60., n.y * 90.), i = floor(g); float r = h(i);
        c += night * step(.965, r) * smoothstep(.22, .0, length(fract(g) - .5)) * smoothstep(.05, .25, n.y);
        gl_FragColor = linearToOutputTexel(vec4(c, 1.));
      }`,
  }));
  sky.renderOrder = -1;
  scene.add(sky);
  const timeAt = (i) => (N > 1 ? i / (N - 1) : 0);
  const timeFor = (x) => {
    const i = clamp(Math.floor(x / D), 0, N - 1);
    if (i >= N - 1) return timeAt(N - 1);
    const g = gaps[i], a = timeAt(i), b = timeAt(i + 1);
    // Where there is a tunnel, the light changes inside it, while the camera is in the dark.
    return g.tunnel ? mix(a, b, smooth(g.tunnel[0] + 3, g.tunnel[1] - 8, x)) : mix(a, b, smooth(g.x + 24, g.x + D - 20, x));
  };
  const tmp = new THREE.Color(), dayWindow = new THREE.Color('#2B3A48'), nightWindow = new THREE.Color('#FFD070'), nightGlow = new THREE.Color('#ffffff'), dayGlow = new THREE.Color('#F2EDE2');
  const light = (t) => {
    const q = clamp(t) * 4, i = Math.min(3, Math.floor(q)), f = q - i, a = SKY[i], b = SKY[i + 1], night = mix(a.night, b.night, f);
    skyU.top.value.lerpColors(a.top, b.top, f); skyU.low.value.lerpColors(a.low, b.low, f); skyU.night.value = smooth(0.6, 1, night);
    hemi.color.copy(skyU.low.value).lerp(tmp.set('#ffffff'), 0.45); hemi.groundColor.lerpColors(a.ground, b.ground, f); hemi.intensity = mix(a.fill, b.fill, f);
    sun.color.lerpColors(a.sun, b.sun, f); sun.intensity = mix(a.power, b.power, f);
    sun.position.lerpVectors(a.at, b.at, f).multiplyScalar(1.5);
    scene.fog.color.copy(skyU.low.value).lerp(skyU.top.value, 0.12);
    MAT.window.color.lerpColors(dayWindow, nightWindow, smooth(0.1, 0.6, night)); MAT.glow.color.lerpColors(dayGlow, nightGlow, night);
    cloudMat.color.copy(skyU.low.value).lerp(tmp.set('#ffffff'), mix(0.75, 0.04, night));
    hillMat.color.set('#7E9F66').lerp(skyU.low.value, 0.35);
    return night;
  };

  /* ---- Camera: nine numbers per key, blended along the track ---- */
  // [x behind/ahead of the engine, sideways, up, look: ahead, sideways, up, field of view, shift x, shift y]
  const shots = small ? {
    stop: [-56, 22, 24, -16.5, -9.5, 5, 50, 0, 0.19], hero: [-60, 27, 17, -18, -9, 6, 50, 0, -0.03],
    chase: [-54, 13, 21, 0, -1, 0, 46, 0, 0], bridge: [-46, 24, 12, 2, 0, 0, 46, 0, 0], crossing: [30, 13, 15, -12, 0, 1, 46, 0, 0],
    viaduct: [-34, 58, 6, -6, 0, -5, 46, 0, 0], tunnel: [-20, 0, 5.4, 22, 0, 3.2, 56, 0, 0], end: [-58, 26, 17, -16, -8, 6, 47, 0, 0.12],
  } : {
    stop: [-30, 46, 15, -16.5, -8, 6.2, 33, 0.15, 0], hero: [-31, 54, 10, -17, -8, 6.6, 33, 0.14, -0.09],
    chase: [-50, 27, 14, -8, 0, 2, 38, 0, 0], bridge: [-34, 38, 3.5, -6, 0, 2.2, 38, 0, 0], crossing: [24, 23, 8.5, -8, 0, 2.6, 40, 0, 0],
    viaduct: [-19, 58, 0, -9, 0, -2, 40, 0, 0], tunnel: [-20, 0, 5.4, 22, 0, 3.2, 52, 0, 0], end: [-38, 50, 11, -20, -9, 6.6, 34, 0.12, 0],
  };
  const keys = [[-40, N ? shots.hero : shots.end], [FRONT + 1, shots.hero]];
  gaps.forEach((g) => {
    const from = g.x + FRONT, to = g.x + D + FRONT;
    if (g.i) keys.push([from + 2, shots.stop]);
    if (g.kind === 'bridge') keys.push([g.mid + 10, shots.bridge], [g.mid + 24, shots.bridge]);
    if (g.kind === 'crossing') keys.push([g.mid - 12, shots.crossing], [g.mid + 6, shots.crossing]);
    if (g.kind === 'viaduct') keys.push([g.mid + 4, shots.viaduct], [g.mid + 12, shots.viaduct]);
    if (g.kind === 'open') keys.push([g.tunnel[0] - 14, shots.chase]);
    if (g.tunnel) keys.push([g.tunnel[0] + 14, shots.tunnel], [g.tunnel[1] + 23, shots.tunnel]);
    keys.push([to - 3, shots.stop]);
  });
  const p = new Array(9);
  const pose = (h) => {
    let i = 0;
    while (i < keys.length - 2 && h > keys[i + 1][0]) i++;
    const [a, A1] = keys[i], [b, B1] = keys[i + 1] ?? keys[i], t = b > a ? smooth(a, b, h) : 0;
    for (let n = 0; n < 9; n++) p[n] = mix(A1[n], B1[n], t);
    return p;
  };

  const train = makeTrain(scene, trackZ, slope);
  const obj = new THREE.Object3D(), look = new THREE.Vector3();
  let W = 1, H = 1, green = still;
  const stopAt = (i) => i * D + FRONT;
  const world = {
    gl, scene, camera, stops: posts.map((_, i) => stopAt(i)), end: END + FRONT + 4,
    go: () => { green = true; },
    resize(w, h) { W = w; H = h; if (!small) shots.hero[8] = h < 780 ? -0.01 : -0.09; camera.aspect = w / h; gl.setSize(w, h, false); },
    slower() { // called when frames are late
      if (ratio > 1) { ratio = Math.max(1, ratio * 0.75); gl.setPixelRatio(ratio); gl.setSize(W, H, false); return true; }
      if (sun.castShadow) { sun.castShadow = false; return true; }
      return false;
    },
    draw(head, time, atEnd = false) {
      const s = atEnd ? shots.end : pose(head);
      const cx = head + s[0], tx = head + s[3];
      camera.position.set(cx, s[2], trackZ(cx) + s[1]);
      look.set(tx, s[5], trackZ(tx) + s[4]);
      // On a wide screen that is not very wide, step back so the station still fits beside the card.
      const back = small ? 1 : 1 + (clamp(1.62 / camera.aspect, 1, 1.5) - 1) * smooth(6, 30, s[1]);
      if (back > 1) camera.position.sub(look).multiplyScalar(back).add(look);
      camera.fov = s[6];
      camera.setViewOffset(W, H, -s[7] * W, s[8] * H, W, H);
      camera.lookAt(look);
      const inTunnel = tunnels.some(([a, b]) => camera.position.x > a - 2 && camera.position.x < b + 1);
      const night = light(atEnd ? 1 : timeFor(camera.position.x));
      sky.position.copy(camera.position); sky.position.y = 0;
      const focus = small ? head - 14 : (cx + tx) / 2;
      const snap = Math.round(focus / 2) * 2; // whole steps keep the shadows from shimmering
      sun.position.add(sun.target.position.set(snap, 0, trackZ(snap) - 6));
      const rest = atEnd ? 0 : posts.reduce((a, _, i) => Math.min(a, Math.abs(head - stopAt(i))), 99);
      train(head, stopAt(0), smooth(1.5, 14, rest), inTunnel || tunnels.some(([a, b]) => head - 2 > a && head - 30 < b));
      beam.position.set(head + 7, 4.4, trackZ(head)); beam.intensity = night * 60;
      const near = lamps.reduce((a, b) => (Math.abs(b.x - head) < Math.abs(a.x - head) ? b : a));
      lampLight.position.copy(near); lampLight.intensity = smooth(0.4, 1, night) * 170;
      signals.forEach((g, i) => { const go = i ? head > g.stop - 0.6 : green || head > g.stop + 1; g.red.set(go ? '#4A1A12' : '#FF4A2C'); g.green.set(go ? '#38E08A' : '#123A28'); });
      crossings.forEach((c) => { const shut = smooth(c.x - 95, c.x - 60, head) * (1 - smooth(c.x + 62, c.x + 82, head)); c.arm.rotation.z = (1 - shut) * 1.25; });
      clouds.position.x = Math.sin(time * 0.02) * 12;
      const here = Math.round((head - FRONT) / D);
      stations.forEach((o, i) => { if (Math.abs(i - here) < 1) o.tick(time + i * 3); });
      crowd[0] && people.forEach((q, i) => {
        if (Math.abs(q.x - head) > 90) return;
        obj.position.set(q.x, q.y + Math.abs(Math.sin(time * q.beat + q.phase)) * 0.16, q.z); obj.rotation.set(0, q.r + Math.sin(time * 0.5 + q.phase) * 0.3, 0); obj.scale.setScalar(q.s); obj.updateMatrix();
        crowd.forEach((m) => m.setMatrixAt(i, obj.matrix));
      });
      crowd.forEach((m) => { if (m) m.instanceMatrix.needsUpdate = true; });
      gl.render(scene, camera);
    },
  };
  return world;
};
