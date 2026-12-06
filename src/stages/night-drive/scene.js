// Night Drive: a voxel road at night, seen from behind and above. The road and car sit on the left of the
// screen; the 3×3 keys on the right are a map of the road patch around the car:
//   column = lane (left / middle / right), row = distance (top = far ahead, bottom = near).
// Tapping a key sends the car to that spot on the road; the glowing markers show the next four spots.
import * as THREE from 'three';
import { VoxelBuilder, solidMaterial, glowMaterial, setSeed, rand } from '../../core/voxel.js';
import { createSky, skyDir } from '../../core/sky.js';
import { createMist } from '../../core/atmosphere.js';
import { createPalette } from '../../core/palette.js';

const LANE = [-2.6, 0, 2.6];
const ROWZ = [-6, 0, 6];
const cellPos = (c, out) => out.set(LANE[c % 3], 0, ROWZ[Math.floor(c / 3)]);
const BASE_SPEED = 26;          // world units per second at the chart's base tempo
const BASE_GAP = 0.4545;        // seconds per beat at 132 bpm
const FAR = 150;                // length of the repeating strip of scenery

const C = { road: '#1c2033', roadTop: '#262b44', kerb: '#39416a', dirt: '#1d2c42', grass: '#2a4058', pine: '#2a5560', pineDark: '#1d4250',
  trunk: '#2c2028', body: '#2f3b78', bodyTop: '#3a4a94', glass: '#10183a', dark: '#0a0c16', pole: '#2a3058' };

export function buildScene(core, stage) {
  const { scene, camera } = core;
  setSeed(11);
  const pal = createPalette(stage.palette);
  const solid = solidMaterial();
  camera.position.set(0, 8.6, 20);
  camera.lookAt(0, 2.0, -22);

  // ---- sky, fog, lights ----
  const sky = createSky(); scene.add(sky.mesh);
  scene.fog = new THREE.Fog(0x000000, 30, 240);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
  const sunL = new THREE.DirectionalLight(0xffa760, 1);
  const moonL = new THREE.DirectionalLight(0xc9d4f5, 1);
  scene.add(hemi, sunL, moonL, sunL.target, moonL.target);

  // ---- ground, road, kerbs ----
  const land = new VoxelBuilder();
  land.box(-200, -1.4, -300, 400, 1.4, 340, C.dirt, { top: C.grass, jitter: 0.04 });
  land.box(-4.6, -0.1, -300, 9.2, 0.16, 340, C.road, { top: C.roadTop });
  land.box(-5.5, -0.1, -300, 0.9, 0.24, 340, C.kerb, { jitter: 0.1 });
  land.box(4.6, -0.1, -300, 0.9, 0.24, 340, C.kerb, { jitter: 0.1 });
  scene.add(land.mesh(solid));

  // ---- far hills (static) ----
  const hills = new VoxelBuilder();
  for (const [z, base, amp, col, step] of [[-230, 3, 14, '#1c2652', 9], [-290, 6, 22, '#26336a', 12]]) {
    for (let x = -360; x < 360; x += step) {
      const n = Math.sin(x * 0.013 + z) * 0.5 + Math.sin(x * 0.031 + z * 0.3) * 0.3 + Math.sin(x * 0.07) * 0.2;
      const h = base + amp * (0.5 + 0.5 * n);
      hills.box(x, -2, z, step, h, 16, col, { jitter: 0.05 });
    }
  }
  scene.add(hills.mesh(solid));

  // ---- scrolling scenery: lane dashes, lamps, trees ----
  const dashMat = glowMaterial('#9aa6dc', 0.4);
  const dashGeo = new VoxelBuilder().box(-0.08, 0.06, -1.5, 0.16, 0.03, 3, '#ffffff').geometry();
  const dashes = [];
  for (const x of [-1.3, 1.3]) for (let i = 0; i < 22; i++) { const m = new THREE.Mesh(dashGeo, dashMat); m.userData = { x, z0: i * (FAR / 22) }; scene.add(m); dashes.push(m); }

  const lampMat = glowMaterial('#ffd28a', 1);
  const poleB = new VoxelBuilder();
  poleB.box(-0.09, 0, -0.09, 0.18, 4.6, 0.18, C.pole);
  poleB.box(-1.5, 4.5, -0.08, 1.6, 0.14, 0.16, C.pole);
  const poleGeo = poleB.geometry();
  const headGeo = new VoxelBuilder().box(-1.6, 4.36, -0.18, 0.7, 0.16, 0.36, '#ffffff').geometry();
  const poolTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, color: 0xffd28a, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const poolGeo = new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2);
  const lamps = [];
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(poleGeo, solid), head = new THREE.Mesh(headGeo, lampMat), pool = new THREE.Mesh(poolGeo, poolMat);
    pool.position.set(-side * 2.6, 0.08, 0);
    g.add(pole, head, pool); g.scale.x = -side;           // arm reaches over the road
    g.userData = { x: side * 6.2, z0: i * (FAR / 9) + (side > 0 ? FAR / 18 : 0) };
    scene.add(g); lamps.push(g);
  }

  function pineGeo(h) {
    const b = new VoxelBuilder();
    b.block(0, 0, 0, h * 0.1, h * 0.25, h * 0.1, C.trunk);
    for (let i = 0; i < 4; i++) { const w = h * (0.44 - i * 0.09); b.block(0, h * 0.18 + i * h * 0.17, 0, w, h * 0.2, w, i % 2 ? C.pineDark : C.pine, { jitter: 0.08 }); }
    b.block(0, h * 0.86, 0, h * 0.07, h * 0.14, h * 0.07, C.pine);
    return b.geometry();
  }
  const treeGeos = [pineGeo(5), pineGeo(7.5), pineGeo(10)];
  const trees = [];
  for (let i = 0; i < 70; i++) {
    const side = i % 2 ? 1 : -1, m = new THREE.Mesh(treeGeos[i % 3], solid);
    m.userData = { x: side * (9 + rand() * 34), z0: rand() * FAR };
    scene.add(m); trees.push(m);
  }

  // ---- the car ----
  const car = new THREE.Group();
  const cb = new VoxelBuilder();
  cb.box(-0.9, 0.3, -1.8, 1.8, 0.55, 3.6, C.body, { top: C.bodyTop });
  cb.box(-0.72, 0.85, -0.5, 1.44, 0.5, 1.7, C.body, { top: C.bodyTop });
  cb.box(-0.64, 0.9, -0.42, 1.28, 0.38, 0.06, C.glass);               // windscreen
  cb.box(-0.64, 0.9, 1.1, 1.28, 0.38, 0.06, C.glass);
  cb.box(-0.95, 0.12, -1.35, 0.22, 0.4, 0.7, C.dark); cb.box(0.73, 0.12, -1.35, 0.22, 0.4, 0.7, C.dark);
  cb.box(-0.95, 0.12, 0.85, 0.22, 0.4, 0.7, C.dark); cb.box(0.73, 0.12, 0.85, 0.22, 0.4, 0.7, C.dark);
  cb.box(-0.8, 1.2, 1.35, 1.6, 0.08, 0.3, C.body);                    // little spoiler
  car.add(cb.mesh(solid));
  const headMat = glowMaterial('#fff2c4', 1), tailMat = glowMaterial('#ff4d5e', 1);
  const hb = new VoxelBuilder(); hb.box(-0.8, 0.5, -1.86, 0.4, 0.2, 0.08, '#ffffff'); hb.box(0.4, 0.5, -1.86, 0.4, 0.2, 0.08, '#ffffff');
  const tb = new VoxelBuilder(); tb.box(-0.82, 0.55, 1.78, 0.42, 0.16, 0.08, '#ffffff'); tb.box(0.4, 0.55, 1.78, 0.42, 0.16, 0.08, '#ffffff');
  car.add(hb.mesh(headMat), tb.mesh(tailMat));
  const spot = new THREE.SpotLight(0xfff0cc, 140, 70, 0.5, 0.7, 1.4);
  spot.position.set(0, 0.8, -1.6); spot.target.position.set(0, 0, -26);
  car.add(spot, spot.target);
  const tailLight = new THREE.PointLight(0xff4d5e, 4, 9, 1.8); tailLight.position.set(0, 0.7, 2.6); car.add(tailLight);
  scene.add(car);

  // ---- target markers: the next four spots, brightest first, matching the keys ----
  const markerMats = [1, 0.5, 0.25, 0.12].map(o => ({ o, ring: new THREE.MeshBasicMaterial({ transparent: true, opacity: o, depthWrite: false, fog: false, side: THREE.DoubleSide }),
    core: new THREE.MeshBasicMaterial({ transparent: true, opacity: o, depthWrite: false, fog: false }) }));
  const ringGeo = new THREE.RingGeometry(0.85, 1.1, 40).rotateX(-Math.PI / 2);
  const coreGeo = new VoxelBuilder().block(0, 0, 0, 0.7, 0.7, 0.7, '#ffffff').geometry();
  const beamGeo = new THREE.CylinderGeometry(0.05, 0.05, 1.6, 8, 1, true);
  const markers = markerMats.map((mm, i) => {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(ringGeo, mm.ring), core = new THREE.Mesh(coreGeo, mm.core), beam = new THREE.Mesh(beamGeo, mm.core);
    core.position.y = 0.7; beam.position.y = 1.0; beam.material = mm.core;
    g.add(ring, core, beam); g.userData = { ring, core, vel: new THREE.Vector3() };
    g.position.set(0, 0.05, 0); g.renderOrder = 5 - i; scene.add(g); return g;
  });
  const bursts = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    m.userData.at = -9; scene.add(m); return m;
  });
  let burstI = 0;

  const mists = [createMist({ width: 160, height: 5, position: new THREE.Vector3(0, 0, -30), seed: 2 }),
                 createMist({ width: 420, height: 18, position: new THREE.Vector3(0, 0, -110), seed: 6 })];
  mists.forEach(m => scene.add(m.mesh));

  // ---- state ----
  const tgt = new THREE.Vector3(), tmp = new THREE.Vector3(), sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3();
  const carPos = cellPos(4, new THREE.Vector3()), prevX = { v: 0 };
  let carTarget = 4, dist = 0, tempo = 1, pulse = 0, lastTapCell = 4, camX = 0;
  const keyCol = new THREE.Color(), outCol = new THREE.Color();

  /** Called when the player taps the right key: the car goes there and the world answers. */
  function tap(cell) {
    carTarget = cell; pulse = 1;
    const b = bursts[burstI++ % bursts.length];
    b.position.copy(markers[0].position).setY(0.06); b.userData.at = performance.now() / 1000;
    lastTapCell = cell;
  }

  function update(time, dt, tod, react = {}) {
    const p = pal.sample(tod);
    skyDir(stage.sunAzimuth, p.sunElev, sunDir); skyDir(stage.moonAzimuth, p.moonElev, moonDir);
    const u = sky.uniforms;
    u.uTime.value = time;
    u.uTop.value.copy(p.skyTop); u.uHorizon.value.copy(p.skyHorizon); u.uSwirl.value.copy(p.swirl); u.uSwirlAmt.value = p.swirlAmt; u.uStars.value = p.stars;
    u.uSunDir.value.copy(sunDir); u.uSunCol.value.copy(p.sunCol); u.uSunInt.value = p.sunInt;
    u.uMoonDir.value.copy(moonDir); u.uMoonCol.value.copy(p.moonCol); u.uMoonInt.value = p.moonInt;
    sky.mesh.position.copy(camera.position);
    hemi.color.copy(p.hemiSky); hemi.groundColor.copy(p.hemiGround); hemi.intensity = p.hemiInt + pulse * 0.25;
    sunL.position.copy(sunDir).multiplyScalar(100); sunL.color.copy(p.sunCol); sunL.intensity = p.sunLight;
    moonL.position.copy(moonDir).multiplyScalar(100); moonL.color.copy(p.moonCol); moonL.intensity = p.moonLight;
    scene.fog.color.copy(p.fog); scene.fog.near = p.fogNear; scene.fog.far = p.fogFar;
    core.renderer.toneMappingExposure = p.exposure;
    mists.forEach((m, i) => { m.uniforms.uTime.value = time; m.uniforms.uCol.value.copy(p.mist); m.uniforms.uAmt.value = p.mistAmt * (i ? 0.9 : 0.6); });
    pulse = Math.max(0, pulse - dt * 3.2);

    // speed follows the song's tempo and stops when the world freezes
    const speed = react.speed ?? 1;
    const wantTempo = react.gap ? Math.min(1.7, Math.max(0.6, BASE_GAP / react.gap)) : 1;
    tempo += (wantTempo - tempo) * (1 - Math.exp(-dt * 2));
    dist += dt * speed * tempo * BASE_SPEED;

    // scenery wraps around a strip in front of the camera
    const wrap = z0 => -FAR * 0.86 + ((z0 + dist) % FAR);
    for (const d of dashes) d.position.set(d.userData.x, 0, wrap(d.userData.z0));
    for (const l of lamps) l.position.set(l.userData.x, 0, wrap(l.userData.z0));
    for (const t of trees) t.position.set(t.userData.x, 0, wrap(t.userData.z0));
    const lampI = p.lamp * (1.6 + pulse * 1.4);
    lampMat.setIntensity(lampI); poolMat.opacity = Math.min(0.7, 0.18 * p.lamp * (1 + pulse * 0.8)); dashMat.setIntensity(0.3 + pulse * 0.4);
    headMat.setIntensity(1.6 + pulse * 1.2); tailMat.setIntensity(1.6 + pulse * 0.8);
    spot.intensity = 140 * (0.5 + p.lamp * 0.4) + pulse * 40;
    tailLight.intensity = 3 + pulse * 3;

    // the car glides to the tapped spot; it leans into the move
    cellPos(carTarget, tgt);
    carPos.x += (tgt.x - carPos.x) * (1 - Math.exp(-dt * 11));
    carPos.z += (tgt.z - carPos.z) * (1 - Math.exp(-dt * 9));
    const vx = (carPos.x - prevX.v) / Math.max(dt, 1e-3); prevX.v = carPos.x;
    car.position.set(carPos.x, Math.sin(dist * 0.9) * 0.025 * speed, carPos.z);
    car.rotation.y = THREE.MathUtils.clamp(-vx * 0.035, -0.35, 0.35);
    car.rotation.z = THREE.MathUtils.clamp(-vx * 0.02, -0.18, 0.18);
    car.rotation.x = (tgt.z - carPos.z) * 0.012;

    // markers: slide to the next spots in order
    const cells = react.cells ?? [];
    keyCol.copy(p.keyColour); outCol.copy(keyCol).convertLinearToSRGB();
    const keyHex = '#' + outCol.getHexString();
    markers.forEach((g, i) => {
      const c = cells[i];
      const on = c != null;
      if (on) { cellPos(c, tmp); const k = 1 - Math.exp(-dt * 16); g.position.x += (tmp.x - g.position.x) * k; g.position.z += (tmp.z - g.position.z) * k; }
      g.visible = on;
      const m = markerMats[i];
      if (keyHex) { m.ring.color.set(keyHex).multiplyScalar(0.85); m.core.color.set(keyHex).multiplyScalar(0.85); }
      const ready = i === 0 ? (react.ready ?? 1) : 1;
      const s = i === 0 ? 0.55 + 0.45 * ready + Math.sin(time * 6) * 0.04 : 0.8 - i * 0.1;
      g.userData.ring.scale.setScalar(s * 1.55); g.userData.core.scale.setScalar(0.8 + 0.7 * s);
      g.userData.core.rotation.y = time * 1.8 + i;
      m.ring.opacity = m.o * (i === 0 ? 0.5 + 0.5 * ready : 1);
      m.core.opacity = m.o * 0.9;
    });
    const nowS = performance.now() / 1000;
    for (const b of bursts) { const k = (nowS - b.userData.at) / 0.7; b.material.opacity = k >= 0 && k < 1 ? 0.9 * (1 - k) : 0; b.scale.setScalar(0.6 + k * 3.2); if (keyHex) b.material.color.set(keyHex).multiplyScalar(0.85); }

    // camera: behind and above, shifted so the road sits in the left third; widens a little with speed
    camX += ((carPos.x * 0.18) - camX) * (1 - Math.exp(-dt * 3));
    camera.position.set(camX, 8.6, 20 + Math.sin(time * 0.3) * 0.1);
    camera.fov = 32 + 5 * speed * (tempo - 0.6) / 1.1;
    camera.lookAt(camX, 2.0, -22);
    const W = innerWidth, H = innerHeight;
    camera.setViewOffset(W, H, W * 0.30, 0, W, H);          // pushes the whole picture left, vanishing point too
    camera.updateProjectionMatrix();

    return { keyColour: `${Math.round(outCol.r * 255)},${Math.round(outCol.g * 255)},${Math.round(outCol.b * 255)}`, keyHex: '#' + outCol.getHexString() };
  }

  function speaker(target = new THREE.Vector3()) { return target.set(car.position.x, 2.4, car.position.z); }
  return { update, speaker, tap };
}
