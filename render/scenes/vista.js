// Illustrated dusk valley: layered mountains with atmospheric perspective, drifting mist,
// a rising moon, pine silhouettes, village lights, lanterns rising and birds crossing.
import { HEADER, NOISE, TONE } from '../lib/glsl.js';
import { fragScene } from '../lib/gl.js';

const FS = HEADER + NOISE + TONE + `
float PH;
float sway;

float ridge1(float x, float seed){
  float h = 0.0, a = 0.5, f = 1.0;
  for (int i = 0; i < 5; i++){
    float n = snoise(vec3(x * f, seed, seed * 1.7 + float(i) * 3.1));
    h += a * (1.0 - abs(n));
    f *= 2.07; a *= 0.48;
  }
  return h;
}
float hill1(float x, float seed){
  float h = 0.0, a = 0.5, f = 1.0;
  for (int i = 0; i < 4; i++){
    h += a * snoise(vec3(x * f, seed, float(i) * 5.3));
    f *= 2.1; a *= 0.5;
  }
  return h;
}

// pine silhouette field along x. returns coverage 0..1
float pines(vec2 p, float ground, float cell, float hmin, float hmax, float seed, float aa){
  float cov = 0.0;
  float cx = floor(p.x / cell);
  for (int k = -2; k <= 2; k++){
    float id = cx + float(k);
    vec3 h = hash33(vec3(id, seed, seed * 3.0));
    if (h.x < 0.25) continue;
    float x0 = (id + 0.5 + (h.y - 0.5) * 0.8) * cell;
    float th = mix(hmin, hmax, h.z);
    float top = ground + th;
    float dy = top - p.y;
    if (dy < 0.0 || p.y < ground - 0.05) continue;
    float tier = fract(dy / th * 5.0 + h.y);
    float hw = dy * 0.32 * (0.72 + 0.28 * tier);
    hw = max(hw, 0.0015);
    float d = abs(p.x - x0) - hw;
    cov = max(cov, smoothstep(aa, -aa, d));
  }
  return cov;
}

vec3 skyCol(vec2 p){
  float y = p.y;
  vec3 top = vec3(0.030, 0.035, 0.100);
  vec3 up = vec3(0.105, 0.080, 0.215);
  vec3 mid = vec3(0.400, 0.205, 0.360);
  vec3 hor = vec3(0.960, 0.560, 0.330);
  vec3 c = mix(hor, mid, smoothstep(-0.06, 0.12, y));
  c = mix(c, up, smoothstep(0.08, 0.3, y));
  c = mix(c, top, smoothstep(0.26, 0.55, y));
  // afterglow on the left where the sun went down
  c += vec3(1.0, 0.45, 0.2) * 0.45 * exp(-pow((p.x + 0.55) * 1.6, 2.0)) * exp(-max(y + 0.05, 0.0) * 6.0);
  return c;
}

void main(){
  PH = TAU * uTime / uDur;
  sway = 0.035 * sin(PH);
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float aa = 1.2 / uRes.y;
  vec3 col = skyCol(p);

  // stars
  vec2 sp = p * 90.0;
  vec2 sid = floor(sp);
  vec3 sh = hash32(sid);
  if (sh.x > 0.93) {
    float r = length(fract(sp) - 0.5 - (sh.yz - 0.5) * 0.6);
    float tw = 0.6 + 0.4 * sin(PH * floor(1.0 + sh.y * 3.0) + sh.z * 20.0);
    col += vec3(0.9, 0.9, 1.0) * smoothstep(0.12, 0.0, r) * tw * smoothstep(0.08, 0.35, p.y) * 0.9;
  }

  // moon with halo
  vec2 mp = vec2(0.52, 0.27) + vec2(sway * 0.05, 0.0);
  float md = length(p - mp);
  float mr = 0.075;
  col += vec3(1.0, 0.82, 0.70) * 0.18 * exp(-md * 7.0);
  col += vec3(1.0, 0.90, 0.80) * 0.25 * exp(-md * 18.0);
  float disc = smoothstep(mr + aa, mr - aa, md);
  float crater = 0.8 + 0.2 * fbm3(vec3((p - mp) * 16.0, 2.0));
  col = mix(col, vec3(1.0, 0.92, 0.80) * crater * 1.05, disc);

  // drifting cloud bands, lit from below by the afterglow
  float cb = fbm4(vec3(p.x * 1.6 + 0.25 * cos(PH), p.y * 9.0, 4.0 + 0.25 * sin(PH)));
  float band = smoothstep(0.05, 0.45, cb) * exp(-pow((p.y - 0.12) * 9.0, 2.0));
  col = mix(col, vec3(0.92, 0.48, 0.42), band * 0.55);
  float cb2 = fbm4(vec3(p.x * 1.2 - 0.2 * sin(PH), p.y * 7.0, 9.0 + 0.2 * cos(PH)));
  float band2 = smoothstep(0.1, 0.5, cb2) * exp(-pow((p.y - 0.3) * 8.0, 2.0));
  col = mix(col, vec3(0.32, 0.2, 0.42), band2 * 0.6);

  // birds crossing right to left once per loop
  float u = fract(uTime / uDur);
  for (int b = 0; b < 5; b++){
    float fb = float(b);
    vec2 bp = vec2(mix(1.15, -1.15, u) + fb * 0.045 + (fb > 2.0 ? 0.03 : 0.0), 0.2 + fb * 0.012 * sin(fb * 2.0) + 0.02 * sin(u * 6.0 + fb));
    vec2 d = p - bp;
    float flap = sin(PH * 9.0 + fb * 1.3);
    float wing = abs(d.x) * (0.55 + 0.45 * flap);
    float yv = d.y + wing;
    float bw = smoothstep(0.0025, 0.0, abs(yv)) * step(abs(d.x), 0.012);
    col = mix(col, vec3(0.06, 0.05, 0.12), bw * 0.9);
  }

  // mountain layers, far to near
  vec3 hor = vec3(0.96, 0.56, 0.33);
  // L0 far ridge
  {
    float x = p.x + sway * 0.1;
    float h = -0.03 + 0.15 * ridge1(x * 1.25 + 3.0, 1.3) - 0.07;
    float m = smoothstep(aa, -aa, p.y - h);
    vec3 c = mix(vec3(0.56, 0.42, 0.60), hor, 0.25);
    c *= 0.92 + 0.12 * smoothstep(h - 0.05, h, p.y);
    col = mix(col, c, m);
  }
  // L1
  {
    float x = p.x + sway * 0.25;
    float h = -0.10 + 0.12 * ridge1(x * 1.6 + 11.0, 4.7) - 0.03;
    float m = smoothstep(aa, -aa, p.y - h);
    vec3 c = vec3(0.40, 0.30, 0.50);
    c *= 0.9 + 0.14 * smoothstep(h - 0.04, h, p.y);
    col = mix(col, c, m);
  }
  // mist over L1
  {
    float mist = fbm4(vec3(p.x * 2.5 + 0.3 * cos(PH), p.y * 10.0, 7.0 + 0.3 * sin(PH)));
    float md2 = smoothstep(-0.2, 0.6, mist) * exp(-pow((p.y + 0.12) * 14.0, 2.0));
    col = mix(col, vec3(0.78, 0.48, 0.52), md2 * 0.55);
  }
  // L2 with village lights
  {
    float x = p.x + sway * 0.45;
    float h = -0.17 + 0.07 * hill1(x * 2.2 + 5.0, 8.1);
    float m = smoothstep(aa, -aa, p.y - h);
    vec3 c = vec3(0.25, 0.19, 0.36);
    c *= 0.9 + 0.12 * smoothstep(h - 0.03, h, p.y);
    col = mix(col, c, m);
    // village lights
    vec2 lp = vec2(x, p.y) * vec2(70.0, 70.0);
    vec2 lid = floor(lp);
    vec3 lh = hash32(lid + 3.0);
    float zone = smoothstep(0.15, 0.0, abs(x - 0.18)) * step(p.y, h - 0.004) * step(h - 0.05, p.y);
    if (lh.x > 0.86 && zone > 0.0){
      float r = length(fract(lp) - 0.5);
      float fl = 0.75 + 0.25 * sin(PH * floor(2.0 + lh.y * 4.0) + lh.z * 9.0);
      col += vec3(1.0, 0.62, 0.25) * smoothstep(0.32, 0.0, r) * fl * 1.8 * zone;
    }
  }
  // mist over L2
  {
    float mist = fbm4(vec3(p.x * 2.0 - 0.3 * sin(PH), p.y * 12.0, 3.0 + 0.3 * cos(PH)));
    float md2 = smoothstep(-0.1, 0.6, mist) * exp(-pow((p.y + 0.2) * 16.0, 2.0));
    col = mix(col, vec3(0.62, 0.40, 0.50), md2 * 0.5);
  }
  // L3 hills with pines
  {
    float x = p.x + sway * 0.7;
    float g = -0.25 + 0.04 * hill1(x * 2.8 + 21.0, 2.2);
    float m = smoothstep(aa, -aa, p.y - g);
    float tr = pines(vec2(x, p.y), g, 0.028, 0.035, 0.085, 5.0, aa);
    vec3 c = vec3(0.13, 0.11, 0.23);
    col = mix(col, c, max(m, tr));
  }
  // lanterns rising from the valley (warm, soft)
  for (int L = 0; L < 2; L++){
    float fl = float(L);
    float sc = mix(16.0, 9.0, fl);
    float nl = mix(5.0, 3.0, fl);
    vec2 gp = (p + vec2(sway * (0.5 + 0.3 * fl), 0.0)) * sc;
    gp.y -= uTime * nl / uDur;
    gp.x += sin(gp.y * TAU / nl + fl * 2.0) * 0.2;
    vec2 id = floor(gp);
    vec2 wid = vec2(id.x, mod(id.y, nl));
    vec3 h = hash32(wid + 40.0 + fl * 9.0);
    vec2 world = (id + 0.5) / sc;
    float zone = smoothstep(0.42, 0.1, abs(world.x - 0.1)) * smoothstep(-0.3, -0.12, p.y) * smoothstep(0.3, 0.0, p.y);
    if (h.x < 0.15 && zone > 0.0){
      vec2 o = (h.yz - 0.5) * 0.6;
      vec2 d = fract(gp) - 0.5 - o;
      d.y *= 0.8;
      float r = length(d);
      float s = mix(0.08, 0.12, fl);
      float core = smoothstep(s, s * 0.45, r);
      float glow = exp(-r * 5.0) * 0.4;
      float fl2 = 0.8 + 0.2 * sin(PH * 3.0 + h.y * 20.0);
      col += vec3(1.0, 0.6, 0.22) * (core * 1.6 + glow) * fl2 * zone;
    }
  }
  // L4 foreground with tall framing pines
  {
    float x = p.x + sway;
    float g = -0.37 + 0.035 * hill1(x * 3.2 + 2.0, 6.6);
    float m = smoothstep(aa, -aa, p.y - g);
    float tr = pines(vec2(x, p.y), g, 0.06, 0.07, 0.16, 9.0, aa);
    // big framing trees at the left and right edges
    float big = 0.0;
    {
      vec2 q = vec2(x, p.y);
      float top1 = 0.44, x1 = -0.82;
      float dy1 = top1 - q.y;
      if (dy1 > 0.0){ float tier = fract(dy1 * 9.0); float hw = dy1 * 0.26 * (0.7 + 0.3 * tier); big = max(big, smoothstep(aa, -aa, abs(q.x - x1) - hw)); }
      float top2 = 0.30, x2 = -0.69;
      float dy2 = top2 - q.y;
      if (dy2 > 0.0){ float tier = fract(dy2 * 10.0 + 0.3); float hw = dy2 * 0.25 * (0.7 + 0.3 * tier); big = max(big, smoothstep(aa, -aa, abs(q.x - x2) - hw)); }
      float top3 = 0.36, x3 = 0.86;
      float dy3 = top3 - q.y;
      if (dy3 > 0.0){ float tier = fract(dy3 * 9.5 + 0.6); float hw = dy3 * 0.26 * (0.7 + 0.3 * tier); big = max(big, smoothstep(aa, -aa, abs(q.x - x3) - hw)); }
    }
    vec3 c = vec3(0.045, 0.04, 0.09);
    col = mix(col, c, max(max(m, tr), big));
  }
  // painterly paper texture
  float tex = fbm3(vec3(p * 60.0, 1.0)) * 0.035 + (hash12(floor(p * 500.0)) - 0.5) * 0.02;
  col *= 1.0 + tex;
  outColor = vec4(col, 1.0);
}
`;

export default async function (gl, W, H) {
  return fragScene(gl, W, H, FS, {
    bloom: 0.35, thresh: 0.85, vig: 0.35, ca: 0.0, exposure: 1.0, sat: 1.0, tonemap: false,
    lift: [0.0, 0.0, 0.0], gain: [1, 1, 1]
  }, 8.0);
}
