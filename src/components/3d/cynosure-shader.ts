// 📖 GetLayers gradient "Cynosure" (getlayers.ai/?layer=cynosure) — the shader,
// verbatim from the source except for the three-side integration: three
// prepends `#version 300 es` + precision and declares the output, so the
// source's `#version` / `precision` / `out vec4 fragColor` lines are dropped
// and the last line writes `gl_FragColor`. Every colour is a uniform fed from
// `CONFIG` in `cynosure-gradient.tsx` — never recolour here.

/** Fullscreen quad: a [2,2] plane already spans clip space. */
export const CYNOSURE_VERT = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

/*
 * CYNOSURE — everything in the frame pulled toward one point.
 * A radial zoom blur: each of six taps samples a thresholded fbm field at a
 * coordinate scaled TOWARD the centre, so every streak points home and fades
 * along its length. The centre is iMouse × uPointerFollow, so moving the aim
 * re-aims every ray at once, and the two-pole follower (CPU side) keeps the
 * rays swinging for a beat after it stops. The core glow fills the hole where
 * the taps coincide.
 */
export const CYNOSURE_FRAG = /* glsl */ `
uniform vec2  iResolution;
uniform float iTime;
uniform vec2  iMouse;

uniform vec3  uBg, uColorA, uColorB, uColorC, uColorD;
uniform float uScale, uSpeed, uFlow, uWarp, uWarpScale, uRoughness, uLacunarity;
uniform float uZoom, uTaper, uGate, uGateSoft, uCore, uCoreRadius;
uniform float uContrast, uMidpoint, uGlow, uGrain, uDither, uVignette;
uniform float uPointerRadius, uPointerFollow, uPointerLift, uParallax;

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
  for (int i = 0; i < OCTAVES; i++) {
    v += amp * snoise(p);
    p *= uLacunarity;
    amp *= uRoughness;
  }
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

vec2 rot(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }

#define TAPS 6

/* the thing being smeared needs EDGES — a zoom blur of something smooth is
   just something smooth again */
float source(vec2 q, vec2 w, float t) {
  float n = fbm(q + w + vec2(t * 0.09, -t * 0.07)) * 0.5 + 0.5;
  return smoothstep(uGate - uGateSoft, uGate + uGateSoft, n);
}


// ---- house grain. ONE look across the collection: an integer hash (no sin() streaks),
// triangular so it reads as film rather than static, weighted into the midtones so it
// never crusts a black or a white. Static by default; uGrainAnim re-seeds it 24×/s.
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

  vec2 c = iMouse * uPointerFollow;
  vec2 v = uv - c;
  float r = length(v);

  /* the warp is evaluated ONCE and shared by every tap — six taps of a full
     domain warp is six times the noise for a difference nobody can see */
  vec2 p0 = (uv - iMouse * uParallax) * uScale;
  float wv = fbm(p0 * uWarpScale + vec2(0.0, t * uFlow));
  vec2 w = uWarp * vec2(wv, -wv * 0.7);

  float acc = 0.0, wsum = 0.0;
  for (int i = 0; i < TAPS; i++) {
    float k = float(i) / float(TAPS - 1);
    float s = 1.0 - k * uZoom;                       // scaled TOWARD the centre
    vec2 q = (c + v * s - iMouse * uParallax) * uScale;
    float wt = mix(1.0, 1.0 - uTaper, k);
    acc += source(q, w, t) * wt;
    wsum += wt;
  }
  float rays = acc / max(0.001, wsum);

  float core = exp(-r * r / max(1e-4, uCoreRadius * uCoreRadius));
  float f = clamp((rays - uMidpoint) * uContrast + 0.5 + core * uCore + core * uPointerLift, 0.0, 1.0);

  vec3 col = uColorA;
  col = mix(col, uColorC, smoothstep(0.06, 0.50, f) * 0.7);
  col = mix(col, uColorB, smoothstep(0.44, 0.88, f));
  col = mix(col, uColorD, smoothstep(0.86, 1.00, f) * 0.9);
  col += uColorD * uGlow * core * core;
  col = mix(uBg, col, smoothstep(0.0, 0.10, f) * 0.90 + 0.10);

  col *= 1.0 - uVignette * dot(uv, uv);
  { float hgL = clamp(dot(col, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
    col += houseGrain(gl_FragCoord.xy) * uGrain * mix(1.0, 4.0 * hgL * (1.0 - hgL), 0.6); }
  col += triDither(gl_FragCoord.xy) * uDither;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;
