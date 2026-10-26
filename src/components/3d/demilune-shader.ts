// 📖 GetLayers gradient "Demilune" (getlayers.ai/?layer=demilune) — the shader,
// verbatim from the source except for the three-side integration: three
// prepends `#version 300 es` + precision and declares the output, so the
// source's `#version` / `precision` / `out vec4 fragColor` lines are dropped
// and the last line writes `gl_FragColor`. Every colour is a uniform fed from
// `CONFIG` in `demilune-gradient.tsx` — never recolour here.

/** Fullscreen quad: a [2,2] plane already spans clip space. */
export const DEMILUNE_VERT = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

/*
 * DEMILUNE — a soft source behind weather, and the cursor carries it.
 * The pointer IS the light: the source position is iMouse × uPointerFollow, so
 * the whole composition re-lights as the cursor moves, and the two-pole
 * follower (CPU side) makes the room keep brightening a beat after the hand
 * stops. The falloff is exponential in radius (no terminating edge); the
 * crescent is a second, offset falloff subtracted from the first; scattering
 * (uScatter) modulates the halo with slow fbm so the air has weather in it.
 */
export const DEMILUNE_FRAG = /* glsl */ `
uniform vec2  iResolution;
uniform float iTime;
uniform vec2  iMouse;
uniform vec2  iMouseVel;

uniform vec3  uBgColor, uColorA, uColorB, uColorC, uColorD;
uniform float uScale, uSpeed, uFlow, uWarp, uWarpScale, uRoughness, uLacunarity;
uniform float uHaloRadius, uCoreRadius, uHaloPower, uCrescent, uCrescentGap, uScatter;
uniform float uTilt, uSpread, uLightCurve, uAmount;
uniform float uContrast, uMidpoint, uGlow, uSink;
uniform float uGrain, uDither, uVignette;
uniform float uPointerRadius, uPointerFollow, uPointerBloom, uPointerSmear, uParallax;

#define OCTAVES 4

vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}

float snoise(vec2 p) {
  const float K1 = 0.366025404, K2 = 0.211324865;
  vec2 i = floor(p + (p.x + p.y) * K1);
  vec2 a = p - i + (i.x + i.y) * K2;
  float m = step(a.y, a.x);
  vec2 o = vec2(m, 1.0 - m);
  vec2 b = a - o + K2;
  vec2 c = a - 1.0 + 2.0 * K2;
  vec3 h = max(0.5 - vec3(dot(a, a), dot(b, b), dot(c, c)), 0.0);
  vec3 n = h * h * h * h * vec3(dot(a, hash2(i)), dot(b, hash2(i + o)), dot(c, hash2(i + 1.0)));
  return dot(n, vec3(70.0));
}

float fbm(vec2 p) {
  float v = 0.0, amp = 0.5;
  for (int i = 0; i < OCTAVES; i++) { v += amp * snoise(p); p *= uLacunarity; amp *= uRoughness; }
  return v;
}

vec3 ramp4(float t) {
  vec3 c = mix(uColorA, uColorB, smoothstep(0.00, 0.36, t));
  c = mix(c, uColorC, smoothstep(0.32, 0.70, t));
  c = mix(c, uColorD, smoothstep(0.66, 1.00, t));
  return c;
}

float triDither(vec2 fc) {
  float a = fract(sin(dot(fc, vec2(12.9898, 78.233))) * 43758.5453);
  float b = fract(sin(dot(fc + 17.0, vec2(12.9898, 78.233))) * 43758.5453);
  return (a + b - 1.0) / 255.0;
}

// House grain: integer hash, triangular, weighted into the midtones.
uniform float uGrainAnim;
float houseGrain(vec2 fc) {
  uvec2 q = uvec2(fc) * uvec2(1597334677u, 3812015801u)
          + uint(floor(iTime * 24.0 * uGrainAnim)) * 2654435769u;
  uint n = q.x ^ q.y; n = n * 1664525u + 1013904223u; n ^= n >> 16u; n *= 2246822519u; n ^= n >> 13u;
  float a = float(n & 0xffffu) / 65535.0;
  n *= 3266489917u; n ^= n >> 16u;
  float b = float(n & 0xffffu) / 65535.0;
  return a + b - 1.0;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * iResolution) / iResolution.y;
  float t = iTime * uSpeed;

  /* ---- the source, carried by the cursor ---- */
  vec2 sun = iMouse * uPointerFollow;
  vec2 ds = uv - sun;
  float swing = clamp(length(iMouseVel) * 10.0, 0.0, 1.0);

  // the halo lags along the direction of travel — a comet's worth, no more
  ds += iMouseVel * uPointerSmear * 3.0 * exp(-dot(ds, ds) * 1.2);

  vec2 p = (uv - sun * uParallax) * uScale;
  vec2 q = vec2(fbm(p * uWarpScale + vec2(0.0, t * uFlow)),
                fbm(p * uWarpScale + vec2(5.2, 1.3) - t * uFlow * 0.7));
  float weather = fbm(p + uWarp * q + vec2(t * 0.13, -t * 0.09));

  /* ---- exponential falloff: no terminating edge, ever ---- */
  float r = length(ds) * (1.0 + uScatter * weather * 0.55);
  float halo = exp(-pow(max(r, 0.0) / max(0.02, uHaloRadius), uHaloPower));
  float core = exp(-dot(ds, ds) / max(1e-4, uCoreRadius * uCoreRadius));

  // the limb: a second falloff offset away from the source, subtracted
  vec2 dc = ds + normalize(vec2(0.62, 0.78)) * uCrescentGap;
  float limb = exp(-pow(length(dc) / max(0.02, uHaloRadius * 0.92), uHaloPower));
  float lune = clamp(halo - limb * uCrescent, 0.0, 1.0);

  float bloom = core * (uPointerBloom + swing * 0.18);

  /* ---- the room the source hangs in ---- */
  float tilt = uTilt + iMouse.x * 0.20;
  float axis = dot(uv, vec2(-sin(tilt), cos(tilt)));
  float alt = pow(clamp(0.5 + axis * uSpread, 0.0, 1.0), uLightCurve);

  float f = clamp(alt * 0.55 + lune * 0.72 + bloom + weather * uAmount, 0.0, 1.0);
  f = clamp((f - uMidpoint) * uContrast + 0.5, 0.0, 1.0);

  vec3 col = ramp4(f);
  col += uColorD * uGlow * (core * 0.9 + pow(lune, 3.0) * 0.5);
  col = mix(uBgColor, col, smoothstep(0.0, max(0.01, uSink), f) * 0.92 + 0.08);

  col *= 1.0 - uVignette * dot(uv, uv);
  { float hgL = clamp(dot(col, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
    col += houseGrain(gl_FragCoord.xy) * uGrain * mix(1.0, 4.0 * hgL * (1.0 - hgL), 0.6); }
  col += triDither(gl_FragCoord.xy) * uDither;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
