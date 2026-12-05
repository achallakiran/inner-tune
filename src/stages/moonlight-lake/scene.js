// Moonlight Lake: a minimal voxel diorama. Few chunky shapes; light, mist and water do the work.
// Composition: boat + lantern on the left, cabin + pier lights on the right, open dark water in the
// centre (where the play grid sits), layered hills and a painted sky behind.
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

export function buildScene(core, stage) {
  const { scene, camera } = core;
  setSeed(7);
  const pal = createPalette(stage.palette);
  const solid = solidMaterial();

  camera.position.set(0, 8.2, 31);
  camera.lookAt(0, 4.4, -14);

  // ---- sky, water, fog ----
  const sky = createSky();
  scene.add(sky.mesh);
  const water = createWater();
  scene.add(water.mesh);
  scene.fog = new THREE.Fog(0x000000, 30, 240);

  // ---- lights ----
  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
  const sunL = new THREE.DirectionalLight(0xffa760, 1);
  const moonL = new THREE.DirectionalLight(0xc9d4f5, 1);
  scene.add(hemi, sunL, moonL, sunL.target, moonL.target);

  // ---- land ----
  const land = new VoxelBuilder();
  const wob = z => Math.sin(z * 0.35) * 1.2 + Math.sin(z * 0.9 + 1.3) * 0.6;
  for (let z = -22; z < 26; z += 1.5) {                       // left shore
    const edge = -12.5 - wob(z) - Math.max(0, -z) * 0.12;
    land.box(-70, -1, z, 70 + edge, 1.7, 1.5, C.dirt, { top: C.grass, jitter: 0.06 });
    land.box(edge, -1, z, 0.7 + rand() * 0.9, 1.25, 1.5, C.mud, { jitter: 0.08 });
  }
  for (let z = -48; z < 26; z += 1.5) {                       // right shore
    const edge = 11 + wob(z + 9) * 0.9 + Math.max(0, -z - 10) * -0.05;
    land.box(edge, -1, z, 80, 1.7, 1.5, C.dirt, { top: C.grass, jitter: 0.06 });
    land.box(edge - 0.6 - rand() * 0.8, -1, z, 1.4, 1.2, 1.5, C.mud, { jitter: 0.08 });
  }
  for (let x = -160; x < 160; x += 6) {                       // far shore strip
    land.box(x, -1, -82, 6, 1.6 + rand() * 0.7, 22, C.dirt, { top: C.grass, jitter: 0.1 });
  }
  for (const [x, z, s] of [[-12.8, 6, 0.9], [-11.6, 9.5, 0.6], [10.2, 2, 0.8], [9.6, -14, 1.1], [-14.5, -10, 1.2], [3, -40, 1.4]]) {
    land.block(x, -0.6, z, s * 1.4, s * 1.1, s, C.rock, { top: '#6b6c75' });
    land.block(x + s * 0.7, -0.6, z + 0.4, s * 0.8, s * 0.7, s * 0.7, C.rockDark);
  }
  for (const [x, z] of [[-10.6, 12], [-9.2, 13.4], [-10.1, 15.1], [8.4, 14.5]]) land.block(x, 0.01, z, 0.9, 0.05, 0.8, C.lily);
  scene.add(land.mesh(solid));

  // ---- trees ----
  const trees = new VoxelBuilder();
  function pine(x, y, z, h, col = C.pine) {
    trees.block(x, y, z, h * 0.09, h * 0.25, h * 0.09, C.trunk);
    const tiers = 4;
    for (let i = 0; i < tiers; i++) {
      const w = h * (0.42 - i * 0.085), th = h * 0.2;
      trees.block(x, y + h * 0.18 + i * h * 0.17, z, w, th, w, i % 2 ? C.pineDark : col, { jitter: 0.08 });
    }
    trees.block(x, y + h * 0.86, z, h * 0.06, h * 0.14, h * 0.06, col);
  }
  for (const [x, z, h] of [[-24, 6, 7.5], [-28, -1, 9], [-19, -9, 6], [-32, -12, 10], [-23, -19, 7], [-36, 8, 10]]) pine(x, 0.7, z, h);
  for (const [x, z, h] of [[24, -15, 8], [29, -6, 10], [22, -24, 7], [33, -18, 11], [22, 5, 5.5], [28, 11, 8]]) pine(x, 0.7, z, h);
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

  // ---- cabin + pier ----
  const cabin = new VoxelBuilder();
  const cx = 17.5, cz = -9;
  cabin.block(cx, 0.7, cz, 6.4, 3.4, 4.6, C.wood, { jitter: 0.03 });
  for (let i = 0; i < 4; i++) cabin.block(cx, 1.0 + i * 0.85, cz + 2.31, 6.5, 0.14, 0.05, '#4a3122');
  for (let i = 0; i < 5; i++) cabin.block(cx, 4.1 + i * 0.55, cz, 7.4 - i * 1.55, 0.6, 5.4, C.roof, { jitter: 0.06 });
  cabin.block(cx + 2.1, 4.1, cz - 0.8, 0.8, 2.8, 0.8, C.stone);
  cabin.block(cx - 0.2, 0.7, cz + 2.32, 1.0, 1.9, 0.08, '#2b1c14');
  // pier toward the boat
  for (let x = 13.2; x > 3.6; x -= 0.68) cabin.box(x - 0.58, 0.52, -4.1, 0.58, 0.16, 1.9, C.woodLight, { jitter: 0.14 });
  for (let x = 13; x > 3.5; x -= 2.6) {
    cabin.block(x, -1.2, -4.2, 0.26, 1.9, 0.26, C.wood);
    cabin.block(x, -1.2, -2.2, 0.26, 1.9, 0.26, C.wood);
  }
  cabin.block(3.9, -1.2, -2.2, 0.22, 4.0, 0.22, C.wood);  // lantern post
  scene.add(cabin.mesh(solid));

  const windowMat = glowMaterial(C.window, 1);
  const lampMat = glowMaterial(C.lamp, 1);
  const glow = new VoxelBuilder();
  glow.block(cx - 1.9, 1.7, cz + 2.33, 1.0, 0.9, 0.06, '#ffffff');
  glow.block(cx + 1.6, 1.7, cz + 2.33, 1.0, 0.9, 0.06, '#ffffff');
  const windows = glow.mesh(windowMat);
  scene.add(windows);
  const pierLamp = new VoxelBuilder().block(3.9, 2.8, -2.2, 0.42, 0.5, 0.42, '#ffffff').mesh(lampMat);
  scene.add(pierLamp);

  // string lights from the cabin eave to the pier lantern
  const bulbs = new VoxelBuilder();
  const a = new THREE.Vector3(cx - 3.2, 3.9, cz + 2.4), b = new THREE.Vector3(3.9, 3.2, -2.2);
  const wirePts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 1.1;
    wirePts.push(p);
    if (i > 0 && i < 14) bulbs.block(p.x, p.y - 0.18, p.z, 0.14, 0.16, 0.14, '#ffffff');
  }
  const bulbMat = glowMaterial('#ffb35c', 1);
  scene.add(bulbs.mesh(bulbMat));
  scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(wirePts), new THREE.LineBasicMaterial({ color: 0x15110f })));

  // ---- boat + fisherman ----
  const boat = new THREE.Group();
  const hull = new VoxelBuilder();
  hull.box(-2.2, 0.0, -0.62, 4.4, 0.32, 1.24, C.wood);
  hull.box(-2.25, 0.2, -0.72, 4.5, 0.5, 0.14, C.woodLight, { jitter: 0.08 });
  hull.box(-2.25, 0.2, 0.58, 4.5, 0.5, 0.14, C.woodLight, { jitter: 0.08 });
  hull.box(-2.75, 0.12, -0.6, 0.55, 0.85, 1.2, C.wood);
  hull.box(2.2, 0.12, -0.6, 0.4, 0.72, 1.2, C.wood);
  hull.box(-0.3, 0.3, -0.6, 0.5, 0.1, 1.2, C.woodLight);
  hull.box(-1.6, 0.62, -0.75, 2.6, 0.08, 0.08, '#4a2f20');                  // resting oar
  hull.box(-2.7, 0.95, -0.06, 0.12, 0.9, 0.12, '#2b1c14');                    // lantern hook
  boat.add(hull.mesh(solid));
  const man = new VoxelBuilder();
  man.box(0.35, 0.32, -0.32, 0.75, 0.35, 0.64, '#2a2a30');                     // legs
  man.box(0.55, 0.62, -0.34, 0.78, 0.95, 0.68, C.coat);                        // body
  man.box(0.66, 1.57, -0.25, 0.52, 0.5, 0.5, C.skin);                          // head
  man.box(0.48, 2.06, -0.43, 0.9, 0.08, 0.86, C.hat);                          // hat brim
  man.box(0.66, 2.13, -0.25, 0.55, 0.32, 0.5, C.hat);                          // hat crown
  man.box(0.2, 1.05, -0.1, 0.5, 0.22, 0.22, C.coat);                           // arm toward rod
  const fisherman = man.mesh(solid);
  boat.add(fisherman);
  const rod = new VoxelBuilder().box(0, -0.04, -0.04, 4.6, 0.08, 0.08, '#6a4a2a').mesh(solid);
  rod.position.set(0.25, 1.1, 0.0);
  rod.rotation.z = Math.PI - 0.62;
  boat.add(rod);
  const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const fishLine = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xc9d0e0, transparent: true, opacity: 0.18 }));
  scene.add(fishLine);
  const boatLampMat = glowMaterial(C.lamp, 1);
  const boatLamp = new VoxelBuilder().box(-2.82, 0.62, -0.16, 0.32, 0.38, 0.32, '#ffffff').mesh(boatLampMat);
  boat.add(boatLamp);
  const lanternLight = new THREE.PointLight(0xffb866, 2, 14, 1.4);
  lanternLight.position.set(-2.6, 0.9, 0.4);
  boat.add(lanternLight);
  boat.position.set(-8.6, 0, 3.6);
  scene.add(boat);

  const pierLight = new THREE.PointLight(0xffb866, 2, 10, 1.6);
  pierLight.position.set(3.9, 3.0, -1.8);
  const cabinLight = new THREE.PointLight(0xffc070, 2, 9, 1.6);
  cabinLight.position.set(cx, 2.2, cz + 3.2);
  scene.add(pierLight, cabinLight);

  // ---- foreground reeds (dark silhouettes that frame the bottom corners) ----
  const reedGroups = [];
  for (const [x0, z0, n] of [[-11.5, 18, 26], [10.5, 19, 20], [-13.5, 13, 10]]) {
    const r = new VoxelBuilder();
    for (let i = 0; i < n; i++) {
      const x = (rand() - 0.5) * 3.6, z = (rand() - 0.5) * 2.2, h = 1.6 + rand() * 2.6;
      r.box(x, -0.5, z, 0.09, h, 0.09, C.reed, { jitter: 0.15 });
      if (rand() > 0.55) r.box(x - 0.05, h - 0.9, z - 0.05, 0.19, 0.55, 0.19, C.cattail);
    }
    const m = r.mesh(solid);
    m.position.set(x0, 0, z0);
    scene.add(m);
    reedGroups.push(m);
  }

  // ---- atmosphere ----
  const mists = [
    createMist({ width: 110, height: 5, position: new THREE.Vector3(0, 0, -16), seed: 1 }),
    createMist({ width: 300, height: 11, position: new THREE.Vector3(0, 0, -60), seed: 4 }),
    createMist({ width: 520, height: 30, position: new THREE.Vector3(0, 0, -128), seed: 9 }),
  ];
  const mistScale = [0.8, 1.0, 0.9];
  mists.forEach(m => scene.add(m.mesh));
  const motes = createMotes({
    count: 42, size: 9,
    bounds: [
      new THREE.Box3(new THREE.Vector3(-18, 1, 4), new THREE.Vector3(-9, 4, 18)),
      new THREE.Box3(new THREE.Vector3(5, 1, -8), new THREE.Vector3(14, 4.5, 4)),
      new THREE.Box3(new THREE.Vector3(8, 0.8, 14), new THREE.Vector3(13, 3, 20)),
    ],
  });
  motes.uniforms.uPR.value = Math.min(window.devicePixelRatio || 1, 2);
  scene.add(motes.mesh);

  // ---- per-frame ----
  const sunDir = new THREE.Vector3(), moonDir = new THREE.Vector3();
  const tmp = new THREE.Vector3(), tip = new THREE.Vector3(), lampWorld = new THREE.Vector3();
  const res = new THREE.Vector2();

  function update(time, dt, tod) {
    const p = pal.sample(tod);
    skyDir(stage.sunAzimuth, p.sunElev, sunDir);
    skyDir(stage.moonAzimuth, p.moonElev, moonDir);

    const u = sky.uniforms;
    u.uTime.value = time;
    u.uTop.value.copy(p.skyTop); u.uHorizon.value.copy(p.skyHorizon);
    u.uSwirl.value.copy(p.swirl); u.uSwirlAmt.value = p.swirlAmt; u.uStars.value = p.stars;
    u.uSunDir.value.copy(sunDir); u.uSunCol.value.copy(p.sunCol); u.uSunInt.value = p.sunInt * smoothstep(-0.05, 0.02, p.sunElev);
    u.uMoonDir.value.copy(moonDir); u.uMoonCol.value.copy(p.moonCol); u.uMoonInt.value = p.moonInt * smoothstep(-0.02, 0.06, p.moonElev);
    sky.mesh.position.copy(camera.position);

    hemi.color.copy(p.hemiSky); hemi.groundColor.copy(p.hemiGround); hemi.intensity = p.hemiInt;
    sunL.position.copy(sunDir).multiplyScalar(100); sunL.color.copy(p.sunCol); sunL.intensity = p.sunLight;
    moonL.position.copy(moonDir).multiplyScalar(100); moonL.color.copy(p.moonCol); moonL.intensity = p.moonLight;
    scene.fog.color.copy(p.fog); scene.fog.near = p.fogNear; scene.fog.far = p.fogFar;
    core.renderer.toneMappingExposure = p.exposure;

    const flick = 1 + Math.sin(time * 7.3) * 0.04 + Math.sin(time * 13.1) * 0.03;
    lampMat.setIntensity(p.lantern * 2.2 * flick);
    boatLampMat.setIntensity(p.lantern * 2.4 * flick);
    bulbMat.setIntensity(p.lantern * 1.7);
    windowMat.setIntensity(p.windows * 1.8);
    lanternLight.intensity = p.lantern * 3.2 * flick;
    pierLight.intensity = p.lantern * 2.4 * flick;
    cabinLight.intensity = p.windows * 2.2;

    // gentle life: boat bob, reeds sway, mist drift
    boat.position.y = Math.sin(time * 0.9) * 0.06;
    boat.rotation.z = Math.sin(time * 0.7) * 0.02;
    boat.rotation.x = Math.sin(time * 0.55 + 1) * 0.015;
    reedGroups.forEach((g, i) => { g.rotation.z = Math.sin(time * 0.6 + i) * 0.025; g.rotation.x = Math.sin(time * 0.45 + i * 2) * 0.015; });
    mists.forEach((m, i) => { m.uniforms.uTime.value = time; m.uniforms.uCol.value.copy(p.mist); m.uniforms.uAmt.value = p.mistAmt * mistScale[i]; });
    motes.uniforms.uTime.value = time; motes.uniforms.uAmt.value = p.motes;

    // fishing line from rod tip to the water
    rod.updateWorldMatrix(true, false);
    tip.set(4.6, 0, 0).applyMatrix4(rod.matrixWorld);
    const pos = fishLine.geometry.attributes.position;
    pos.setXYZ(0, tip.x, tip.y, tip.z); pos.setXYZ(1, tip.x + 0.3, 0.02, tip.z + 0.2); pos.needsUpdate = true;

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
    setReflection(w, 2, camera, lampWorld, boatLampMat.userData.base, 0.5 * p.lantern, 0.16, 0.006);
    setReflection(w, 3, camera, tmp.set(3.9, 0, -2.2), lampMat.userData.base, 0.4 * p.lantern, 0.2, 0.005);
  }

  return { update, palette: pal };
}

const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
