// A ringed gas giant lit by a distant star: banded storms, ring shadows, atmosphere rim,
// starfield and faint nebula, anamorphic flare. Analytic ray-sphere / ray-plane.
import { HEADER, NOISE, TONE } from '../lib/glsl.js';
import { fragScene } from '../lib/gl.js';

const FS = HEADER + NOISE + TONE + `
float PH;
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

const vec3 PC = vec3(-1.05, -0.95, -5.4);
const float PR = 1.5;
vec3 RN;            // ring normal
const float RIN = 1.45, ROUT = 2.55;

float hitSphere(vec3 ro, vec3 rd, vec3 c, float r){
  vec3 oc = ro - c;
  float b = dot(oc, rd);
  float h = b * b - (dot(oc, oc) - r * r);
  if (h < 0.0) return -1.0;
  return -b - sqrt(h);
}

float ringDensity(float r){
  float x = (r / PR - RIN) / (ROUT - RIN);
  if (x < 0.0 || x > 1.0) return 0.0;
  float d = 0.45 + 0.30 * vnoise(vec3(x * 140.0, 0.5, 0.0)) + 0.25 * vnoise(vec3(x * 46.0, 3.5, 0.0)) + 0.2 * vnoise(vec3(x * 13.0, 7.5, 0.0));
  d *= smoothstep(0.0, 0.06, x) * smoothstep(1.0, 0.86, x);
  d *= 1.0 - 0.92 * smoothstep(0.018, 0.004, abs(x - 0.64));   // main division
  d *= 1.0 - 0.55 * smoothstep(0.03, 0.008, abs(x - 0.28));
  d *= mix(0.55, 1.0, smoothstep(0.64, 0.7, x) + smoothstep(0.62, 0.3, x));
  return clamp(d, 0.0, 1.0);
}

vec3 planetTex(vec3 n){
  // planet-local frame: tilt + slow spin
  vec3 q = n;
  q.xy = rot(0.32) * q.xy;
  q.xz = rot(uTime * 0.012) * q.xz;
  float lat = q.y;
  float warp = fbm4(q * 1.6 + 2.0);
  float bands = 0.5 + 0.5 * sin(lat * 24.0 + warp * 1.6);
  float bands2 = 0.5 + 0.5 * sin(lat * 61.0 + warp * 3.0 + 1.3);
  float fine = fbm4(vec3(q.x * 2.5 + warp, lat * 48.0, q.z * 2.5));
  float b = clamp(bands * 0.6 + bands2 * 0.22 + fine * 0.28, 0.0, 1.0);
  vec3 deep = vec3(0.035, 0.085, 0.17);
  vec3 teal = vec3(0.10, 0.32, 0.40);
  vec3 cream = vec3(0.74, 0.76, 0.68);
  vec3 c = mix(deep, teal, smoothstep(0.2, 0.6, b));
  c = mix(c, cream, smoothstep(0.66, 0.98, b) * 0.85);
  // a warm storm oval
  vec3 sc = normalize(vec3(0.45, -0.22, 0.86));
  float st = smoothstep(0.24, 0.0, length((q - sc) * vec3(1.0, 2.2, 1.0)));
  c = mix(c, vec3(0.85, 0.48, 0.24), st * 0.85);
  return c;
}

vec3 background(vec3 rd, vec2 p){
  vec3 col = vec3(0.004, 0.005, 0.012);
  float neb = fbm4(vec3(rd.xy * 2.2, 3.0 + 0.15 * sin(PH)));
  float neb2 = fbm4(vec3(rd.xy * 4.0 + 9.0, 5.0 + 0.15 * cos(PH)));
  col += vec3(0.05, 0.09, 0.12) * smoothstep(0.0, 0.8, neb) * 0.6;
  col += vec3(0.08, 0.04, 0.10) * smoothstep(0.1, 0.9, neb2) * 0.45;
  for (int L = 0; L < 3; L++){
    float sc = mix(220.0, 70.0, float(L) / 2.0);
    vec2 sp = p * sc + float(L) * 17.0;
    vec2 id = floor(sp);
    vec3 h = hash32(id + float(L) * 7.0);
    if (h.x > mix(0.965, 0.985, float(L) / 2.0)) {
      float r = length(fract(sp) - 0.5 - (h.yz - 0.5) * 0.6);
      float tw = 0.7 + 0.3 * sin(PH * floor(1.0 + h.y * 4.0) + h.z * 30.0);
      vec3 sc2 = mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.85, 0.7), h.z);
      col += sc2 * smoothstep(0.18, 0.0, r) * tw * mix(0.6, 1.5, float(L) / 2.0);
    }
  }
  return col;
}

void main(){
  PH = TAU * uTime / uDur;
  RN = normalize(vec3(0.12, 1.0, 0.32));
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec2 cp = p + vec2(0.012 * sin(PH), 0.008 * cos(PH));   // slow drift
  vec3 ro = vec3(0.0);
  vec3 rd = normalize(vec3(cp, -1.45));
  vec3 L = normalize(vec3(1.0, 0.32, -0.6));

  vec3 col = background(rd, cp);

  float tp = hitSphere(ro, rd, PC, PR);
  float tr = -dot(ro - PC, RN) / dot(rd, RN);
  vec3 ringCol = vec3(0.0); float ringA = 0.0;
  if (tr > 0.0){
    vec3 rp = ro + rd * tr;
    float r = length(rp - PC);
    float dens = ringDensity(r);
    if (dens > 0.0){
      // planet shadow on the ring
      float sh = hitSphere(rp, L, PC, PR) > 0.0 ? 0.08 : 1.0;
      float ndl = abs(dot(RN, L));
      vec3 rc = mix(vec3(0.55, 0.52, 0.48), vec3(0.88, 0.76, 0.6), vnoise(vec3(r * 9.0, 1.0, 2.0)) * 0.5 + 0.5);
      ringCol = rc * (0.3 + 0.9 * ndl) * sh * 1.1;
      ringA = dens * 0.7;
    }
  }
  bool ringFront = tr > 0.0 && (tp < 0.0 || tr < tp);
  if (!ringFront) col = mix(col, ringCol, ringA);

  if (tp > 0.0){
    vec3 sp = ro + rd * tp;
    vec3 n = normalize(sp - PC);
    float ndl = dot(n, L);
    float diff = smoothstep(-0.08, 0.55, ndl);
    vec3 tex = planetTex(n);
    // ring shadow on the planet
    float trs = -dot(sp - PC, RN) / dot(L, RN);
    float rsh = 1.0;
    if (trs > 0.0){ vec3 q = sp + L * trs; rsh = 1.0 - 0.75 * ringDensity(length(q - PC)); }
    vec3 pc = tex * diff * rsh * 1.25;
    // atmosphere rim on the lit side
    float fres = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 3.0);
    pc += vec3(0.25, 0.62, 0.9) * fres * smoothstep(-0.35, 0.35, ndl) * 1.6;
    // faint night side
    pc += tex * 0.012;
    col = pc;
  } else {
    // atmosphere halo just outside the limb
    vec3 oc = PC - ro;
    float tc = dot(oc, rd);
    float dist = length(oc - rd * tc);
    vec3 closest = ro + rd * tc;
    float lit = smoothstep(-0.45, 0.5, dot(normalize(closest - PC), L));
    col += vec3(0.2, 0.55, 0.85) * exp(-max(dist - PR, 0.0) * 16.0) * lit * 0.9;
  }
  if (ringFront) col = mix(col, ringCol, ringA);

  // star and anamorphic flare, upper right
  vec2 sp2 = vec2(0.80, 0.36);
  vec2 d = p - sp2;
  float fl = 0.92 + 0.08 * sin(PH * 5.0);
  col += vec3(1.0, 0.86, 0.62) * exp(-length(d) * 38.0) * 2.4 * fl;
  col += vec3(1.0, 0.72, 0.42) * exp(-length(d) * 7.0) * 0.22;
  col += vec3(0.55, 0.75, 1.0) * exp(-abs(d.y) * 260.0) * exp(-abs(d.x) * 2.2) * 0.55 * fl;
  // ghosts along the flare axis
  vec2 g1 = sp2 * -0.4, g2 = sp2 * -0.9;
  col += vec3(0.3, 0.5, 0.7) * smoothstep(0.05, 0.0, length(p - g1) - 0.02) * 0.06;
  col += vec3(0.6, 0.4, 0.2) * smoothstep(0.08, 0.0, length(p - g2) - 0.03) * 0.04;
  outColor = vec4(col, 1.0);
}
`;

export default async function (gl, W, H) {
  return fragScene(gl, W, H, FS, {
    bloom: 0.6, thresh: 0.75, vig: 0.4, ca: 0.02, exposure: 1.0, sat: 1.05,
    lift: [0.0, 0.003, 0.008], gain: [1.0, 1.0, 1.0]
  }, 8.0);
}
