// Moonlight Lake: a minimal voxel diorama. Few chunky shapes; light, mist and water do the work.
// Composition: cabin, pier and the fisherman's boat on the left; open dark water on the right where
// the play grid sits; layered hills and a painted sky behind.
import * as THREE from 'three';
import { VoxelBuilder, solidMaterial, glowMaterial, setSeed, rand } from '../../core/voxel.js';
import { createSky, skyDir } from '../../core/sky.js';
import { createWater, setReflection } from '../../core/water.js';
import { createMist, createMotes } from '../../core/atmosphere.js';
import { createPalette } from '../../core/palette.js';

const C = {
  dirt: '#3a2d29', grass: '#2c4639', mud: '#4a4036', rock: '#5a5a62', rockDark: '#3b3c46',
  pine: '#24473f', pineDark: '#1a332d', trunk: '#3a2820',
  wood: '#5e3f2b', woodLight: '#7d5536', roof: '#3a2a27', stone: '#5c5856',
  coat: '#2e3c62', skin: '#b78c6e', hat: '#2a211b', reed: '#16211d', cattail: '#2e2018', lily: '#22392f',
  lamp: '#ffc36e', window: '#ffcf7a',
};

const CAM_POS = new THREE.Vector3(3, 8.2, 31);
const CAM_LOOK = new THREE.Vector3(3, 4.4, -14);

export function buildScene(core, stage) {
  const { scene, camera } = core;
  setSeed(7);
  const pal = createPalette(stage.palette);
  const solid = solidMaterial();
  camera.position.copy(CAM_POS);
  camera.lookAt(CAM_LOOK);

  // ---- sky, water, fog, lights ----
  const sky = createSky(); scene.add(sky.mesh);
  const water = createWater(); scene.add(water.mesh);
  scene.fog = new THREE.Fog(0x000000, 30, 240);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
  const sunL = new THREE.DirectionalLight(0xffa760, 1);
  const moonL = new THREE.DirectionalLight(0xc9d4f5, 1);
  scene.add(hemi, sunL, moonL, sunL.target, moonL.target);

  // ---- land ----
  const land = new VoxelBuilder();
  const wob = z => Math.sin(z * 0.35) * 1.2 + Math.sin(z * 0.9 + 1.3) * 0.6;
  for (let z = -40; z < 26; z += 1.5) {                       // left shore (cabin side)
    const edge = -13 - wob(z) - Math.max(0, -z - 8) * 0.15;
    land.box(-80, -1, z, 80 + edge, 1.7, 1.5, C.dirt, { top: C.grass, jitter: 0.06 });
    land.box(edge, -1, z, 0.7 + rand() * 0.9, 1.25, 1.5, C.mud, { jitter: 0.08 });
  }
  for (let z = -48; z < 26; z += 1.5) {                       // right shore (far, behind the keys)
    const edge = 24 + wob(z + 9) * 1.2;
    land.box(edge, -1, z, 80, 1.7, 1.5, C.dirt, { top: C.grass, jitter: 0.06 });
    land.box(edge - 0.6 - rand() * 0.8, -1, z, 1.4, 1.2, 1.5, C.mud, { jitter: 0.08 });
  }
  for (let x = -160; x < 160; x += 6) land.box(x, -1, -82, 6, 1.6 + rand() * 0.7, 22, C.dirt, { top: C.grass, jitter: 0.1 });
  for (const [x, z, s] of [[-13.4, 4, 0.9], [-12.2, 8.5, 0.6], [22.8, 2, 0.9], [9, -26, 1.3], [-15.5, -12, 1.2], [18, -40, 1.4]]) {
    land.block(x, -0.6, z, s * 1.4, s * 1.1, s, C.rock, { top: '#6b6c75' });
    land.block(x + s * 0.7, -0.6, z + 0.4, s * 0.8, s * 0.7, s * 0.7, C.rockDark);
  }
  for (const [x, z] of [[-11, 12], [-9.6, 13.4], [-10.5, 15.1], [-7.8, 11.2]]) land.block(x, 0.01, z, 0.9, 0.05, 0.8, C.lily);
  scene.add(land.mesh(solid));

  // ---- trees ----
  const trees = new VoxelBuilder();
  function pine(x, y, z, h, col = C.pine) {
    trees.block(x, y, z, h * 0.09, h * 0.25, h * 0.09, C.trunk);
    for (let i = 0; i < 4; i++) {
      const w = h * (0.42 - i * 0.085);
      trees.block(x, y + h * 0.18 + i * h * 0.17, z, w, h * 0.2, w, i % 2 ? C.pineDark : col, { jitter: 0.08 });
    }
    trees.block(x, y + h * 0.86, z, h * 0.06, h * 0.14, h * 0.06, col);
  }
  for (const [x, z, h] of [[-26, -18, 9], [-31, -10, 11], [-22, -27, 8], [-35, -22, 12], [-24, 2, 7], [-30, 9, 9], [-19.5, 12, 5]]) pine(x, 0.7, z, h);
  for (const [x, z, h] of [[31, -14, 8], [36, -4, 10], [29, -24, 7], [40, -18, 11], [32, 8, 7]]) pine(x, 0.7, z, h);
  for (let x = -150; x < 150; x += 3 + rand() * 5) pine(x, 0.6, -76 - rand() * 12, 3 + rand() * 4, C.pineDark);
  scene.add(trees.mesh(solid));

  // ---- hills: three layered ridges, each paler through the fog ----
  const hills = new VoxelBuilder();
  for (const [z, base, amp, col, step] of [[-125, 1, 6, '#1b2342', 7], [-175, 3, 11, '#222c52', 9], [-240, 5, 17, '#2a3560', 12]]) {
    for (let x = -320; x < 320; x += step) {
      const n = Math.sin(x * 0.013 + z) * 0.5 + Math.sin(x * 0.031 + z * 0.3) * 0.3 + Math.sin(x * 0.07) * 0.2;
      const h = base + amp * (0.5 + 0.5 * n);
      hills.box(x, -2, z, step, h, 14, col, { jitter: 0.05 });
      hills.box(x + step * 0.2, h - 2, z + 2, step * 0.6, 1.2 + rand() * 1.5, 10, col, { jitter: 0.05 });
    }
  }
  scene.add(hills.mesh(solid));

  // ---- cabin + pier (left) ----
  const cabin = new VoxelBuilder();
  const cx = -19, cz = -15;
  cabin.block(cx, 0.7, cz, 6.4, 3.4, 4.6, C.wood, { jitter: 0.03 });
  for (let i = 0; i < 4; i++) cabin.block(cx, 1.0 + i * 0.85, cz + 2.31, 6.5, 0.14, 0.05, '#4a3122');
  for (let i = 0; i < 5; i++) cabin.block(cx, 4.1 + i * 0.55, cz, 7.4 - i * 1.55, 0.6, 5.4, C.roof, { jitter: 0.06 });
  cabin.block(cx - 2.1, 4.1, cz - 0.8, 0.8, 2.8, 0.8, C.stone);
  cabin.block(cx + 0.2, 0.7, cz + 2.32, 1.0, 1.9, 0.08, '#2b1c14');
  const pierZ = -5.2, pierFrom = -15, pierTo = -7.6;
  for (let x = pierFrom; x < pierTo; x += 0.68) cabin.box(x, 0.52, pierZ - 0.95, 0.58, 0.16, 1.9, C.woodLight, { jitter: 0.14 });
  for (let x = pierFrom + 0.3; x < pierTo; x += 2.4) {
    cabin.block(x, -1.2, pierZ - 1.0, 0.26, 1.9, 0.26, C.wood);
    cabin.block(x, -1.2, pierZ + 1.0, 0.26, 1.9, 0.26, C.wood);
  }
  const lampX = pierTo - 0.2, lampZ = pierZ + 1.0;
  cabin.block(lampX, -1.2, lampZ, 0.22, 4.0, 0.22, C.wood);
  scene.add(cabin.mesh(solid));

  const windowMat = glowMaterial(C.window, 1);
  const lampMat = glowMaterial(C.lamp, 1);
  const glow = new VoxelBuilder();
  glow.block(cx - 1.7, 1.7, cz + 2.33, 1.0, 0.9, 0.06, '#ffffff');
  glow.block(cx + 1.9, 1.7, cz + 2.33, 1.0, 0.9, 0.06, '#ffffff');
  scene.add(glow.mesh(windowMat));
  const lampB = new VoxelBuilder(); lampB.block(lampX, 2.8, lampZ, 0.42, 0.5, 0.42, '#ffffff');
  scene.add(lampB.mesh(lampMat));

  const bulbs = new VoxelBuilder();
  const a = new THREE.Vector3(cx + 3.2, 3.9, cz + 2.4), b = new THREE.Vector3(lampX, 3.2, lampZ);
  const wirePts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 1.1;
    wirePts.push(p);
    if (i > 0 && i < 14) bulbs.block(p.x, p.y - 0.18, p.z, 0.14, 0.16, 0.14, '#ffffff');
  }
  const bulbMat = glowMaterial('#ffb35c', 1);
  scene.add(bulbs.mesh(bulbMat));
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePts), new THREE.LineBasicMaterial({ color: 0x15110f })));

  // ---- boat + fisherman (fishing toward the open water on the right) ----
  const boat = new THREE.Group();
  const hull = new VoxelBuilder();
  hull.box(-2.2, 0.0, -0.62, 4.4, 0.32, 1.24, C.wood);
  hull.box(-2.25, 0.2, -0.72, 4.5, 0.5, 0.14, C.woodLight, { jitter: 0.08 });
  hull.box(-2.25, 0.2, 0.58, 4.5, 0.5, 0.14, C.woodLight, { jitter: 0.08 });
  hull.box(2.2, 0.12, -0.6, 0.55, 0.85, 1.2, C.wood);
  hull.box(-2.6, 0.12, -0.6, 0.4, 0.72, 1.2, C.wood);
  hull.box(-0.2, 0.3, -0.6, 0.5, 0.1, 1.2, C.woodLight);
  hull.box(-2.5, 0.95, -0.06, 0.12, 0.9, 0.12, '#2b1c14');
  boat.add(hull.mesh(solid));
  const oars = [];
  for (const side of [-1, 1]) {                                  // oars pivot on the gunwales
    const ob = new VoxelBuilder();
    ob.box(-0.04, -0.04, 0, 0.08, 0.08, 2.3, '#4a2f20');
    ob.box(-0.05, -0.05, 1.9, 0.1, 0.1, 0.55, '#5e3f2b');
    const o = ob.mesh(solid); o.position.set(-0.4, 0.7, side * 0.7); o.scale.z = side;
    o.userData.side = side; boat.add(o); oars.push(o);
  }
  const body = new VoxelBuilder();
  body.box(-1.1, 0.32, -0.32, 0.75, 0.35, 0.64, '#2a2a30');
  body.box(-1.33, 0.62, -0.34, 0.78, 0.95, 0.68, C.coat);
  body.box(-0.7, 1.05, -0.1, 0.55, 0.22, 0.22, C.coat);
  boat.add(body.mesh(solid));

  // head on its own pivot so it can turn to the player; eyes + lids for expressions
  const head = new THREE.Group();
  head.position.set(-0.94, 1.82, 0);
  const hb = new VoxelBuilder();
  hb.box(-0.26, -0.25, -0.25, 0.52, 0.5, 0.5, C.skin);
  hb.box(-0.45, 0.24, -0.45, 0.9, 0.08, 0.9, C.hat);
  hb.box(-0.28, 0.31, -0.25, 0.56, 0.32, 0.5, C.hat);
  hb.box(0.26, -0.08, -0.05, 0.08, 0.12, 0.1, '#a07a5e');
  head.add(hb.mesh(solid));
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf4efe6, fog: false });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x1a1410, fog: false });
  const lidMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(C.skin).multiplyScalar(0.85) });
  const eyes = new THREE.Group();
  const lids = [];
  for (const side of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.12), eyeMat);
    e.position.set(0.262, 0.04, side * 0.12);
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.06), pupilMat);
    p.position.set(0.27, 0.03, side * 0.12);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.14), lidMat);
    lid.position.set(0.272, 0.11, side * 0.12);
    lid.userData.side = side;
    eyes.add(e, p, lid); lids.push(lid);
  }
  head.add(eyes);
  boat.add(head);

  const rodB = new VoxelBuilder(); rodB.box(0, -0.04, -0.04, 4.6, 0.08, 0.08, '#6a4a2a');
  const rod = rodB.mesh(solid);
  rod.position.set(-0.6, 1.1, 0.0);
  rod.rotation.z = 0.62;
  boat.add(rod);
  const fishLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]),
    new THREE.LineBasicMaterial({ color: 0xc9d0e0, transparent: true, opacity: 0.18 }));
  scene.add(fishLine);
  const fishB = new VoxelBuilder();
  fishB.box(-0.09, -0.32, -0.05, 0.18, 0.5, 0.1, '#c9d3e2');
  fishB.box(-0.12, -0.48, -0.03, 0.24, 0.14, 0.06, '#9fb0c8');
  fishB.box(-0.05, 0.1, -0.04, 0.1, 0.08, 0.08, '#8090a8');
  const fish = fishB.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  fish.visible = false; fish.scale.setScalar(1.7); scene.add(fish);
  const splashes = [0, 1].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 32), new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.03; scene.add(m); m.userData.at = -99; return m;
  });
  let splashI = 0;
  function splash(x, z, t) { const m = splashes[splashI++ % 2]; m.position.x = x; m.position.z = z; m.userData.at = t; }
  const boatLampMat = glowMaterial(C.lamp, 1);
  const blB = new VoxelBuilder(); blB.box(-2.6, 0.62, -0.16, 0.32, 0.38, 0.32, '#ffffff');
  const boatLamp = blB.mesh(boatLampMat);
  boat.add(boatLamp);
  const lanternLight = new THREE.PointLight(0xffb866, 2, 14, 1.4);
  lanternLight.position.set(-2.3, 1.0, 0.6);
  boat.add(lanternLight);
  const PIER_SPOT = new THREE.Vector3(-9.8, 0, -2.7), FISH_SPOT = new THREE.Vector3(-5.2, 0, 1.2);
  boat.position.copy(PIER_SPOT);
  scene.add(boat);

  const pierLight = new THREE.PointLight(0xffb866, 2, 10, 1.6); pierLight.position.set(lampX, 3.0, lampZ + 0.4);
  const cabinLight = new THREE.PointLight(0xffc070, 2, 9, 1.6); cabinLight.position.set(cx, 2.2, cz + 3.2);
  scene.add(pierLight, cabinLight);

  // ---- foreground reeds ----
  const reedGroups = [];
  for (const [x0, z0, n] of [[-12, 18, 26], [15, 19.5, 18], [-14, 12, 10]]) {
    const r = new VoxelBuilder();
    for (let i = 0; i < n; i++) {
      const x = (rand() - 0.5) * 3.6, z = (rand() - 0.5) * 2.2, h = 1.6 + rand() * 2.6;
      r.box(x, -0.5, z, 0.09, h, 0.09, C.reed, { jitter: 0.15 });
      if (rand() > 0.55) r.box(x - 0.05, h - 0.9, z - 0.05, 0.19, 0.55, 0.19, C.cattail);
    }
    const m = r.mesh(solid); m.position.set(x0, 0, z0); scene.add(m); reedGroups.push(m);
  }

  // ---- atmosphere ----
  const mists = [
    createMist({ width: 110, height: 5, position: new THREE.Vector3(0, 0, -18), seed: 1 }),
    createMist({ width: 300, height: 11, position: new THREE.Vector3(0, 0, -60), seed: 4 }),
    createMist({ width: 520, height: 30, position: new THREE.Vector3(0, 0, -128), seed: 9 }),
  ];
  const mistScale = [0.8, 1.0, 0.9];
  mists.forEach(m => scene.add(m.mesh));
  const motes = createMotes({ count: 42, size: 9, bounds: [
    new THREE.Box3(new THREE.Vector3(-20, 1, -12), new THREE.Vector3(-8, 4.5, -2)),
    new THREE.Box3(new THREE.Vector3(-16, 1, 6), new THREE.Vector3(-8, 3.5, 18)),
    new THREE.Box3(new THREE.Vector3(12, 0.8, 14), new THREE.Vector3(18, 3, 21)),
  ] });
  motes.uniforms.uPR.value = Math.min(window.devicePixelRatio || 1, 2);
  scene.add(motes.mesh);

  // ---- per-frame ----
  const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3();
  const tmp = new THREE.Vector3(), tip = new THREE.Vector3(), lampWorld = new THREE.Vector3(), headWorld = new THREE.Vector3();
  const res = new THREE.Vector2();
  const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), closePos = new THREE.Vector3(), closeLook = new THREE.Vector3();
  const look = { turn: 0, close: 0, shake: 0, sleep: 0 };
  const st = stage.story; let lastStory = 0;
  const keyRGB = new THREE.Color();

  /**
   * time: world time (stops when the world is frozen). tod: story progress 0..1.
   * story: the fisherman's progress 0..1 (follows the song).
   * react: { close 0..1 camera close-up, turn 0..1 head toward player, emotion, shake 0..1, lean 0..1, sleep 0..1 }
   */
  function update(time, dt, tod, react = {}, story = tod) {
    const p = pal.sample(tod);
    skyDir(stage.sunAzimuth, p.sunElev, sunDir);
    skyDir(stage.moonAzimuth, p.moonElev, moonDir);

    const u = sky.uniforms;
    u.uTime.value = time;
    u.uTop.value.copy(p.skyTop); u.uHorizon.value.copy(p.skyHorizon);
    u.uSwirl.value.copy(p.swirl); u.uSwirlAmt.value = p.swirlAmt; u.uStars.value = p.stars;
    u.uSunDir.value.copy(sunDir); u.uSunCol.value.copy(p.sunCol); u.uSunInt.value = p.sunInt * smoothstep(-0.05, 0.02, p.sunElev);
    u.uMoonDir.value.copy(moonDir); u.uMoonCol.value.copy(p.moonCol); u.uMoonInt.value = p.moonInt * smoothstep(-0.02, 0.06, p.moonElev);

    hemi.color.copy(p.hemiSky); hemi.groundColor.copy(p.hemiGround); hemi.intensity = p.hemiInt;
    sunL.position.copy(sunDir).multiplyScalar(100); sunL.color.copy(p.sunCol); sunL.intensity = p.sunLight;
    moonL.position.copy(moonDir).multiplyScalar(100); moonL.color.copy(p.moonCol); moonL.intensity = p.moonLight;
    scene.fog.color.copy(p.fog); scene.fog.near = p.fogNear; scene.fog.far = p.fogFar;
    core.renderer.toneMappingExposure = p.exposure;

    const flick = 1 + Math.sin(time * 7.3) * 0.04 + Math.sin(time * 13.1) * 0.03;
    lampMat.setIntensity(p.lantern * 2.2 * flick);
    const lit = seg(story, st.lantern[0], st.lantern[1]);
    const lightUp = lit * (1 + 1.5 * Math.max(0, 1 - Math.abs(story - st.lantern[1]) / 0.02));
    boatLampMat.setIntensity(p.lantern * 2.4 * flick * lightUp);
    bulbMat.setIntensity(p.lantern * 1.7);
    windowMat.setIntensity(p.windows * 1.8);
    lanternLight.intensity = p.lantern * 3.2 * flick * lightUp;
    pierLight.intensity = p.lantern * 2.4 * flick;
    cabinLight.intensity = p.windows * 2.2;

    // ---- the fisherman's story ----
    const out = easeInOut(seg(story, st.rowOut[0], st.rowOut[1])), home = easeInOut(seg(story, st.rowHome[0], st.rowHome[1]));
    const travel = out * (1 - home);
    boat.position.x = PIER_SPOT.x + (FISH_SPOT.x - PIER_SPOT.x) * travel;
    boat.position.z = PIER_SPOT.z + (FISH_SPOT.z - PIER_SPOT.z) * travel;
    const rowing = (story > st.rowOut[0] && story < st.rowOut[1]) || (story > st.rowHome[0] && story < st.rowHome[1]);
    boat.rotation.y = rowing ? Math.sin(time * 1.2) * 0.04 : 0;
    for (const o of oars) {
      const r = rowing ? time * 2.6 : 0;
      o.rotation.y = rowing ? Math.sin(r) * 0.55 * o.userData.side : -0.9 * o.userData.side;   // stowed along the boat when not rowing
      o.rotation.x = rowing ? (0.35 + Math.cos(r) * 0.18) * o.userData.side : 0.1 * o.userData.side;
    }
    const cast = seg(story, st.cast[0], st.cast[1]);
    const castSwing = cast < 1 ? Math.sin(cast * Math.PI) * 0.5 : 0;           // swings back, then out
    const biting = story > st.bite[0] && story < st.reel[1];
    const reel = seg(story, st.reel[0], st.reel[1]), released = seg(story, st.release[0], st.release[1]);
    const holding = story >= st.reel[1] && story < st.release[1];
    rod.rotation.z = 1.35 + (0.62 - 1.35) * easeInOut(cast) + castSwing
      - (biting ? 0.12 + Math.sin(time * 11) * 0.05 * (1 - reel) : 0) + (holding ? 0.35 : 0) + reel * 0.35 * (story < st.reel[1] ? 1 : 0);
    fishLine.visible = cast > 0.8 && home < 0.05;
    if (story >= st.cast[1] && lastStory < st.cast[1]) splash(tip.x, tip.z, time);
    if (story >= st.bite[0] && lastStory < st.bite[0]) splash(tip.x, tip.z, time);
    if (story >= st.release[1] && lastStory < st.release[1]) splash(tip.x, tip.z, time);
    lastStory = story;
    for (const m of splashes) {
      const k = (time - m.userData.at) / 1.6;
      m.material.opacity = k >= 0 && k < 1 ? 0.5 * (1 - k) : 0;
      m.scale.setScalar(0.3 + k * 1.6);
    }

    boat.position.y = Math.sin(time * 0.9) * 0.06;
    boat.rotation.z = Math.sin(time * 0.7) * 0.02;
    boat.rotation.x = Math.sin(time * 0.55 + 1) * 0.015;
    reedGroups.forEach((g, i) => { g.rotation.z = Math.sin(time * 0.6 + i) * 0.025; g.rotation.x = Math.sin(time * 0.45 + i * 2) * 0.015; });
    mists.forEach((m, i) => { m.uniforms.uTime.value = time; m.uniforms.uCol.value.copy(p.mist); m.uniforms.uAmt.value = p.mistAmt * mistScale[i]; });
    motes.uniforms.uTime.value = time; motes.uniforms.uAmt.value = p.motes;

    // ---- character reactions (real time, so he can move while the world is frozen) ----
    const k = 1 - Math.exp(-dt * 4);
    look.turn += ((react.turn ?? 0) - look.turn) * k;
    // the camera also leans in a little for the story's big moments (the catch, the moon)
    const focus = Math.max(story > st.bite[0] && story < st.release[1] + 0.02 ? 0.32 : 0, story > st.lookUp[0] && story < st.lookUp[1] ? 0.18 : 0);
    look.close += (Math.max(react.close ?? 0, focus) - look.close) * (1 - Math.exp(-dt * 1.6));
    look.shake = Math.max(react.shake ?? 0, look.shake - dt * 3);
    look.sleep += ((react.sleep ?? 0) - look.sleep) * (1 - Math.exp(-dt * 1.2));
    const lookUp = seg(story, st.lookUp[0], st.lookUp[0] + 0.03) * (1 - seg(story, st.lookUp[1] - 0.02, st.lookUp[1]));
    const watchFish = holding ? 1 : 0;
    // head faces +x (along the rod); turning by +π/2 around y points the face at the camera (+z)
    head.rotation.y = -Math.PI / 2 * look.turn + Math.sin(time * 0.4) * 0.05 * (1 - look.turn);
    head.rotation.z = 0.08 * look.turn + 0.45 * lookUp * (1 - look.turn) + 0.15 * watchFish - 0.55 * look.sleep
      + Math.sin(performance.now() / 1000 * 1.1) * 0.03 * look.sleep;
    const emo = react.emotion ?? 'sad';
    const blink = (Math.sin(performance.now() / 1000 * 1.7) > 0.985) ? 1 : 0;
    for (const lid of lids) {
      const drop = look.sleep > 0.5 || blink ? 0.09 : emo === 'sad' ? 0.035 : emo === 'angry' ? 0.03 : emo === 'surprised' ? -0.04 : 0;
      lid.position.y = 0.11 - drop;
      lid.rotation.x = emo === 'sad' ? -0.35 * lid.userData.side : emo === 'angry' ? 0.4 * lid.userData.side : 0;
    }
    eyes.visible = look.turn > 0.3 || look.close > 0.2 || look.sleep > 0.3;

    // camera: wide shot ↔ close-up on his face
    head.getWorldPosition(headWorld);
    closeLook.copy(headWorld).add(tmp.set(0.7, -0.1, 0));        // face sits left of centre, clear of the keys
    closePos.copy(headWorld).add(tmp.set(0.9, 0.3, 4.2 - (react.lean ?? 0) * 0.9));
    const c = easeInOut(look.close);
    camPos.copy(CAM_POS).lerp(closePos, c);
    camLook.copy(CAM_LOOK).lerp(closeLook, c);
    if (look.shake > 0) camPos.add(tmp.set((Math.random() - 0.5), (Math.random() - 0.5), 0).multiplyScalar(look.shake * 0.08));
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    // fishing line from rod tip to the water
    rod.updateWorldMatrix(true, false);
    tip.set(4.6, 0, 0).applyMatrix4(rod.matrixWorld);
    const pos = fishLine.geometry.attributes.position;
    let endY = 0.02;
    fish.visible = (story > st.reel[0] + 0.01 && story < st.release[1]) && fishLine.visible;
    if (fish.visible) {
      const rise = story < st.reel[1] ? easeInOut(reel) : 1;
      const fall = released;
      endY = Math.max(-0.4, (tip.y - 1.6) * rise - fall * (tip.y + 1));
      fish.position.set(tip.x + 0.2, endY - 0.05, tip.z + 0.2);
      fish.rotation.z = Math.sin(time * 6) * 0.35 * (1 - fall); fish.rotation.y = time * 1.5;
      if (fall > 0.6) fish.visible = false;
    }
    pos.setXYZ(0, tip.x, tip.y, tip.z); pos.setXYZ(1, tip.x + 0.2, endY, tip.z + 0.2); pos.needsUpdate = true;

    // water + reflections
    const w = water.uniforms;
    core.renderer.getDrawingBufferSize(res); w.uRes.value.copy(res);
    w.uTime.value = time; w.uCam.value.copy(camera.position);
    w.uDeep.value.copy(p.waterDeep); w.uHorizon.value.copy(p.waterHorizon);
    w.uFog.value.copy(p.fog); w.uFogNear.value = p.fogNear; w.uFogFar.value = p.fogFar * 1.1;
    camera.updateMatrixWorld();
    tmp.set(moonDir.x, 0, moonDir.z).normalize().multiplyScalar(260).add(camera.position).setY(0);
    setReflection(w, 0, camera, tmp, p.moonCol, 0.55 * u.uMoonInt.value, 0.62, 0.012);
    tmp.set(sunDir.x, 0, sunDir.z).normalize().multiplyScalar(260).add(camera.position).setY(0);
    setReflection(w, 1, camera, tmp, p.sunCol, 0.45 * u.uSunInt.value, 0.62, 0.03);
    boatLamp.getWorldPosition(lampWorld).setY(0);
    setReflection(w, 2, camera, lampWorld, boatLampMat.userData.base, 0.5 * p.lantern * lit, 0.16 * (1 - c), 0.006);
    setReflection(w, 3, camera, tmp.set(lampX, 0, lampZ), lampMat.userData.base, 0.4 * p.lantern, 0.2 * (1 - c), 0.005);

    keyRGB.copy(p.keyColour).convertLinearToSRGB();
    return { keyColour: `${Math.round(keyRGB.r * 255)},${Math.round(keyRGB.g * 255)},${Math.round(keyRGB.b * 255)}` };
  }

  /** Where the speech bubble should point (just above the hat), in world space. */
  function speaker(target = new THREE.Vector3()) { return head.getWorldPosition(target).add(tmp.set(0, 0.75, 0)); }

  return { update, speaker };
}

const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const easeInOut = t => t * t * (3 - 2 * t);
const seg = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
