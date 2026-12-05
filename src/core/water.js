// Stylised still water: dark near the viewer, sky-tinted toward the horizon, faint ripple dashes,
// and broken reflection streaks for up to four lights (moon, sun, lantern, windows).
// Streaks are drawn in screen space, the way pixel artists paint them.
import * as THREE from 'three';
import { NOISE } from './noise.glsl.js';

export const MAX_REFLECTIONS = 4;

export function createWater(size = 800) {
  const uniforms = {
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uDeep: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() },
    uFog: { value: new THREE.Color() }, uFogNear: { value: 40 }, uFogFar: { value: 220 },
    uCam: { value: new THREE.Vector3() },
    uRipple: { value: 1 },
    // per light: x = screen x (0..1), y = screen y where it touches the water, z = streak length, w = width
    uL: { value: Array.from({ length: MAX_REFLECTIONS }, () => new THREE.Vector4(0, 0, 0, 0)) },
    // per light: rgb colour, a = intensity
    uLC: { value: Array.from({ length: MAX_REFLECTIONS }, () => new THREE.Vector4(0, 0, 0, 0)) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, fog: false,
    vertexShader: /* glsl */`
      varying vec3 vW;
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform float uTime, uFogNear, uFogFar, uRipple;
      uniform vec2 uRes;
      uniform vec3 uDeep, uHorizon, uFog, uCam;
      uniform vec4 uL[${MAX_REFLECTIONS}], uLC[${MAX_REFLECTIONS}];
      varying vec3 vW;
      ${NOISE}
      void main(){
        float dist = length(vW.xz - uCam.xz);
        float far = smoothstep(8.0, 150.0, dist);
        vec3 col = mix(uDeep, uHorizon, pow(far, 1.6) * 0.9);

        // faint horizontal ripple dashes, stronger in the middle distance
        float n = vnoise(vec2(vW.x * 0.18 + uTime * 0.05, vW.z * 1.4 + uTime * 0.25));
        float dash = smoothstep(0.66, 0.74, n) * (1.0 - far) * smoothstep(3.0, 14.0, dist);
        col += uHorizon * dash * 0.2 * uRipple;

        // reflection streaks
        vec2 uv = gl_FragCoord.xy / uRes;
        for (int i = 0; i < ${MAX_REFLECTIONS}; i++) {
          vec4 L = uL[i]; vec4 C = uLC[i];
          if (C.a <= 0.0 || L.z <= 0.0) continue;
          float down = L.y - uv.y;
          if (down < 0.0 || down > L.z) continue;
          float k = down / L.z;
          float wob = (vnoise(vec2(uv.y * 90.0, uTime * 0.7 + float(i) * 7.0)) - 0.5) * L.w * 2.2;
          float w = L.w * (0.6 + k * 2.4);
          float dx = abs(uv.x - L.x + wob);
          float body = 1.0 - smoothstep(w * 0.25, w, dx);
          float broken = smoothstep(0.32, 0.62, vnoise(vec2(uv.x * 55.0, uv.y * 210.0 - uTime * 1.1)));
          float fade = (1.0 - k) * (1.0 - k);
          col += C.rgb * C.a * body * mix(0.35, 1.0, broken) * fade;
        }

        col = mix(col, uFog, smoothstep(uFogNear, uFogFar, dist));
        col += (hash21(gl_FragCoord.xy + uTime) - 0.5) / 255.0;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const geo = new THREE.PlaneGeometry(size, size);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  return { mesh, uniforms };
}

const _v = new THREE.Vector3();
/** Project a world point that touches the water into the screen-space values the shader expects. */
export function setReflection(uniforms, i, camera, worldPoint, colour, intensity, length, width) {
  _v.copy(worldPoint).project(camera);
  uniforms.uL.value[i].set(_v.x * 0.5 + 0.5, _v.y * 0.5 + 0.5, length, width);
  uniforms.uLC.value[i].set(colour.r, colour.g, colour.b, _v.z < 1 ? intensity : 0);
}
