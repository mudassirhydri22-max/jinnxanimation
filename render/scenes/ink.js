// Ink dropped into a dark water tank: a real 2D stable-fluids simulation (velocity + pressure
// projection + vorticity confinement + buoyancy), two inks (cobalt, amber), side-lit shading.
import { HEADER, NOISE, TONE, VERT } from '../lib/glsl.js';
import { compile, drawQuad, createPost } from '../lib/gl.js';

const SIMW = 288, SIMH = 162;     // velocity / pressure grid
const DYEW = 1152, DYEH = 648;    // dye grid
const STEP = 1 / 72;              // three sim steps per 24 fps frame
const PREROLL = 4.5;              // seconds simulated before t = 0

const P = (body) => `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
${body}`;

const ADVECT = P(`
uniform sampler2D uVel; uniform sampler2D uSrc; uniform vec2 uVelTexel; uniform float uDt; uniform float uDiss;
void main(){
  vec2 v = texture(uVel, vUv).xy;
  vec2 coord = vUv - uDt * v * uVelTexel;
  o = uDiss * texture(uSrc, coord);
}`);

const DIVERGENCE = P(`
uniform sampler2D uVel; uniform vec2 uTexel;
void main(){
  float L = texture(uVel, vUv - vec2(uTexel.x, 0.0)).x;
  float R = texture(uVel, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture(uVel, vUv - vec2(0.0, uTexel.y)).y;
  float T = texture(uVel, vUv + vec2(0.0, uTexel.y)).y;
  vec2 C = texture(uVel, vUv).xy;
  if (vUv.x - uTexel.x < 0.0) L = -C.x;
  if (vUv.x + uTexel.x > 1.0) R = -C.x;
  if (vUv.y + uTexel.y > 1.0) T = -C.y;
  if (vUv.y - uTexel.y < 0.0) B = -C.y;
  o = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0);
}`);

const PRESSURE = P(`
uniform sampler2D uP; uniform sampler2D uDiv; uniform vec2 uTexel;
void main(){
  float L = texture(uP, vUv - vec2(uTexel.x, 0.0)).x;
  float R = texture(uP, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture(uP, vUv - vec2(0.0, uTexel.y)).x;
  float T = texture(uP, vUv + vec2(0.0, uTexel.y)).x;
  float d = texture(uDiv, vUv).x;
  o = vec4((L + R + B + T - d) * 0.25, 0.0, 0.0, 1.0);
}`);

const GRADSUB = P(`
uniform sampler2D uP; uniform sampler2D uVel; uniform vec2 uTexel;
void main(){
  float L = texture(uP, vUv - vec2(uTexel.x, 0.0)).x;
  float R = texture(uP, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture(uP, vUv - vec2(0.0, uTexel.y)).x;
  float T = texture(uP, vUv + vec2(0.0, uTexel.y)).x;
  vec2 v = texture(uVel, vUv).xy - vec2(R - L, T - B) * 0.5;
  o = vec4(v, 0.0, 1.0);
}`);

const CURL = P(`
uniform sampler2D uVel; uniform vec2 uTexel;
void main(){
  float L = texture(uVel, vUv - vec2(uTexel.x, 0.0)).y;
  float R = texture(uVel, vUv + vec2(uTexel.x, 0.0)).y;
  float B = texture(uVel, vUv - vec2(0.0, uTexel.y)).x;
  float T = texture(uVel, vUv + vec2(0.0, uTexel.y)).x;
  o = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0);
}`);

const FORCES = P(`
uniform sampler2D uVel; uniform sampler2D uCurl; uniform sampler2D uDye; uniform vec2 uTexel;
uniform float uDt; uniform float uVort; uniform float uBuoy; uniform float uTime;
${NOISE}
void main(){
  float L = texture(uCurl, vUv - vec2(uTexel.x, 0.0)).x;
  float R = texture(uCurl, vUv + vec2(uTexel.x, 0.0)).x;
  float B = texture(uCurl, vUv - vec2(0.0, uTexel.y)).x;
  float T = texture(uCurl, vUv + vec2(0.0, uTexel.y)).x;
  float C = texture(uCurl, vUv).x;
  vec2 f = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  f /= length(f) + 1e-4;
  f *= uVort * C;
  f.y *= -1.0;
  vec2 v = texture(uVel, vUv).xy;
  v += f * uDt;
  vec3 dye = texture(uDye, vUv).rgb;
  float dens = dye.r + dye.g;
  v.y -= uBuoy * dens * uDt;            // ink is heavier than water: it sinks
  // gentle large-scale stirring so plumes do not fall perfectly straight
  vec3 np = vec3(vUv * vec2(2.2, 1.3), uTime * 0.07);
  float e = 0.01;
  float n1 = snoise(np + vec3(0.0, e, 0.0)), n2 = snoise(np - vec3(0.0, e, 0.0));
  float n3 = snoise(np + vec3(e, 0.0, 0.0)), n4 = snoise(np - vec3(e, 0.0, 0.0));
  vec2 curlN = vec2(n1 - n2, -(n3 - n4)) / (2.0 * e);
  v += curlN * 0.9 * uDt;
  o = vec4(v, 0.0, 1.0);
}`);

const SPLAT = P(`
uniform sampler2D uTarget; uniform vec2 uPoint; uniform vec3 uValue; uniform float uRadius; uniform float uAspect;
void main(){
  vec2 d = vUv - uPoint; d.x *= uAspect;
  vec3 base = texture(uTarget, vUv).xyz;
  o = vec4(base + exp(-dot(d, d) / uRadius) * uValue, 1.0);
}`);

const SHADE = HEADER + NOISE + TONE + `
uniform sampler2D uDye; uniform vec2 uDyeTexel;
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 dye = texture(uDye, uv).rgb;
  float a = dye.r, b = dye.g;
  // gradient of total density for a side-lit, volumetric read
  float dl = dot(texture(uDye, uv - vec2(uDyeTexel.x * 2.0, 0.0)).rg, vec2(1.0));
  float dr = dot(texture(uDye, uv + vec2(uDyeTexel.x * 2.0, 0.0)).rg, vec2(1.0));
  float dd = dot(texture(uDye, uv - vec2(0.0, uDyeTexel.y * 2.0)).rg, vec2(1.0));
  float du = dot(texture(uDye, uv + vec2(0.0, uDyeTexel.y * 2.0)).rg, vec2(1.0));
  vec3 n = normalize(vec3((dl - dr) * 1.4, (dd - du) * 1.4, 1.0));
  vec3 L = normalize(vec3(-0.65, 0.55, 0.55));
  float diff = clamp(dot(n, L), 0.0, 1.0);
  float back = clamp(dot(n, normalize(vec3(0.7, -0.2, 0.4))), 0.0, 1.0);

  vec3 col = mix(vec3(0.003, 0.005, 0.010), vec3(0.018, 0.026, 0.044), smoothstep(-0.6, 0.6, p.y - p.x * 0.3));
  col += vec3(0.04, 0.06, 0.085) * exp(-dot(p - vec2(-0.65, 0.45), p - vec2(-0.65, 0.45)) * 2.0);

  float ca = 1.0 - exp(-a * 1.15);
  float cb = 1.0 - exp(-b * 1.15);
  vec3 cobaltCore = vec3(0.006, 0.02, 0.12);
  vec3 cobaltLit = vec3(0.14, 0.38, 1.2);
  vec3 cobaltEdge = vec3(0.45, 0.78, 1.3);
  vec3 amberCore = vec3(0.17, 0.045, 0.01);
  vec3 amberLit = vec3(1.20, 0.52, 0.13);
  vec3 amberEdge = vec3(1.30, 0.88, 0.50);
  float thinA = ca * (1.0 - ca) * 4.0;
  float thinB = cb * (1.0 - cb) * 4.0;
  vec3 inkA = mix(cobaltCore, cobaltLit, diff) * (0.3 + 1.3 * diff) + cobaltEdge * thinA * 0.28 * diff + cobaltLit * back * 0.12;
  vec3 inkB = mix(amberCore, amberLit, diff) * (0.3 + 1.25 * diff) + amberEdge * thinB * 0.25 * diff + amberLit * back * 0.1;
  col = col * (1.0 - 0.9 * cb) + inkB * cb;
  col = col * (1.0 - 0.9 * ca) + inkA * ca;

  // suspended particles
  float PH = TAU * uTime / uDur;
  for (int Lr = 0; Lr < 3; Lr++){
    float fl = float(Lr);
    float sc = mix(26.0, 9.0, fl / 2.0);
    vec2 gp = p * sc;
    gp.y += uTime * mix(0.6, 0.25, fl / 2.0);
    gp.x += sin(PH + gp.y * 0.6 + fl) * 0.15;
    vec2 id = floor(gp);
    vec2 f = fract(gp) - 0.5;
    vec3 h = hash32(id + fl * 17.0);
    if (h.x < 0.16) {
      vec2 off = (h.yz - 0.5) * 0.7;
      float r = length(f - off);
      float s = mix(0.025, 0.1, fl / 2.0);
      float bk = smoothstep(s, s * 0.3, r) * mix(0.22, 0.1, fl / 2.0);
      col += vec3(0.55, 0.65, 0.8) * bk * (0.6 + 0.4 * sin(PH * 2.0 + h.y * 30.0));
    }
  }
  outColor = vec4(col, 1.0);
}
`;

function makeTarget(gl, w, h) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  if (!ok) throw new Error('RGBA16F render target unsupported');
  return { tex, fbo, w, h };
}
const doubleTarget = (gl, w, h) => {
  let a = makeTarget(gl, w, h), b = makeTarget(gl, w, h);
  return { get read() { return a; }, get write() { return b; }, swap() { const t = a; a = b; b = t; }, w, h };
};

// drop choreography: [time, x, colour(0 cobalt, 1 amber), strength]
const DROPS = [
  [-4.2, 0.36, 0, 1.0], [-2.6, 0.70, 1, 0.85], [-1.0, 0.52, 0, 0.9],
  [0.8, 0.30, 1, 0.8], [2.4, 0.66, 0, 1.0], [4.1, 0.44, 0, 0.85],
  [5.7, 0.74, 1, 0.8], [7.3, 0.34, 0, 0.95], [8.6, 0.60, 0, 0.85],
];

export default async function (gl, W, H) {
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('EXT_color_buffer_float missing');
  const prog = {
    advect: compile(gl, VERT, ADVECT), div: compile(gl, VERT, DIVERGENCE), pres: compile(gl, VERT, PRESSURE),
    grad: compile(gl, VERT, GRADSUB), curl: compile(gl, VERT, CURL), forces: compile(gl, VERT, FORCES),
    splat: compile(gl, VERT, SPLAT), shade: compile(gl, VERT, SHADE),
  };
  const vel = doubleTarget(gl, SIMW, SIMH);
  const pres = doubleTarget(gl, SIMW, SIMH);
  const div = makeTarget(gl, SIMW, SIMH);
  const curl = makeTarget(gl, SIMW, SIMH);
  const dye = doubleTarget(gl, DYEW, DYEH);
  const post = createPost(gl, W, H, { bloom: 0.5, thresh: 0.75, vig: 0.45, ca: 0.02, exposure: 1.25, lift: [0, 0.004, 0.01], gain: [1, 1, 1.02] });
  const simTexel = [1 / SIMW, 1 / SIMH];

  const bindTex = (unit, tex, loc) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, unit); };
  const to = (t) => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.fbo); gl.viewport(0, 0, t.w, t.h); };

  function splat(target, x, y, value, radius) {
    gl.useProgram(prog.splat.p);
    to(target.write);
    bindTex(0, target.read.tex, prog.splat.u.uTarget);
    gl.uniform2f(prog.splat.u.uPoint, x, y);
    gl.uniform3f(prog.splat.u.uValue, value[0], value[1], value[2]);
    gl.uniform1f(prog.splat.u.uRadius, radius);
    gl.uniform1f(prog.splat.u.uAspect, W / H);
    drawQuad(gl);
    target.swap();
  }

  function step(simT) {
    const dt = STEP;
    // inject active drops
    for (const [t0, x, c, s] of DROPS) {
      const age = simT - t0;
      if (age >= 0 && age < 0.7) {
        const k = age < 0.25 ? Math.sin((age / 0.25) * Math.PI * 0.5) : Math.exp(-(age - 0.25) * 5.0);
        splat(vel, x, 0.99, [Math.sin(t0 * 7.1) * 22, -340 * s * k, 0], 0.0005);
        const amt = 0.75 * s * k;
        splat(dye, x, 0.99, c === 0 ? [amt, 0, 0] : [0, amt, 0], 0.00036);
      }
    }
    // curl
    gl.useProgram(prog.curl.p); to(curl);
    bindTex(0, vel.read.tex, prog.curl.u.uVel); gl.uniform2fv(prog.curl.u.uTexel, simTexel); drawQuad(gl);
    // vorticity + buoyancy + stirring
    gl.useProgram(prog.forces.p); to(vel.write);
    bindTex(0, vel.read.tex, prog.forces.u.uVel); bindTex(1, curl.tex, prog.forces.u.uCurl); bindTex(2, dye.read.tex, prog.forces.u.uDye);
    gl.uniform2fv(prog.forces.u.uTexel, simTexel); gl.uniform1f(prog.forces.u.uDt, dt);
    gl.uniform1f(prog.forces.u.uVort, 15.0); gl.uniform1f(prog.forces.u.uBuoy, 80.0); gl.uniform1f(prog.forces.u.uTime, simT);
    drawQuad(gl); vel.swap();
    // divergence
    gl.useProgram(prog.div.p); to(div);
    bindTex(0, vel.read.tex, prog.div.u.uVel); gl.uniform2fv(prog.div.u.uTexel, simTexel); drawQuad(gl);
    // pressure
    gl.useProgram(prog.pres.p);
    gl.uniform2fv(prog.pres.u.uTexel, simTexel);
    for (let i = 0; i < 24; i++) {
      to(pres.write);
      bindTex(0, pres.read.tex, prog.pres.u.uP); bindTex(1, div.tex, prog.pres.u.uDiv);
      drawQuad(gl); pres.swap();
    }
    // subtract gradient
    gl.useProgram(prog.grad.p); to(vel.write);
    bindTex(0, pres.read.tex, prog.grad.u.uP); bindTex(1, vel.read.tex, prog.grad.u.uVel);
    gl.uniform2fv(prog.grad.u.uTexel, simTexel); drawQuad(gl); vel.swap();
    // advect velocity
    gl.useProgram(prog.advect.p); to(vel.write);
    bindTex(0, vel.read.tex, prog.advect.u.uVel); bindTex(1, vel.read.tex, prog.advect.u.uSrc);
    gl.uniform2fv(prog.advect.u.uVelTexel, simTexel); gl.uniform1f(prog.advect.u.uDt, dt); gl.uniform1f(prog.advect.u.uDiss, 0.996);
    drawQuad(gl); vel.swap();
    // advect dye
    to(dye.write);
    bindTex(0, vel.read.tex, prog.advect.u.uVel); bindTex(1, dye.read.tex, prog.advect.u.uSrc);
    gl.uniform1f(prog.advect.u.uDiss, 0.9979);
    drawQuad(gl); dye.swap();
  }

  let simTime = -PREROLL;
  function advanceTo(t) {
    while (simTime + STEP <= t + 1e-6) { step(simTime); simTime += STEP; }
  }

  return {
    duration: 8.0,
    render(t) {
      advanceTo(t);
      gl.useProgram(prog.shade.p);
      gl.bindFramebuffer(gl.FRAMEBUFFER, post.scene.fbo); gl.viewport(0, 0, W, H);
      bindTex(0, dye.read.tex, prog.shade.u.uDye);
      gl.uniform2f(prog.shade.u.uDyeTexel, 1 / DYEW, 1 / DYEH);
      gl.uniform2f(prog.shade.u.uRes, W, H); gl.uniform1f(prog.shade.u.uTime, t); gl.uniform1f(prog.shade.u.uDur, 8.0);
      drawQuad(gl);
      post.run(t);
    }
  };
}
