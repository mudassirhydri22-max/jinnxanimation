// A polished amber-metal twisted ring in a dark studio: soft key, cool and amber strip lights,
// a light bar sweeping across, glossy floor with reflection and soft shadow. Raymarched SDF.
import { HEADER, NOISE, TONE } from '../lib/glsl.js';
import { fragScene } from '../lib/gl.js';

const FS = HEADER + NOISE + TONE + `
float PH;
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

float sdRing(vec3 p){
  float a = atan(p.z, p.x);
  vec2 q = vec2(length(p.xz) - 1.0, p.y);
  q = rot(a * 1.5 + PH * 0.25) * q;             // cross-section flows a quarter turn per loop
  vec2 d = abs(q) - vec2(0.25, 0.25);
  return (length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.07) * 0.72;
}

float map(vec3 p){
  p.y -= 0.05 + 0.04 * sin(PH);
  p.xz = rot(0.35 + PH / 6.0) * p.xz;           // slow spin, 60 degrees per loop
  p.yz = rot(0.42) * p.yz;
  return sdRing(p);
}

vec3 calcNormal(vec3 p){
  const vec2 k = vec2(1.0, -1.0);
  float h = 0.0015;
  return normalize(k.xyy * map(p + k.xyy * h) + k.yyx * map(p + k.yyx * h) + k.yxy * map(p + k.yxy * h) + k.xxx * map(p + k.xxx * h));
}

float march(vec3 ro, vec3 rd, float tmax, int steps){
  float t = 0.0;
  for (int i = 0; i < 128; i++){
    if (i >= steps) break;
    float h = map(ro + rd * t);
    if (h < 0.0008 * t) return t;
    t += h;
    if (t > tmax) break;
  }
  return -1.0;
}

float softShadow(vec3 ro, vec3 rd){
  float res = 1.0, t = 0.03;
  for (int i = 0; i < 40; i++){
    float h = map(ro + rd * t);
    res = min(res, 10.0 * h / t);
    t += clamp(h, 0.02, 0.25);
    if (res < 0.002 || t > 6.0) break;
  }
  return clamp(res, 0.0, 1.0);
}

float ao(vec3 p, vec3 n){
  float o = 0.0, s = 1.0;
  for (int i = 1; i <= 5; i++){
    float h = 0.03 * float(i);
    o += (h - map(p + n * h)) * s; s *= 0.7;
  }
  return clamp(1.0 - 2.2 * o, 0.0, 1.0);
}

vec3 env(vec3 rd){
  vec3 c = vec3(0.010, 0.009, 0.010);
  // overhead softbox
  float top = smoothstep(0.55, 0.95, rd.y) * smoothstep(0.75, 0.2, abs(rd.x));
  c += vec3(1.0, 0.93, 0.84) * top * 1.7;
  // cool strip, left
  float sl = smoothstep(0.14, 0.02, abs(rd.x + 0.82)) * smoothstep(-0.25, 0.2, rd.y) * smoothstep(0.95, 0.45, rd.y);
  c += vec3(0.42, 0.58, 0.95) * sl * 1.3;
  // amber strip, right back
  float sr = smoothstep(0.12, 0.02, abs(rd.x - 0.78)) * smoothstep(-0.2, 0.15, rd.y) * smoothstep(0.9, 0.35, rd.y) * smoothstep(0.6, -0.2, rd.z);
  c += vec3(1.0, 0.52, 0.14) * sr * 2.0;
  // a light bar sweeping across once per loop
  float u = fract(uTime / uDur);
  float bx = mix(-1.3, 1.3, u);
  float bar = smoothstep(0.09, 0.0, abs(rd.x - bx)) * smoothstep(-0.1, 0.4, rd.y) * sin(u * PI);
  c += vec3(1.0, 0.86, 0.62) * bar * 2.6;
  // warm floor bounce
  c += vec3(0.08, 0.05, 0.03) * smoothstep(0.0, -0.6, rd.y);
  return c;
}

vec3 shadeRing(vec3 p, vec3 rd, vec3 n){
  vec3 r = reflect(rd, n);
  float fres = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 5.0);
  vec3 F0 = vec3(0.92, 0.91, 0.88);
  vec3 F = F0 + (1.0 - F0) * fres;
  // slightly rough reflection: average a few jittered lookups
  vec3 spec = env(r) * 0.4;
  spec += env(normalize(r + vec3(0.06, 0.02, 0.0))) * 0.2;
  spec += env(normalize(r + vec3(-0.06, -0.02, 0.0))) * 0.2;
  spec += env(normalize(r + vec3(0.0, 0.06, 0.04))) * 0.2;
  float occ = ao(p, n);
  // self-shadowing from the overhead key
  float sh = 0.35 + 0.65 * softShadow(p + n * 0.01, normalize(vec3(0.1, 1.0, 0.2)));
  // reflections pointing down see the floor: darken them
  float floorSeen = smoothstep(0.05, -0.25, r.y);
  spec = mix(spec, vec3(0.03, 0.022, 0.016), floorSeen * 0.85);
  return spec * F * occ * mix(1.0, sh, 0.6);
}

vec3 render(vec3 ro, vec3 rd){
  vec3 col = vec3(0.0);
  float FLOOR = -0.98;
  float t = march(ro, rd, 16.0, 120);
  float tf = (FLOOR - ro.y) / rd.y;
  if (t > 0.0 && (tf < 0.0 || t < tf)){
    vec3 p = ro + rd * t;
    vec3 n = calcNormal(p);
    col = shadeRing(p, rd, n);
  } else if (tf > 0.0) {
    vec3 p = ro + rd * tf;
    vec3 n = vec3(0.0, 1.0, 0.0);
    // floor: dark lacquer with a broad warm pool of light under the key
    float pool = exp(-dot(p.xz, p.xz) * 0.35);
    vec3 base = vec3(0.020, 0.017, 0.016) + vec3(0.11, 0.075, 0.05) * pool;
    float sh = softShadow(p + n * 0.002, normalize(vec3(0.1, 1.0, 0.2)));
    base *= 0.25 + 0.75 * sh;
    // contact darkening
    float d0 = map(p);
    base *= 0.55 + 0.45 * smoothstep(0.0, 0.35, d0);
    vec3 rr = reflect(rd, n);
    float fres = 0.04 + 0.96 * pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 5.0);
    vec3 refl = env(rr) * 0.25;
    float tr = march(p + n * 0.003, rr, 6.0, 72);
    if (tr > 0.0){
      vec3 q = p + rr * tr;
      vec3 nq = calcNormal(q);
      refl = shadeRing(q, rr, nq) * exp(-tr * 0.9);
    }
    col = base + refl * mix(0.18, 0.55, fres);
    // fade floor into the dark studio
    col *= exp(-max(tf - 6.0, 0.0) * 0.3);
  } else {
    col = env(rd) * 0.03;
  }
  return col;
}

void main(){
  PH = TAU * uTime / uDur;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float camA = 0.18 * sin(PH);
  vec3 ro = vec3(6.4 * sin(camA), 2.3 + 0.1 * sin(PH + 1.0), 6.4 * cos(camA));
  vec3 ta = vec3(0.0, -0.12, 0.0);
  vec3 ww = normalize(ta - ro);
  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
  vec3 vv = cross(uu, ww);
  vec3 col = vec3(0.0);
  // 2 samples per pixel (rotated grid) for cleaner edges
  for (int s = 0; s < 2; s++){
    vec2 o = (s == 0) ? vec2(0.25, -0.25) : vec2(-0.25, 0.25);
    vec2 q = p + o / uRes.y;
    vec3 rd = normalize(q.x * uu + q.y * vv + 2.5 * ww);
    col += render(ro, rd);
  }
  col *= 0.5;
  // soft studio haze behind the object
  col += vec3(0.05, 0.035, 0.025) * exp(-dot(p - vec2(0.0, 0.18), p - vec2(0.0, 0.18)) * 3.0);
  outColor = vec4(col, 1.0);
}
`;

export default async function (gl, W, H) {
  return fragScene(gl, W, H, FS, {
    bloom: 0.4, thresh: 1.0, vig: 0.4, ca: 0.015, exposure: 1.0, sat: 1.0,
    lift: [0.0, 0.002, 0.006], gain: [1.02, 1.0, 0.98]
  }, 8.0);
}
