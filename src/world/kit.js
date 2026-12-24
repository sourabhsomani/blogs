// Small helpers: collect many simple shapes, then join them into one mesh so a whole station is one draw call.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const MAT = {
  solid: new THREE.MeshLambertMaterial({ vertexColors: true }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
  window: new THREE.MeshBasicMaterial({ color: 0x223040 }),
};
const color = new THREE.Color(), matrix = new THREE.Matrix4(), quat = new THREE.Quaternion(), euler = new THREE.Euler();
const v = (a) => new THREE.Vector3(...a);

export class Kit {
  bins = { solid: [], glow: [], window: [] };
  add(geo, col, { p = [0, 0, 0], r = [0, 0, 0], s = 1, to = 'solid' } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.morphAttributes = {};
    g.clearGroups();
    g.applyMatrix4(matrix.compose(v(p), quat.setFromEuler(euler.set(...r)), v(typeof s === 'number' ? [s, s, s] : s)));
    const n = g.attributes.position.count, a = new Float32Array(n * 3);
    color.set(col);
    for (let i = 0; i < n; i++) color.toArray(a, i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    this.bins[to].push(g);
    return this;
  }
  box(w, h, d, col, o = {}) {
    const r = Math.min(o.round ?? 0.18, w / 2.1, h / 2.1, d / 2.1);
    return this.add(r > 0.03 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), col, o);
  }
  cyl(top, bottom, h, col, o = {}) { return this.add(new THREE.CylinderGeometry(top, bottom, h, o.seg ?? 20), col, o); }
  ball(r, col, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg ?? 18, 12), col, o); }
  ring(r, tube, col, o = {}) { return this.add(new THREE.TorusGeometry(r, tube, 10, o.seg ?? 32, o.arc ?? Math.PI * 2), col, o); }
  slab(points, depth, col, o = {}) { // flat outline pushed into depth, with soft edges
    const shape = points instanceof THREE.Shape ? points : new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: o.bevel !== 0, bevelSize: o.bevel ?? 0.12, bevelThickness: o.bevel ?? 0.12, bevelSegments: 2, curveSegments: 14 });
    g.translate(0, 0, -depth / 2);
    return this.add(g, col, o);
  }
  merged(bin = 'solid') { return mergeGeometries(this.bins[bin]); }
  build({ shadow = true } = {}) {
    const group = new THREE.Group();
    for (const [bin, list] of Object.entries(this.bins)) {
      if (!list.length) continue;
      const m = new THREE.Mesh(mergeGeometries(list), MAT[bin]);
      m.castShadow = shadow && bin === 'solid';
      m.receiveShadow = bin === 'solid';
      group.add(m);
    }
    return group;
  }
}

/** A flat sign drawn on a canvas. The browser shapes the Hindi letters correctly. */
export const sign = (w, h, px, draw) => {
  const c = document.createElement('canvas');
  c.width = Math.round(w * px); c.height = Math.round(h * px);
  draw(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12 }));
};
export const letter = (text, w, h, fg, bg) => sign(w, h, 90, (g, W, H) => {
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = fg; g.font = `700 ${H * 0.86}px Khand`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, W / 2, H * 0.56);
});

/** Repeatable random numbers from a seed. */
export const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
