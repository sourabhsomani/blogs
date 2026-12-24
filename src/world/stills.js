// Used only by scripts/render-stills.mjs. Draws one still picture per object, for visitors without 3D.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { makeObject, names } from './objects.js';
import '@fontsource/khand/700.css';

export const renderAll = async () => {
  await Promise.all(['A', 'अ'].map((t) => document.fonts.load('700 40px Khand', t)));
  const gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  gl.setSize(640, 640);
  gl.shadowMap.enabled = true;
  const out = {};
  names.forEach((name, i) => {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 200);
    scene.add(new THREE.HemisphereLight('#ffffff', '#c9b98a', 2));
    const sun = new THREE.DirectionalLight('#fff0cf', 2.6);
    sun.position.set(-14, 26, 20); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = 0.05;
    Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 });
    const k = new Kit();
    k.cyl(8.4, 8.4, 1.1, '#E9DDB6', { p: [0, -0.55, 0], seg: 48 }).cyl(8.5, 8.5, 0.35, '#FFC815', { p: [0, -0.28, 0], seg: 48 }).cyl(8.1, 8.1, 0.12, '#E9DDB6', { p: [0, 0, 0], seg: 48 });
    const o = makeObject(name, i);
    scene.add(sun, k.build(), o.group);
    cam.position.set(9, 12, 38); cam.lookAt(0, 4.9, 0);
    gl.render(scene, cam);
    out[name] = gl.domElement.toDataURL('image/webp', 0.86);
  });
  return out;
};
