import * as THREE from 'three';
import { Kit, letter } from './kit.js';

const RED = '#E5482D', BLUE = '#1B4BA0', CREAM = '#FFF4D6', INK = '#15181C', YELLOW = '#FFC815';
export const GAP = 0.9, ENGINE = 9, COACH = 7.4, SLACK = 0.42, COACHES = 4;

const smoothOut = (t) => (t >= 1 ? 0 : 1 - t * t);
const wheelSet = (xs, r) => xs.map((x) => {
  const k = new Kit();
  [-1, 1].forEach((d) => {
    k.cyl(r, r, 0.26, INK, { p: [0, 0, d * 0.95], r: [Math.PI / 2, 0, 0], seg: 18 }).cyl(r * 0.62, r * 0.62, 0.3, YELLOW, { p: [0, 0, d * 0.96], r: [Math.PI / 2, 0, 0], seg: 18 });
    [0, 1].forEach((i) => k.box(r * 1.5, 0.12, 0.34, INK, { p: [0, 0, d * 0.96], r: [0, 0, i * Math.PI / 2], round: 0 }));
  });
  const g = k.build();
  g.position.set(x, r + 0.35, 0);
  g.userData.r = r;
  return g;
});

const engine = () => {
  const k = new Kit(), g = new THREE.Group(); // x = 0 is the very front
  k.box(8.2, 0.7, 2.2, INK, { p: [-4.4, 1.05, 0] }).cyl(1.02, 1.02, 4.7, RED, { p: [-3.4, 2.4, 0], r: [0, 0, Math.PI / 2], seg: 28 })
    .cyl(1.1, 1.1, 0.35, INK, { p: [-1.05, 2.4, 0], r: [0, 0, Math.PI / 2], seg: 28 }).cyl(0.86, 0.86, 0.2, YELLOW, { p: [-0.84, 2.4, 0], r: [0, 0, Math.PI / 2], seg: 28 });
  [-2.4, -4.2].forEach((x) => k.cyl(1.06, 1.06, 0.24, YELLOW, { p: [x, 2.4, 0], r: [0, 0, Math.PI / 2], seg: 28 }));
  k.cyl(0.3, 0.36, 1.2, INK, { p: [-1.8, 3.8, 0] }).cyl(0.52, 0.34, 0.5, INK, { p: [-1.8, 4.6, 0] }).ball(0.5, YELLOW, { p: [-3.4, 3.45, 0] }).cyl(0.42, 0.42, 0.5, INK, { p: [-4.7, 3.5, 0] });
  k.box(2.9, 3.1, 2.5, RED, { p: [-7.1, 2.9, 0], round: 0.25 }).box(3.4, 0.36, 2.9, INK, { p: [-7.1, 4.55, 0] }).box(2.94, 0.34, 2.54, CREAM, { p: [-7.1, 1.75, 0], round: 0.05 });
  k.box(1.2, 1.1, 2.56, '#fff', { p: [-6.5, 3.55, 0], to: 'window', round: 0.1 });
  k.slab([[0, 0], [1.1, 0], [0, 1.1]], 2.1, INK, { p: [-0.75, 0.35, 0] }).ball(0.34, '#FFF2B8', { p: [-0.7, 3.45, 0], to: 'glow' }).box(0.5, 0.7, 0.6, INK, { p: [-1, 3.4, 0] });
  [-1, 1].forEach((d) => { k.box(4.4, 0.2, 0.16, CREAM, { p: [-4.3, 1.1, d * 1.22], round: 0.05 }); const n = letter('42', 0.95, 0.95, INK, YELLOW); n.position.set(-7.65, 2.75, d * 1.27); if (d < 0) n.rotation.y = Math.PI; g.add(n); });
  g.add(k.build());
  const wheels = [...wheelSet([-1.6], 0.46), ...wheelSet([-3.3, -5.1, -6.9], 0.68)];
  g.add(...wheels);
  return { g, wheels };
};
const coach = (last) => {
  const k = new Kit(), g = new THREE.Group();
  k.box(COACH, 2.7, 2.5, BLUE, { p: [-COACH / 2, 2.45, 0], round: 0.32 }).box(COACH + 0.02, 1.05, 2.54, CREAM, { p: [-COACH / 2, 2.85, 0], round: 0.1 }).box(COACH - 0.3, 0.4, 2, '#C9CFD2', { p: [-COACH / 2, 3.85, 0], round: 0.18 })
    .box(COACH - 0.7, 0.5, 1.7, INK, { p: [-COACH / 2, 0.95, 0] }).box(COACH + 0.02, 0.12, 2.56, YELLOW, { p: [-COACH / 2, 1.75, 0], round: 0 });
  for (let i = 0; i < 5; i++) k.box(0.86, 0.74, 2.6, '#fff', { p: [-1.05 - i * 1.32, 2.87, 0], to: 'window', round: 0.12 });
  k.box(1.1, 0.18, 0.2, INK, { p: [0.4, 1.05, 0], round: 0.05 });
  if (last) [-0.8, 0.8].forEach((z) => k.ball(0.17, RED, { p: [-COACH, 1.9, z], to: 'glow' }));
  g.add(k.build());
  const wheels = wheelSet([-1.3, -2.5, -4.9, -6.1], 0.44);
  g.add(...wheels);
  return { g, wheels };
};

export const makeTrain = (scene, trackZ, slope) => {
  const cars = [{ ...engine(), len: ENGINE }, ...Array.from({ length: COACHES }, (_, i) => ({ ...coach(i === COACHES - 1), len: COACH }))];
  cars.forEach((c) => scene.add(c.g));
  // Steam: every puff belongs to a place on the track, so scrolling back plays it in reverse.
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 }), 12);
  puffs.frustumCulled = false;
  scene.add(puffs);
  const m = new THREE.Matrix4(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
  return (head, home, steam, inTunnel) => {
    // At the first station the couplings are loose. Each one tightens before its coach starts to move.
    let front = head, rest = home;
    cars.forEach((c, i) => {
      if (i) {
        const back = cars[i - 1].len + GAP;
        rest -= back - SLACK;
        front = Math.min(Math.max(front - back, rest), front - back + SLACK);
      }
      c.g.position.set(front, 0, trackZ(front - c.len / 2));
      c.g.rotation.y = -Math.atan(slope(front - c.len / 2));
      c.wheels.forEach((w) => { w.rotation.z = -front / w.userData.r; });
    });
    const step = 1.12, newest = Math.floor((head - 2) / step);
    for (let j = 0; j < 12; j++) {
      const at = (newest - j) * step, age = head - 2 - at;
      if (at < home + 1 || inTunnel || !steam) { puffs.setMatrixAt(j, HIDE); continue; }
      const s = Math.min(1, age / 1.5) * (0.5 + age * 0.11) * smoothOut(age / 13.5) * steam;
      puffs.setMatrixAt(j, m.makeScale(s, s, s).setPosition(at - age * 0.12, 5 + Math.sqrt(age) * 0.95 + Math.sin(at * 2.3) * 0.25, trackZ(at) + Math.sin(at) * 0.5));
    }
    puffs.instanceMatrix.needsUpdate = true;
  };
};
