// "Once upon a time" assembles from converging embers, holds, then burns away left to right
// into drifting embers. Exact loop (no seam needed): everything is dark at t = 0 and t = T.
import { HEADER, NOISE, TONE, VERT } from '../lib/glsl.js';
import { compile, drawQuad, createPost } from '../lib/gl.js';

const DUR = 8.0;
const TEXT = 'Once upon a time';

const BURN = `
float burnN(vec2 uv){ return fbm3(vec3(uv * vec2(7.0, 5.0), 1.7)); }
`;

const BG_FS = HEADER + NOISE + TONE + BURN + `
uniform sampler2D uText; uniform vec2 uX;
float frontIn(float t){ return mix(uX.x, uX.y, clamp((t - 0.7) / 2.0, 0.0, 1.0)); }
float frontOut(float t){ return mix(uX.x, uX.y, clamp((t - 4.2) / 2.2, 0.0, 1.0)); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float t = uTime;
  float PH = TAU * t / uDur;
  // faint smoke drifting in the dark, periodic in noise space
  vec3 q = vec3(p * vec2(1.4, 1.0), 0.0) + vec3(0.25 * cos(PH), 0.25 * sin(PH) - p.y * 0.2, 0.0);
  float sm = fbm4(q * 1.6 + vec3(fbm3(q * 1.2 + 3.0), fbm3(q * 1.2 + 7.0), 0.0) * 0.9);
  float smoke = smoothstep(0.05, 0.75, sm) * 0.09;
  vec3 col = vec3(0.012, 0.010, 0.010) + vec3(0.55, 0.42, 0.34) * smoke;

  float a = texture(uText, vec2(uv.x, 1.0 - uv.y)).r;
  float n = burnN(uv);
  float xk = uv.x + n * 0.12;
  float fin = frontIn(t), fout = frontOut(t);
  float shown = smoothstep(0.004, -0.004, xk - fin);       // appeared
  float gone = smoothstep(0.004, -0.004, xk - fout);       // burned
  float hold = shown * (1.0 - gone);
  float flick = 0.94 + 0.06 * sin(PH * 4.0 + uv.x * 9.0);
  vec3 ink = vec3(1.0, 0.90, 0.74) * 1.05 * flick;
  col += ink * a * hold;
  // light spill under the lettering while it is held
  float spill = texture(uText, vec2(uv.x, 1.0 - uv.y) + vec2(0.0, 0.004)).r;
  col += vec3(0.6, 0.32, 0.12) * 0.05 * hold * smoothstep(0.0, 1.0, spill);
  // appearing edge: a white-hot seam
  float eIn = exp(-pow((xk - fin) / 0.007, 2.0)) * step(t, 3.0) * step(0.65, t);
  col += vec3(1.0, 0.85, 0.6) * a * eIn * 1.8;
  // burning edge: glowing rim, then charred red fading out
  float d = xk - fout;
  float rim = exp(-pow(d / 0.006, 2.0));
  float char = smoothstep(-0.05, 0.0, d) * (1.0 - smoothstep(0.0, 0.004, d));
  float burning = step(4.15, t) * step(t, 6.8);
  col += vec3(1.0, 0.55, 0.16) * a * rim * 2.4 * burning;
  col += vec3(0.7, 0.12, 0.02) * a * char * 0.9 * burning;
  outColor = vec4(col, 1.0);
}
`;

const P_VS = `#version 300 es
precision highp float;
in vec2 aHome; in vec4 aSeed;
uniform float uTime; uniform vec2 uX; uniform vec2 uRes;
out vec3 vCol; out float vA;
${NOISE}
${BURN}
void main(){
  float t = uTime;
  float n = burnN(aHome);
  float xk = clamp((aHome.x + n * 0.12 - uX.x) / (uX.y - uX.x), 0.0, 1.0);
  float tArr = 0.7 + 2.0 * xk;
  float tRel = 4.2 + 2.2 * xk;
  vec2 pos = vec2(-9.0);
  float a = 0.0; vec3 c = vec3(0.0); float size = 0.0;
  float asp = uRes.x / uRes.y;
  if (aSeed.w < 0.55 && t > tArr - 0.7 && t < tArr) {
    float e = (t - (tArr - 0.7)) / 0.7;
    float e2 = 1.0 - pow(1.0 - e, 3.0);
    vec2 start = aHome + vec2(-0.06 - aSeed.x * 0.10, 0.10 + aSeed.y * 0.16) * vec2(1.0 / asp * 1.6, 1.0);
    vec2 sw = vec2(sin(e * 5.0 + aSeed.z * 6.28), cos(e * 4.0 + aSeed.x * 6.28)) * 0.012 * (1.0 - e2);
    pos = mix(start, aHome, e2) + sw;
    a = smoothstep(0.0, 0.3, e) * (1.0 - smoothstep(0.82, 1.0, e));
    c = vec3(1.0, 0.80, 0.50);
    size = mix(2.2, 3.6, aSeed.y);
  } else if (aSeed.w < 0.8 && t > tRel && t < tRel + 1.45) {
    float age = t - tRel;
    vec2 drift = vec2(0.018 + 0.04 * aSeed.x, 0.05 + 0.11 * aSeed.y) * age;
    vec2 wob = vec2(sin(age * 3.1 + aSeed.z * 6.28), cos(age * 2.3 + aSeed.w * 6.28)) * 0.012 * age;
    pos = aHome + drift + wob;
    float life = age / 1.45;
    a = pow(1.0 - life, 1.6) * smoothstep(0.0, 0.05, age);
    c = mix(vec3(1.0, 0.78, 0.40), vec3(1.0, 0.35, 0.07), smoothstep(0.0, 0.5, life));
    c = mix(c, vec3(0.6, 0.08, 0.02), smoothstep(0.5, 1.0, life));
    size = mix(2.0, 4.2, aSeed.z) * (1.0 - 0.5 * life);
  }
  vCol = c; vA = a;
  gl_PointSize = size * (uRes.y / 1080.0) * 1.6;
  gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
}`;

const P_FS = `#version 300 es
precision highp float;
in vec3 vCol; in float vA; out vec4 o;
void main(){
  vec2 d = gl_PointCoord - 0.5;
  float r = length(d);
  float k = exp(-r * r * 18.0);
  o = vec4(vCol * k * vA * 1.4, 1.0);
}`;

export default async function (gl, W, H, params) {
  // load the serif face used for the lettering
  const face = new FontFace('Garamond', 'url(./fonts/EBGaramond-Italic.ttf)', { weight: '400 800', style: 'italic' });
  await face.load();
  document.fonts.add(face);

  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
  const portrait = H > W;
  const lines = portrait ? ['Once upon', 'a time'] : [TEXT];
  const fs = portrait ? Math.round(W * 0.15) : Math.round(H * 0.17);
  cx.font = `italic 500 ${fs}px Garamond`;
  cx.textAlign = 'center'; cx.textBaseline = 'alphabetic';
  cx.fillStyle = '#fff';
  const lh = fs * 1.08;
  let minX = W, maxX = 0;
  lines.forEach((ln, i) => {
    const m = cx.measureText(ln);
    const y = Math.round(H * 0.5 + fs * 0.28 + (i - (lines.length - 1) / 2) * lh);
    cx.fillText(ln, W / 2, y);
    minX = Math.min(minX, W / 2 - m.width / 2);
    maxX = Math.max(maxX, W / 2 + m.width / 2);
  });
  const x0 = minX / W - 0.09, x1 = maxX / W + 0.09;

  // sample particles from the lettering
  const img = cx.getImageData(0, 0, W, H).data;
  const step = Math.max(2, Math.round(W / 960));
  const homes = [], seeds = [];
  let s = 1234567;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
    if (img[(y * W + x) * 4] > 128) {
      for (let k = 0; k < 2; k++) {
        homes.push((x + rnd() * step) / W, 1 - (y + rnd() * step) / H);
        seeds.push(rnd(), rnd(), rnd(), rnd());
      }
    }
  }
  const count = homes.length / 2;

  const textTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, textTex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const bg = compile(gl, VERT, BG_FS);
  // particle program (custom attribute locations)
  const mk = (type, src) => { const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh)); return sh; };
  const pp = gl.createProgram();
  gl.attachShader(pp, mk(gl.VERTEX_SHADER, P_VS));
  gl.attachShader(pp, mk(gl.FRAGMENT_SHADER, P_FS));
  gl.bindAttribLocation(pp, 0, 'aHome');
  gl.bindAttribLocation(pp, 1, 'aSeed');
  gl.linkProgram(pp);
  if (!gl.getProgramParameter(pp, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pp));
  const pu = { uTime: gl.getUniformLocation(pp, 'uTime'), uX: gl.getUniformLocation(pp, 'uX'), uRes: gl.getUniformLocation(pp, 'uRes') };
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const b0 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b0); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(homes), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const b1 = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b1); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(seeds), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  const post = createPost(gl, W, H, { bloom: 0.9, thresh: 0.62, vig: 0.5, ca: 0.02, exposure: 1.0, lift: [0, 0.003, 0.008], gain: [1.02, 1.0, 0.97] });

  return {
    duration: DUR,
    render(t) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, post.scene.fbo);
      gl.viewport(0, 0, W, H);
      gl.disable(gl.BLEND);
      gl.useProgram(bg.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, textTex);
      gl.uniform1i(bg.u.uText, 0);
      gl.uniform2f(bg.u.uRes, W, H); gl.uniform1f(bg.u.uTime, t); gl.uniform1f(bg.u.uDur, DUR);
      gl.uniform2f(bg.u.uX, x0, x1);
      drawQuad(gl);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(pp);
      gl.uniform1f(pu.uTime, t); gl.uniform2f(pu.uX, x0, x1); gl.uniform2f(pu.uRes, W, H);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);
      post.run(t);
    }
  };
}
