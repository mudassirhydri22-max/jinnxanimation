// "Smokeless fire": a smoke plume lit from below by unseen fire, with rising embers and sparks.
import { HEADER, NOISE, TONE } from '../lib/glsl.js';
import { fragScene } from '../lib/gl.js';

const FS = HEADER + NOISE + TONE + `
float T;
float PH;

// returns density, writes the warped coordinate for reuse
float smokeD(vec2 p, float t, out vec3 qo){
  vec3 q = vec3(p.x * 1.55, p.y * 0.95 - t * 0.075, t * 0.045);
  vec2 w = vec2(fbm3(q * 0.85), fbm3(q * 0.85 + vec3(3.1, 7.7, 1.3)));
  q.xy += w * 0.6;
  vec2 w2 = vec2(fbm3(q * 1.9 + 4.0), fbm3(q * 1.9 + vec3(9.1, 2.3, 5.5)));
  q.xy += w2 * 0.2;
  qo = q;
  float base = fbm5(q * 1.25);
  float d = smoothstep(-0.12, 0.62, base);
  float wisp = 1.0 - abs(snoise(q * 3.6 + vec3(0.0, 0.0, 2.0)));
  wisp = wisp * wisp * wisp;
  d *= 0.7 + 0.6 * wisp;
  float y01 = p.y + 0.5;
  float width = 0.2 + 0.8 * y01 + 0.12 * w.x;
  float env = exp(-pow((p.x - 0.2 + 0.2 * w.y) / width, 2.0));
  env *= smoothstep(1.3, 0.2, y01) * smoothstep(-0.25, 0.1, y01);
  return d * env;
}

vec3 embers(vec2 p, float t){
  vec3 acc = vec3(0.0);
  float y01 = p.y + 0.5;
  for (int L = 0; L < 6; L++){
    float fl = float(L);
    float k = fl / 5.0;                       // 0 far .. 1 near
    float scale = mix(22.0, 3.2, k);          // cells per unit
    float nLoop = floor(mix(30.0, 7.0, k));   // cells travelled per loop (integer => seamless)
    float speed = nLoop / (scale * T);        // units per second
    vec2 gp = p * scale;
    gp.y -= t * speed * scale;
    gp.x += sin(gp.y * TAU / nLoop * 2.0 + fl * 1.7) * 0.35;
    vec2 id = floor(gp);
    vec2 f = fract(gp) - 0.5;
    for (int yy = -1; yy <= 1; yy++){
      for (int xx = -1; xx <= 1; xx++){
        vec2 o = vec2(float(xx), float(yy));
        vec2 cid = id + o;
        vec2 wid = vec2(cid.x, mod(cid.y, nLoop));
        vec3 h = hash32(wid + fl * 31.7);
        if (h.x > mix(0.22, 0.10, k)) continue;
        vec2 pos = o + (h.yz - 0.5) * 0.75;
        vec2 d = f - pos;
        // world position of this ember, for mask/colour by height
        vec2 wp = (cid + 0.5 + (h.yz - 0.5) * 0.75);
        wp.y += t * speed * scale;
        vec2 world = wp / scale;
        float wy = world.y + 0.5;
        float plume = exp(-pow((world.x - 0.15) / (0.28 + 0.75 * max(wy, 0.0)), 2.0));
        float life = smoothstep(-0.05, 0.12, wy) * (1.0 - smoothstep(0.55, 1.05, wy));
        float fl2 = 0.65 + 0.35 * sin(PH * floor(3.0 + h.y * 5.0) + h.z * 40.0);
        vec3 hot = vec3(1.0, 0.86, 0.55);
        vec3 warm = vec3(1.0, 0.42, 0.10);
        vec3 deep = vec3(0.75, 0.12, 0.03);
        vec3 c = mix(hot, warm, smoothstep(0.05, 0.45, wy));
        c = mix(c, deep, smoothstep(0.45, 0.9, wy));
        float intensity;
        if (k > 0.7){
          // near layer: out-of-focus bokeh disc with a faint rim
          float rad = mix(0.10, 0.2, h.z);
          float r = length(d);
          float disc = smoothstep(rad, rad - 0.035, r);
          float rim = smoothstep(rad - 0.06, rad - 0.02, r) * disc;
          intensity = (disc * 0.35 + rim * 0.25) * 0.9;
        } else if (k > 0.35){
          // mid layer: short spark streaks along the rise direction
          vec2 a = vec2(0.0, 0.0);
          vec2 b = vec2(0.0, -0.45 * (0.6 + h.y));
          vec2 pa = d - a, ba = b - a;
          float hh = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
          float dist = length(pa - ba * hh);
          float w = 0.035;
          intensity = exp(-dist * dist / (w * w)) * (1.0 - hh * 0.7) * 1.4;
        } else {
          // far layer: tiny sharp points with glow
          float r = length(d);
          intensity = exp(-r * r * 260.0) * 1.6 + exp(-r * 9.0) * 0.08;
        }
        acc += c * intensity * fl2 * plume * life * mix(0.8, 1.4, k);
      }
    }
  }
  return acc;
}

void main(){
  T = uDur;
  PH = TAU * uTime / T;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float t = uTime;
  float y01 = p.y + 0.5;

  vec3 q;
  float d = smokeD(p, t, q);
  float dl = fbm4(q * 1.25 + vec3(0.0, -0.11, 0.0));
  float dc = fbm4(q * 1.25);
  float facing = clamp((dc - dl) * 2.6 + 0.4, 0.0, 1.0);

  float flick = 0.88 + 0.08 * sin(PH * 3.0) + 0.04 * sin(PH * 7.0 + 1.3);
  float fireLight = exp(-max(y01, 0.0) * 2.6) * flick;
  vec3 fireCol = vec3(1.0, 0.40, 0.11);
  vec3 hotCol = vec3(1.0, 0.70, 0.36);
  vec3 ambient = vec3(0.055, 0.07, 0.095);

  vec3 bg = vec3(0.012, 0.011, 0.012);
  bg += fireCol * 0.3 * exp(-y01 * 4.5) * exp(-(p.x - 0.2) * (p.x - 0.2) * 2.2) * flick;
  bg += vec3(0.02, 0.035, 0.06) * smoothstep(0.3, 1.0, y01);

  vec3 lit = mix(fireCol, hotCol, facing) * (0.25 + 1.6 * facing) * fireLight * 1.7;
  vec3 smoke = d * (ambient * (0.6 + 0.4 * (1.0 - facing)) + lit);
  vec3 col = bg * (1.0 - 0.75 * d) + smoke;
  // faint glow of the unseen fire just below frame
  col += fireCol * 0.35 * exp(-pow(y01 + 0.12, 2.0) * 30.0) * exp(-(p.x - 0.2) * (p.x - 0.2) * 3.0) * flick;
  col += embers(p, t);
  outColor = vec4(col, 1.0);
}
`;

export default async function (gl, W, H) {
  return fragScene(gl, W, H, FS, {
    bloom: 0.85, thresh: 0.6, vig: 0.5, ca: 0.025, exposure: 1.05, sat: 1.05,
    lift: [0.0, 0.006, 0.014], gain: [1.03, 0.99, 0.95], grain: 0.0
  }, 8.0);
}
