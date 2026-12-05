// Painted night sky: gradient, slow brush-stroke swirls (Van Gogh-like), stars, sun and moon.
// Everything is drawn on the GPU, so the sky costs no geometry.
import * as THREE from 'three';
import { NOISE } from './noise.glsl.js';

export function createSky() {
  const uniforms = {
    uTime: { value: 0 },
    uTop: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() },
    uSwirl: { value: new THREE.Color() }, uSwirlAmt: { value: 0.5 },
    uStars: { value: 0.5 },
    uSunDir: { value: new THREE.Vector3(0, 0.1, -1) }, uSunCol: { value: new THREE.Color() }, uSunInt: { value: 0 },
    uMoonDir: { value: new THREE.Vector3(0, 0.3, -1) }, uMoonCol: { value: new THREE.Color() }, uMoonInt: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uSwirlAmt, uStars, uSunInt, uMoonInt;
      uniform vec3 uTop, uHorizon, uSwirl, uSunDir, uSunCol, uMoonDir, uMoonCol;
      varying vec3 vDir;
      ${NOISE}
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(uHorizon, uTop, smoothstep(-0.02, 0.55, h));

        // brush-stroke swirls, strongest in the mid sky and around the moon
        vec2 p = vec2(atan(d.x, -d.z) * 2.6, h * 5.0);
        vec2 q = p + 1.6 * vec2(fbm(p * 0.8 + uTime * 0.012), fbm(p * 0.8 + vec2(5.2, 1.3) - uTime * 0.01));
        float strokes = sin((q.x * 1.3 + q.y * 1.7 + fbm(q * 1.7) * 4.0) * 5.0) * 0.5 + 0.5;
        float md = dot(d, normalize(uMoonDir));
        float swirlMask = smoothstep(0.03, 0.22, h) * (1.0 - smoothstep(0.75, 1.0, h));
        swirlMask *= 0.55 + 0.9 * pow(max(md, 0.0), 6.0) * uMoonInt;
        float s = smoothstep(0.45, 0.95, strokes) * fbm(q * 1.3 + 3.0) * swirlMask;
        col = mix(col, uSwirl, clamp(s * uSwirlAmt * 1.4, 0.0, 0.7));

        // sun (dusk)
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunCol * uSunInt * (pow(sd, 6.0) * 0.35 + pow(sd, 60.0) * 0.6 + smoothstep(0.9990, 0.9995, sd) * 2.5);

        // moon: soft disc, halo, faint rim
        float disc = smoothstep(0.99935, 0.99955, md);
        col += uMoonCol * uMoonInt * (disc * 2.2 + pow(max(md, 0.0), 120.0) * 0.5 + pow(max(md, 0.0), 12.0) * 0.12);

        // stars: sparse, twinkling, fading toward the horizon and the moon
        vec2 sp = vec2(atan(d.z, d.x), asin(clamp(h, -1.0, 1.0))) * 70.0;
        vec2 cell = floor(sp); float r = hash21(cell);
        if (r > 0.975) {
          vec2 c = cell + 0.5 + (vec2(hash21(cell + 1.7), hash21(cell + 9.1)) - 0.5) * 0.6;
          float st = 1.0 - smoothstep(0.0, 0.16 + (r - 0.975) * 6.0, length(sp - c));
          float tw = 0.6 + 0.4 * sin(uTime * (1.0 + r * 3.0) + r * 40.0);
          col += vec3(1.0, 0.95, 0.85) * st * tw * uStars * smoothstep(0.04, 0.3, h) * (1.0 - smoothstep(0.96, 0.995, md));
        }
        col += (hash21(gl_FragCoord.xy + uTime) - 0.5) / 255.0; // dither against banding
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 24), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uniforms };
}

/** Direction from azimuth (radians, 0 = straight ahead into the scene) and elevation (-1..1 as sine). */
export function skyDir(azimuth, elevation, target = new THREE.Vector3()) {
  const c = Math.sqrt(Math.max(0, 1 - elevation * elevation));
  return target.set(Math.sin(azimuth) * c, elevation, -Math.cos(azimuth) * c).normalize();
}
