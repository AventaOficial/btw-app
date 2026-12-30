import * as THREE from 'three';

export type HatchUniforms = {
  uTime: { value: number };
  uBoil: { value: number };
  uRim: { value: number };
  uProgress: { value: number };
  uScan: { value: number };
  uMinY: { value: number };
  uMaxY: { value: number };
  uWire: { value: number };
};

const VERT_HEAD = /* glsl */`
varying vec3 vBtwWorld;
`;

const VERT_BODY = /* glsl */`
vBtwWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
`;

const FRAG_HEAD = /* glsl */`
uniform float uTime;
uniform float uBoil;
uniform float uRim;
uniform float uProgress;
uniform float uScan;
uniform float uMinY;
uniform float uMaxY;
uniform float uWire;
varying vec3 vBtwWorld;

float btwHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float btwHatch(vec2 p, float angle, float freq, float width) {
  float c = cos(angle);
  float s = sin(angle);
  float v = (p.x * c + p.y * s) * freq;
  float f = abs(fract(v) - 0.5);
  return smoothstep(width, width + 0.07, f);
}
`;

const FRAG_BODY = /* glsl */`
{
  if (uScan > 0.5) {
    float span = max(0.001, uMaxY - uMinY);
    float edge = mix(uMinY - 0.02, uMaxY + 0.04, clamp(uProgress, 0.0, 1.0));
    if (vBtwWorld.y > edge) discard;
    float glow = 1.0 - smoothstep(0.0, 0.045, abs(vBtwWorld.y - edge));
    gl_FragColor.rgb += vec3(glow * 0.85);
  }

  vec3 lit = gl_FragColor.rgb;
  float lum = clamp(dot(lit, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
  vec2 p = gl_FragCoord.xy;
  float boil = uBoil * (btwHash(floor(p * 0.35) + floor(uTime * 15.0)) - 0.5) * 1.4;
  p += vec2(boil, boil * 0.35);

  float hA = btwHatch(p, 0.02, 0.21, 0.17);
  float hB = btwHatch(p, 0.78, 0.27, 0.15);
  float hC = btwHatch(p, -0.62, 0.33, 0.13);
  float ink = 1.0;
  if (lum < 0.84) ink *= mix(0.22, 1.0, hA);
  if (lum < 0.62) ink *= mix(0.18, 1.0, hB);
  if (lum < 0.38) ink *= mix(0.12, 1.0, hC);
  if (lum < 0.16) ink *= 0.18;

  float ndv = abs(dot(normalize(normal), normalize(vViewPosition)));
  float fresnel = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.15);
  float rim = smoothstep(0.28, 0.92, fresnel) * (0.42 + 0.58 * uRim);

  vec3 engraved = vec3(ink) * mix(0.08, 1.0, smoothstep(0.04, 0.92, lum));
  engraved = mix(engraved, vec3(0.96), rim);
  if (lum > 0.9) engraved = vec3(1.0);
  if (uWire > 0.5) engraved = mix(vec3(0.62), vec3(0.95), lum);

  gl_FragColor.rgb = engraved;
  gl_FragColor.a = 1.0;
}
`;

export function createHatchUniforms(): HatchUniforms {
  return {
    uTime: { value: 0 },
    uBoil: { value: 1 },
    uRim: { value: 0.7 },
    uProgress: { value: 1 },
    uScan: { value: 0 },
    uMinY: { value: 0 },
    uMaxY: { value: 1 },
    uWire: { value: 0 },
  };
}

export function applyInkHatch(material: THREE.MeshStandardMaterial | THREE.MeshLambertMaterial, uniforms: HatchUniforms) {
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_HEAD}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${VERT_BODY}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_HEAD}`)
      .replace('#include <dithering_fragment>', `${FRAG_BODY}\n#include <dithering_fragment>`);
  };
  material.customProgramCacheKey = () => 'btw-ink-hatch-v1';
  material.needsUpdate = true;
  return material;
}

export function makeSolidHatchMaterial(uniforms: HatchUniforms, color = 0xd8d8dc) {
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.48,
    metalness: 0.12,
    emissive: 0x1a1a1e,
  });
  return applyInkHatch(material, uniforms);
}

export function makeWireHatchMaterial(color = 0xc8c8cc) {
  return new THREE.MeshBasicMaterial({
    color,
    wireframe: true,
    transparent: true,
    opacity: 0.72,
  });
}
