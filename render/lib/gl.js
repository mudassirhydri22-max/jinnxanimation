// Minimal WebGL2 helpers + a cinematic post chain (bloom, vignette, CA, tone map).
import { VERT, TONE, NOISE } from './glsl.js';

export function compile(gl, vsSrc, fsSrc) {
  const mk = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      const lines = src.split('\n').map((l, i) => `${i + 1}: ${l}`).join('\n');
      throw new Error('Shader compile error: ' + log + '\n' + lines.slice(0, 20000));
    }
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, mk(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fsSrc));
  gl.bindAttribLocation(p, 0, 'aPos');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link error: ' + gl.getProgramInfoLog(p));
  const uniforms = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const info = gl.getActiveUniform(p, i);
    uniforms[info.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, info.name);
  }
  return { p, u: uniforms };
}

let quadVAO = null;
export function quad(gl) {
  if (quadVAO) return quadVAO;
  quadVAO = gl.createVertexArray();
  gl.bindVertexArray(quadVAO);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return quadVAO;
}

export function drawQuad(gl) {
  gl.bindVertexArray(quad(gl));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindVertexArray(null);
}

export function target(gl, w, h, float = true) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  const canFloat = float && gl.getExtension('EXT_color_buffer_float');
  if (canFloat) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { tex, fbo, w, h };
}

const BRIGHT = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform float uThresh; uniform vec2 uTexel;
void main(){
  // 4-tap downsample + soft threshold
  vec3 c = vec3(0.0);
  c += texture(uSrc, vUv + uTexel * vec2(-1.0, -1.0)).rgb;
  c += texture(uSrc, vUv + uTexel * vec2( 1.0, -1.0)).rgb;
  c += texture(uSrc, vUv + uTexel * vec2(-1.0,  1.0)).rgb;
  c += texture(uSrc, vUv + uTexel * vec2( 1.0,  1.0)).rgb;
  c *= 0.25;
  float l = max(c.r, max(c.g, c.b));
  float k = uThresh <= 0.0 ? 1.0 : smoothstep(uThresh, uThresh + 0.6, l);
  o = vec4(c * k, 1.0);
}`;

const BLUR = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uSrc; uniform vec2 uDir;
void main(){
  vec3 c = texture(uSrc, vUv).rgb * 0.2270270270;
  c += texture(uSrc, vUv + uDir * 1.3846153846).rgb * 0.3162162162;
  c += texture(uSrc, vUv - uDir * 1.3846153846).rgb * 0.3162162162;
  c += texture(uSrc, vUv + uDir * 3.2307692308).rgb * 0.0702702703;
  c += texture(uSrc, vUv - uDir * 3.2307692308).rgb * 0.0702702703;
  o = vec4(c, 1.0);
}`;

const COMPOSITE = `#version 300 es
precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uScene; uniform sampler2D uB1; uniform sampler2D uB2; uniform sampler2D uB3;
uniform float uBloom; uniform float uVig; uniform float uCA; uniform float uExposure; uniform float uSat;
uniform vec3 uLift; uniform vec3 uGain; uniform float uToneMap; uniform vec2 uRes; uniform float uTime; uniform float uGrain;
${TONE}
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){
  vec2 uv = vUv;
  vec2 dc = uv - 0.5;
  float r2 = dot(dc, dc);
  vec3 col;
  if (uCA > 0.0) {
    vec2 off = dc * r2 * uCA;
    col.r = texture(uScene, uv + off).r;
    col.g = texture(uScene, uv).g;
    col.b = texture(uScene, uv - off).b;
  } else col = texture(uScene, uv).rgb;
  vec3 bloom = texture(uB1, uv).rgb * 0.5 + texture(uB2, uv).rgb * 0.8 + texture(uB3, uv).rgb * 1.1;
  col += bloom * uBloom;
  col *= uExposure;
  if (uToneMap > 0.5) col = aces(col);
  col = sat(col, uSat);
  col = col * uGain + uLift * (1.0 - col);
  float vig = 1.0 - uVig * smoothstep(0.1, 0.85, r2 * 1.6);
  col *= vig;
  // ordered dither to avoid banding in dark gradients
  float n = h12(gl_FragCoord.xy + fract(uTime) * 91.7) - 0.5;
  col += n * (1.5 / 255.0) + n * uGrain;
  o = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

export function createPost(gl, W, H, opts = {}) {
  const o = Object.assign({ bloom: 0.6, thresh: 0.8, vig: 0.35, ca: 0.0, exposure: 1.0, sat: 1.0, lift: [0, 0, 0], gain: [1, 1, 1], tonemap: true, grain: 0.0 }, opts);
  const scene = target(gl, W, H, true);
  const w2 = Math.max(1, W >> 1), h2 = Math.max(1, H >> 1);
  const w4 = Math.max(1, W >> 2), h4 = Math.max(1, H >> 2);
  const w8 = Math.max(1, W >> 3), h8 = Math.max(1, H >> 3);
  const a2 = target(gl, w2, h2), b2 = target(gl, w2, h2);
  const a4 = target(gl, w4, h4), b4 = target(gl, w4, h4);
  const a8 = target(gl, w8, h8), b8 = target(gl, w8, h8);
  const pBright = compile(gl, VERT.replace('out vec2 vUv;', 'out vec2 vUv;'), BRIGHT);
  const pBlur = compile(gl, VERT, BLUR);
  const pComp = compile(gl, VERT, COMPOSITE);

  function blurPass(src, tmp, w, h, radius) {
    gl.useProgram(pBlur.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, tmp.fbo); gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(pBlur.u.uSrc, 0); gl.uniform2f(pBlur.u.uDir, radius / w, 0); drawQuad(gl);
    gl.bindFramebuffer(gl.FRAMEBUFFER, src.fbo);
    gl.bindTexture(gl.TEXTURE_2D, tmp.tex);
    gl.uniform2f(pBlur.u.uDir, 0, radius / h); drawQuad(gl);
  }
  function down(src, dst, w, h, thresh) {
    gl.useProgram(pBright.p);
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo); gl.viewport(0, 0, w, h);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(pBright.u.uSrc, 0); gl.uniform1f(pBright.u.uThresh, thresh);
    gl.uniform2f(pBright.u.uTexel, 0.5 / src.w, 0.5 / src.h);
    drawQuad(gl);
  }
  return {
    scene,
    opts: o,
    run(t) {
      down(scene, a2, w2, h2, o.thresh);
      blurPass(a2, b2, w2, h2, 1.0);
      down(a2, a4, w4, h4, 0.0);
      blurPass(a4, b4, w4, h4, 1.5);
      down(a4, a8, w8, h8, 0.0);
      blurPass(a8, b8, w8, h8, 2.0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.useProgram(pComp.p);
      const u = pComp.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene.tex); gl.uniform1i(u.uScene, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, a2.tex); gl.uniform1i(u.uB1, 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, a4.tex); gl.uniform1i(u.uB2, 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, a8.tex); gl.uniform1i(u.uB3, 3);
      gl.uniform1f(u.uBloom, o.bloom); gl.uniform1f(u.uVig, o.vig); gl.uniform1f(u.uCA, o.ca);
      gl.uniform1f(u.uExposure, o.exposure); gl.uniform1f(u.uSat, o.sat);
      gl.uniform3fv(u.uLift, o.lift); gl.uniform3fv(u.uGain, o.gain);
      gl.uniform1f(u.uToneMap, o.tonemap ? 1 : 0); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uTime, t);
      gl.uniform1f(u.uGrain, o.grain);
      drawQuad(gl);
      gl.activeTexture(gl.TEXTURE0);
    }
  };
}

// Convenience: a single fragment-shader scene rendered through the post chain.
export function fragScene(gl, W, H, fsSrc, postOpts, duration, extraUniforms) {
  const prog = compile(gl, VERT, fsSrc);
  const post = createPost(gl, W, H, postOpts);
  return {
    duration,
    render(t) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, post.scene.fbo);
      gl.viewport(0, 0, W, H);
      gl.useProgram(prog.p);
      gl.uniform2f(prog.u.uRes, W, H);
      gl.uniform1f(prog.u.uTime, t);
      if (prog.u.uDur) gl.uniform1f(prog.u.uDur, duration);
      if (extraUniforms) extraUniforms(gl, prog, t);
      drawQuad(gl);
      post.run(t);
    }
  };
}
