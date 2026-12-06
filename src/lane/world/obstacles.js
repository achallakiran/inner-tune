// One tile of road: builds whatever hazard `kind` is into the kit's current group at (x, z).
import { pothole, puddle, mud, sand, gravel, roadRock, ragMesh } from './patches.js';
import { treeLow, makeCar } from './props.js';
import { LANEW } from './kit.js';

export function ditch(k, x, z) {
  const { THREE } = k, w = LANEW * .96;
  const pit = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.2), k.basic('#07080d'));
  pit.rotation.x = -Math.PI / 2; pit.position.set(x, .05, z); k.out.add(pit);
  const lipMat = k.mat(k.rc(1.7));
  for (const dz of [1.15, -1.15]) k.add(new THREE.Mesh(new THREE.BoxGeometry(w, .18, .3), lipMat), x, .09, z + dz);
  for (const sx of [-1, 1]) {
    k.add(new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1, 5), k.mat('#ff8a3d')), x + sx * w * .45, .5, z + 1.3);
    k.add(new THREE.Mesh(new THREE.ConeGeometry(.28, .6, 6), k.mat('#ff8a3d')), x + sx * w * .3, .3, z + 1.6);
  }
}

export function barrier(k, x, z) {
  const { THREE } = k, g = new THREE.Group();
  for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.55, .55, .3), k.mat(i % 2 ? '#f4efe0' : '#ff7a2b')); b.position.set((i - 2) * .58, .9, 0); b.castShadow = true; g.add(b); }
  for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.14, .8, .14), k.mat('#444a66')); l.position.set(sx * 1.2, .4, 0); g.add(l); }
  g.position.set(x, 0, z); k.out.add(g);
}

export function npcCar(k, x, z) {
  const c = makeCar(k, '#2a8fa0'); c.position.set(x, 0, z); k.out.add(c);
}

export function tree(k, x, z) {
  const t = treeLow(k, 1.1); t.position.set(x, 0, z); k.out.add(t);
}

const BUILD = { pothole, puddle, mud, sand, gravel, rock: roadRock, ditch, barrier, car: npcCar, tree };

export function buildHazard(k, kind, x, z) { (BUILD[kind] ?? pothole)(k, x, z); }
export { ragMesh };
