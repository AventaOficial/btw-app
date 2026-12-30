import * as THREE from 'three';

export type InkUniforms = {
  uTime: { value: number };
  uBoil: { value: number };
  uRim: { value: number };
};

const VERT_HEAD = /* glsl */`
varying vec3 vBtwWorld;
varying vec3 vBtwNormal;
`;

const VERT_BODY = /* glsl */`
vBtwWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
vBtwNormal = normalize(mat3(modelMatrix) * objectNormal);
`;

const FRAG_HEAD = /* glsl */`
uniform float uTime;
uniform float uBoil;
uniform float uRim;
varying vec3 vBtwWorld;
varying vec3 vBtwNormal;

float inkHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float inkNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = inkHash(i);
  float b = inkHash(i + vec2(1.0, 0.0));
  float c = inkHash(i + vec2(0.0, 1.0));
  float d = inkHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float inkFbm(vec2 p) {
  return inkNoise(p) * 0.57 + inkNoise(p * 2.13 + 17.2) * 0.28 + inkNoise(p * 4.27 + 9.1) * 0.15;
}
`;

const FRAG_BODY = /* glsl */`
{
  vec3 n = normalize(vBtwNormal);
  vec3 viewDir = normalize(cameraPosition - vBtwWorld);
  vec3 keyDir = normalize(vec3(0.82, 0.74, 0.28));
  vec3 fillDir = normalize(vec3(-0.62, 0.22, 0.74));
  vec3 rimDir = normalize(vec3(0.18, 0.42, -0.88));
  float ndl = clamp(dot(n, keyDir), 0.0, 1.0);
  float fill = clamp(dot(n, fillDir), 0.0, 1.0);
  float back = clamp(dot(n, rimDir), 0.0, 1.0);
  float wrap = clamp(dot(n, keyDir) * 0.5 + 0.5, 0.0, 1.0);
  float lum = clamp(ndl * 0.78 + fill * 0.28 + wrap * 0.12 + back * 0.08, 0.0, 1.0);

  float fres = pow(1.0 - clamp(abs(dot(n, viewDir)), 0.0, 1.0), 2.05);
  float rim = smoothstep(0.34, 0.92, fres) * (0.55 + 0.45 * uRim);

  float tick = floor(uTime * 15.0);
  vec2 p = gl_FragCoord.xy;
  float boil = uBoil * (inkHash(floor(p * 0.31) + tick) - 0.5);
  p += vec2(boil * 0.7, boil * 0.28);

  float lineId = floor(p.y / 2.35);
  float tilt = (inkHash(vec2(lineId, 3.7)) - 0.5) * 0.07;
  float wobble = (inkFbm(vec2(p.x * 0.028, lineId * 0.17 + tick * 0.03)) - 0.5) * 1.35;
  float y = p.y + p.x * tilt + wobble + boil * 0.28;
  float gap = 2.35;
  float phase = abs(fract(y / gap) - 0.5);

  float dens = smoothstep(0.08, 0.74, lum);
  float width = mix(0.05, 0.47, dens);
  float aa = 0.045;
  float stroke = 1.0 - smoothstep(width, width + aa, phase);

  if (lum < 0.11) stroke = 0.0;
  else if (lum < 0.22) stroke *= smoothstep(0.11, 0.22, lum);

  float ink = max(stroke, rim);
  if (lum > 0.9 && dens > 0.82) ink = max(ink, stroke);

  gl_FragColor = vec4(vec3(ink), 1.0);
}
`;

export function createInkUniforms(): InkUniforms {
  return {
    uTime: { value: 0 },
    uBoil: { value: 1 },
    uRim: { value: 0.78 },
  };
}

export function makeInkScribbleMaterial(uniforms: InkUniforms) {
  const material = new THREE.MeshLambertMaterial({
    color: 0xffffff,
    emissive: 0x000000,
  });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_HEAD}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${VERT_BODY}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_HEAD}`)
      .replace('#include <dithering_fragment>', `${FRAG_BODY}\n#include <dithering_fragment>`);
  };
  material.customProgramCacheKey = () => 'btw-ink-scribble-v2';
  material.needsUpdate = true;
  return material;
}
