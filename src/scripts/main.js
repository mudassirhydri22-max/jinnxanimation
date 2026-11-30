/* Jinnx Animations: site motion and behaviour.
   One file on purpose: every part of the trailer grammar (leader, letterbox, cuts,
   slate, reel) shares the same motion state and video manager. */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

import { films as FILMS, attractions as ATTRACTIONS, holderOf } from '../data/films.js';
import { work as WORK } from '../data/work.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

/* ------------------------------------------------------------------ config */
const ENV = (typeof import.meta !== 'undefined' && import.meta.env) || {};
const CONFIG = {
  email: 'hello@jinnxanimations.com',
  // Set PUBLIC_FORM_ENDPOINT (e.g. a Formspree or Web3Forms URL) to receive briefs directly.
  formEndpoint: ENV.PUBLIC_FORM_ENDPOINT || '',
  media: (typeof window !== 'undefined' && window.__JX_MEDIA) || '/media/',
  preview: typeof window !== 'undefined' && window.__JX_PREVIEW === true,
  fps: 24,
  runtime: 150, // seconds of "trailer" the full page scroll maps onto (HUD timecode)
};

const SHOTS = {
  ember: 'Smokeless fire',
  ink: 'Ink in water',
  form: 'Chrome ring',
  vista: 'Lantern valley',
  planet: 'Ringed giant',
  words: 'Once upon a time',
};
const HERO_ORDER = ['ember', 'form', 'vista', 'planet', 'ink'];
const HERO_HOLD = 3.8; // seconds per shot in the hero reel
// where each shot starts inside reel.mp4 (seconds), written by the reel build
const REEL_MARKS = { ember: 2.65, ink: 7.35, form: 12.05, vista: 16.75, planet: 21.45, words: 26.15 };

/* ------------------------------------------------------------------ utils */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const root = document.documentElement;
const mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const mqFine = window.matchMedia('(hover: hover) and (pointer: fine)');
const safe = (fn, fallback = null) => { try { return fn(); } catch (e) { return fallback; } };
const store = {
  get: (k) => safe(() => localStorage.getItem(k)),
  set: (k, v) => safe(() => localStorage.setItem(k, v)),
};
const session = {
  get: (k) => safe(() => sessionStorage.getItem(k)),
  set: (k, v) => safe(() => sessionStorage.setItem(k, v)),
};
const pad = (n, l = 2) => String(Math.floor(n)).padStart(l, '0');
const timecode = (sec, fps = CONFIG.fps) => {
  const f = Math.max(0, Math.floor(sec * fps));
  return `${pad(f / (fps * 3600))}:${pad((f / (fps * 60)) % 60)}:${pad((f / fps) % 60)}:${pad(f % fps)}`;
};
const px = (v) => `${Math.round(v * 100) / 100}px`;
const navH = () => (window.innerWidth <= 720 ? 52 : 56);
const hudH = () => (window.innerWidth <= 720 ? 36 : 40);

ScrollTrigger.config({ ignoreMobileResize: true });

/* ------------------------------------------------------------------ motion state */
// reduced: the OS asks for less motion, so scroll choreography is replaced by a static layout.
// motion.on: the visitor's pause toggle; pauses video and loops without changing layout.
const reduced = mqReduce.matches;
const motion = {
  on: !root.classList.contains('motion-off'),
  subs: new Set(),
  set(on) {
    this.on = on;
    root.classList.toggle('motion-off', !on);
    store.set('jx-motion', on ? 'on' : 'off');
    this.subs.forEach((f) => f(on));
  },
  onChange(f) { this.subs.add(f); },
};

function initMotionToggle() {
  const btn = $('.motion-btn');
  if (!btn) return;
  const label = $('span', btn);
  const sync = () => {
    btn.setAttribute('aria-pressed', String(!motion.on));
    label.textContent = motion.on ? 'Pause motion' : 'Play motion';
  };
  btn.addEventListener('click', () => motion.set(!motion.on));
  motion.onChange(sync);
  sync();
}

/* ------------------------------------------------------------------ video manager */
// AV1 files are about half the size; use them where the browser decodes AV1 smoothly,
// and fall back to H.264 everywhere else (older iPhones, phones without AV1 hardware).
let useAV1 = false;
async function probeCodec() {
  const force = new URLSearchParams(window.location.search).get('codec');
  if (force) { useAV1 = force === 'av1'; return; }
  const type = 'video/mp4; codecs="av01.0.05M.08"';
  const probe = document.createElement('video');
  if (!probe.canPlayType || !probe.canPlayType(type)) return;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  if (!navigator.mediaCapabilities || !navigator.mediaCapabilities.decodingInfo) { useAV1 = !coarse; return; }
  try {
    const info = await navigator.mediaCapabilities.decodingInfo({
      type: 'file', video: { contentType: type, width: 1920, height: 1080, bitrate: 1600000, framerate: 24 },
    });
    useAV1 = Boolean(info.supported && info.smooth && (info.powerEfficient || !coarse));
  } catch (e) { useAV1 = !coarse; }
}
const ext = () => (useAV1 ? '.av1.mp4' : '.mp4');
function isPortrait(el) {
  const w = el.clientWidth || window.innerWidth;
  const h = el.clientHeight || window.innerHeight;
  return h > w * 1.05;
}
function srcFor(shot, el) {
  if (isPortrait(el)) return `${CONFIG.media}${shot}-portrait${ext()}`;
  const w = (el.clientWidth || window.innerWidth) * Math.min(window.devicePixelRatio || 1, 2);
  return `${CONFIG.media}${shot}-${w > 1500 ? 1080 : 720}${ext()}`;
}
function posterFor(shot, el) {
  return `${CONFIG.media}${shot}-poster${isPortrait(el) ? '-portrait' : ''}.jpg`;
}
function ensureSrc(v) {
  const film = v.dataset.filmLoop;
  const shot = v.dataset.shot;
  if (!film && !shot) return;
  const want = film ? filmMedia(film, 'loop') : srcFor(shot, v);
  if (v.dataset.src !== want) {
    v.dataset.src = want;
    v.src = want;
  }
}
function playVideo(v) {
  if (!motion.on) return;
  ensureSrc(v);
  const p = v.play();
  if (p && p.catch) p.catch(() => {});
}

const lazyVideos = new Set();
let videoObserver = null;
function initLazyVideos() {
  const vids = $$('video[data-shot], video[data-film-loop]').filter((v) => !v.closest('[data-reel]') && !v.closest('.act'));
  vids.forEach((v) => {
    v.poster = v.dataset.filmLoop ? filmImage(v.dataset.filmLoop, 'poster') : posterFor(v.dataset.shot, v);
    v.muted = true;
    v.loop = true;
    lazyVideos.add(v);
  });
  videoObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      const v = e.target;
      v.__inView = e.isIntersecting;
      if (e.isIntersecting) playVideo(v);
      else v.pause();
    });
  }, { rootMargin: '120px 0px', threshold: 0.01 });
  vids.forEach((v) => videoObserver.observe(v));
  motion.onChange((on) => {
    lazyVideos.forEach((v) => { if (on && v.__inView) playVideo(v); else v.pause(); });
  });
}

/* ------------------------------------------------------------------ HUD: timecode, playhead, scene label */
const hud = {
  sc: null, name: null, tc: null, playhead: null, heroActive: true, active: null,
  init() {
    this.sc = $('[data-hud-sc]');
    this.name = $('[data-hud-name]');
    this.tc = $('[data-hud-tc]');
    this.playhead = $('.playhead span');
    let ticking = false;
    const update = () => {
      ticking = false;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, window.scrollY / max));
      if (this.tc) this.tc.textContent = timecode(p * CONFIG.runtime);
      if (this.playhead) this.playhead.style.setProperty('--progress', p.toFixed(4));
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
    // scene labels from each section's data-hud="SC 03|Now showing"
    const navLinks = $$('.nav a');
    $$('[data-hud]').forEach((sec) => {
      ScrollTrigger.create({
        trigger: sec, start: 'top 55%', end: 'bottom 55%',
        onToggle: (self) => {
          if (!self.isActive) return;
          this.active = sec;
          this.heroActive = sec.id === 'top';
          if (this.heroActive) this.setShot(heroReel.current());
          else this.refresh(sec);
          navLinks.forEach((a) => a.setAttribute('aria-current', String(a.getAttribute('href') === `#${sec.id}`)));
        },
      });
    });
  },
  set(sc, name) {
    if (this.sc) this.sc.textContent = sc;
    if (this.name) this.name.textContent = name;
  },
  // re-read a section's data-hud="SC 05|Label" (the screening room rewrites its label per film)
  refresh(sec) {
    if (!sec || this.active !== sec) return;
    const [sc, name] = sec.dataset.hud.split('|');
    this.set(sc, name);
  },
  setShot(shot) {
    if (!this.heroActive || !shot) return;
    const i = HERO_ORDER.indexOf(shot) + 1;
    this.set('SC 01', `Studio sample · ${SHOTS[shot]} · shot ${pad(i)}/${pad(HERO_ORDER.length)}`);
  },
};

/* ------------------------------------------------------------------ letterbox bars */
const bars = { t: navH(), b: hudH(), open: 1 };
function scopeBars() {
  const vw = window.innerWidth, vh = window.innerHeight;
  if (vw / vh > 1.2) {
    const bar = Math.max(navH(), (vh - vw / 2.39) / 2);
    return { t: Math.min(bar, vh * 0.2), b: Math.min(Math.max(hudH(), bar), vh * 0.2) };
  }
  return { t: Math.max(navH(), vh * 0.13), b: Math.max(hudH(), vh * 0.11) };
}
function applyBars() {
  const half = window.innerHeight / 2;
  const t = half + (bars.t - half) * bars.open;
  const b = half + (bars.b - half) * bars.open;
  root.style.setProperty('--bar-t', px(t));
  root.style.setProperty('--bar-b', px(b));
}
function initLetterbox() {
  const hero = $('.hero');
  if (!hero) return;
  if (reduced) { applyBars(); return; }
  const s = scopeBars();
  bars.t = s.t; bars.b = s.b;
  applyBars();
  gsap.fromTo(bars,
    { t: () => scopeBars().t, b: () => scopeBars().b },
    {
      t: () => navH(), b: () => hudH(), ease: 'none', onUpdate: applyBars,
      scrollTrigger: { trigger: hero, start: 'top top', end: () => `+=${hero.offsetHeight * 0.6}`, scrub: 0.5, pin: true, anticipatePin: 1, invalidateOnRefresh: true },
    });
  window.addEventListener('resize', applyBars);
}

/* ------------------------------------------------------------------ hero reel: hard cuts between shots */
const heroReel = {
  vids: [], idx: 0, timer: null, inView: true,
  current() { return HERO_ORDER[this.idx]; },
  init() {
    const wrap = $('[data-reel]');
    if (!wrap) return;
    this.wrap = wrap;
    this.vids = $$('video', wrap);
    const [a, b] = this.vids;
    a.dataset.shot = HERO_ORDER[0];
    a.poster = posterFor(HERO_ORDER[0], wrap);
    a.muted = true; b.muted = true;
    if (motion.on) {
      a.src = srcFor(HERO_ORDER[0], wrap);
      a.loop = true;
      playVideo(a);
      // give the first shot the bandwidth, then line up the next one
      setTimeout(() => { if (!b.src) this.cue(b, HERO_ORDER[1]); }, 1400);
    }
    // ScrollTrigger (not IntersectionObserver) tracks visibility here: the hero is pinned, and the
    // pin's spacer swap on refresh can leave an observer reporting a visible hero as hidden.
    const hero = wrap.closest('.hero');
    const trig = hero.parentElement && hero.parentElement.classList.contains('pin-spacer') ? hero.parentElement : hero;
    ScrollTrigger.create({
      trigger: trig, start: 'top bottom', end: 'bottom top',
      onToggle: (self) => { this.inView = self.isActive; this.inView ? this.resume() : this.pause(); },
    });
    motion.onChange((on) => (on ? this.resume() : this.pause()));
    hud.setShot(HERO_ORDER[0]);
    this.schedule();
  },
  cue(v, shot) {
    v.dataset.shot = shot;
    v.poster = posterFor(shot, this.wrap);
    v.loop = true;
    v.preload = 'auto';
    v.src = srcFor(shot, this.wrap);
    v.load();
  },
  schedule() {
    clearTimeout(this.timer);
    if (!motion.on || !this.inView || playerOpen()) return;
    this.timer = setTimeout(() => this.cut(), HERO_HOLD * 1000);
  },
  cut() {
    const cur = this.vids.find((v) => v.classList.contains('is-on'));
    const nxt = this.vids.find((v) => v !== cur);
    if (!nxt || nxt.readyState < 2) { this.timer = setTimeout(() => this.cut(), 400); return; }
    this.idx = (this.idx + 1) % HERO_ORDER.length;
    nxt.currentTime = 0;
    const p = nxt.play();
    if (p && p.catch) p.catch(() => {});
    nxt.classList.add('is-on');
    cur.classList.remove('is-on');
    cur.pause();
    hud.setShot(this.current());
    setTimeout(() => this.cue(cur, HERO_ORDER[(this.idx + 1) % HERO_ORDER.length]), 250);
    this.schedule();
  },
  pause() { clearTimeout(this.timer); this.vids.forEach((v) => v.pause()); },
  resume() {
    if (!motion.on || !this.inView || playerOpen()) return;
    const cur = this.vids.find((v) => v.classList.contains('is-on'));
    if (cur) { if (!cur.src) cur.src = srcFor(this.current(), this.wrap); const p = cur.play(); if (p && p.catch) p.catch(() => {}); }
    const nxt = this.vids.find((v) => v !== cur);
    if (nxt && !nxt.src) this.cue(nxt, HERO_ORDER[(this.idx + 1) % HERO_ORDER.length]);
    this.schedule();
  },
};

/* ------------------------------------------------------------------ leader countdown + opening titles */
function runLeader() {
  const leader = $('.leader');
  if (!root.classList.contains('intro') || !leader) return Promise.resolve(false);
  clearTimeout(window.__jxIntroTimer);
  session.set('jx-leader', '1');
  return new Promise((resolve) => {
    const num = $('.leader-num', leader);
    const sweep = $('.leader-sweep', leader);
    const st = { a: 0 };
    const beat = 0.36;
    const tl = gsap.timeline({ onComplete: done });
    [3, 2, 1].forEach((n, i) => {
      tl.call(() => { num.textContent = String(n); }, null, i * beat);
      tl.fromTo(st, { a: 0 }, { a: 360, duration: beat, ease: 'none', onUpdate: () => sweep.style.setProperty('--sweep', `${st.a}deg`) }, i * beat);
      tl.fromTo(leader, { backgroundColor: 'oklch(0.22 0.006 70)' }, { backgroundColor: 'oklch(0.19 0.006 70)', duration: beat * 0.5, ease: 'steps(3)', yoyo: true, repeat: 1 }, i * beat);
    });
    let finished = false;
    function done() {
      if (finished) return;
      finished = true;
      root.classList.remove('intro');
      off();
      resolve(true);
    }
    const skip = () => { tl.progress(1); done(); };
    const off = () => {
      window.removeEventListener('keydown', skip);
      window.removeEventListener('wheel', skip);
      window.removeEventListener('touchstart', skip);
      leader.removeEventListener('click', skip);
    };
    window.addEventListener('keydown', skip, { once: true });
    window.addEventListener('wheel', skip, { once: true, passive: true });
    window.addEventListener('touchstart', skip, { once: true, passive: true });
    leader.addEventListener('click', skip);
  });
}

function fontsReady(timeout = 1800) {
  return Promise.race([
    document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(),
    new Promise((r) => setTimeout(r, timeout)),
  ]);
}

async function openingTitles(fromLeader) {
  const title = $('.hero-title');
  const others = $$('.hero-presents, .hero-lead, .starter legend, .chips, .hero-actions');
  if (reduced) return;
  const presents = $('.presents');
  const tl = gsap.timeline();
  if (fromLeader && presents) {
    root.classList.add('intro-ready');
    // set synchronously, in the same frame the leader clears, so the cut lands on the card and not on bare bars
    gsap.set(presents, { opacity: 1 });
    bars.open = 0; applyBars();
    tl.set(presents, { opacity: 0 }, 0.95)
      .add(() => root.classList.remove('intro-ready'));
  } else {
    bars.open = 0.0; applyBars();
  }
  tl.to(bars, { open: 1, duration: 0.95, ease: 'expo.inOut', onUpdate: applyBars }, fromLeader ? '-=0.15' : 0.05);
  await fontsReady();
  if (title) {
    SplitText.create(title, {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, { yPercent: 108, duration: 1.1, ease: 'expo.out', stagger: 0.09, delay: fromLeader ? 1.3 : 0.5 }),
    });
  }
  gsap.from(others, { y: 18, opacity: 0, duration: 0.8, ease: 'expo.out', stagger: 0.07, delay: fromLeader ? 1.55 : 0.75, clearProps: 'transform,opacity' });
}

/* ------------------------------------------------------------------ act one: title cards cut on scroll */
function initActOne() {
  const act = $('.act');
  if (!act) return;
  const cards = $$('.card', act);
  const flash = $('.flash', act);
  const shotVideos = cards.map((c) => $('video', c));
  shotVideos.forEach((v) => { if (v) { v.poster = posterFor(v.dataset.shot, v); v.muted = true; v.loop = true; } });
  if (reduced) {
    // static stack: every card is a full section; videos still play in view when motion is on
    shotVideos.forEach((v) => { if (v) { lazyVideos.add(v); videoObserver && videoObserver.observe(v); } });
    return;
  }
  act.classList.add('is-pinned');
  let current = 0;
  const pushers = cards.map((c) => {
    const target = $('.card-inner', c) || $('video', c);
    if (!target) return () => {};
    const set = gsap.quickSetter(target, 'css');
    return (v) => set({ scale: v });
  });
  const setActive = (idx) => {
    if (idx === current) return;
    cards[current].classList.remove('is-on');
    cards[idx].classList.add('is-on');
    const prevV = shotVideos[current];
    if (prevV) prevV.pause();
    const v = shotVideos[idx];
    if (v) { v.currentTime = 0; playVideo(v); }
    if (cards[idx].classList.contains('card--amber') && motion.on && flash) {
      gsap.fromTo(flash, { opacity: 0.42 }, { opacity: 0, duration: 0.22, ease: 'power2.out' });
    }
    current = idx;
  };
  const st = ScrollTrigger.create({
    trigger: act, start: 'top top', end: () => `+=${window.innerHeight * cards.length * 0.82}`,
    pin: true, anticipatePin: 1, invalidateOnRefresh: true,
    onUpdate: (self) => {
      const f = self.progress * cards.length;
      const idx = Math.min(cards.length - 1, Math.floor(f));
      setActive(idx);
      const local = Math.min(1, Math.max(0, f - idx));
      pushers[idx](1 + local * 0.07);
    },
    onLeave: () => { const v = shotVideos[current]; if (v) v.pause(); },
    onEnterBack: () => { const v = shotVideos[current]; if (v) playVideo(v); },
    onLeaveBack: () => { const v = shotVideos[current]; if (v) v.pause(); },
  });
  motion.onChange((on) => { const v = shotVideos[current]; if (v) { on ? playVideo(v) : v.pause(); } });
  actResume = () => { const v = shotVideos[current]; if (v && st.isActive) playVideo(v); };
}
let actResume = () => {};

// ScrollTrigger moves pinned sections in and out of their spacers on every refresh, and the
// browser pauses any video that leaves the document. Restart whatever should be playing.
function resumeVisibleVideos() {
  if (!motion.on || playerOpen()) return;
  heroReel.resume();
  screeningRoom.resume();
  const vh = window.innerHeight, vw = window.innerWidth;
  lazyVideos.forEach((v) => {
    const r = v.getBoundingClientRect();
    v.__inView = r.width > 0 && r.bottom > -120 && r.top < vh + 120 && r.right > 0 && r.left < vw;
    if (v.__inView) playVideo(v);
  });
  actResume();
}

/* ------------------------------------------------------------------ now showing: the marquee lights up */
function initMarquee() {
  const m = $('.marquee');
  if (!m || reduced) return;
  ScrollTrigger.create({
    trigger: m, start: 'top 82%', once: true,
    onEnter: () => {
      if (!motion.on) return;
      gsap.timeline()
        .set(m, { opacity: 0.28 })
        .to(m, { opacity: 1, duration: 0.05 }, 0.06)
        .to(m, { opacity: 0.4, duration: 0.04 }, 0.16)
        .to(m, { opacity: 1, duration: 0.05 }, 0.3)
        .to(m, { opacity: 0.7, duration: 0.03 }, 0.42)
        .to(m, { opacity: 1, duration: 0.2, clearProps: 'opacity' }, 0.5);
    },
  });
}

/* ------------------------------------------------------------------ studio samples: the strip runs through the gate */
function initStrip() {
  const strip = $('[data-strip]');
  if (!strip) return;
  const track = $('.strip-track', strip);
  const section = strip.closest('.samples');
  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px) and (hover: hover) and (prefers-reduced-motion: no-preference)', () => {
    const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
    const tween = gsap.to(track, {
      x: () => -distance(), ease: 'none',
      scrollTrigger: {
        trigger: section, start: 'top top', end: () => `+=${distance()}`, pin: true, scrub: 0.6,
        anticipatePin: 1, invalidateOnRefresh: true,
      },
    });
    return () => tween.scrollTrigger && tween.scrollTrigger.kill();
  });
}

/* ------------------------------------------------------------------ process: the slate claps on every new scene */
function initSlate() {
  const slate = $('[data-slate]');
  const steps = $$('.step');
  if (!slate || !steps.length) return;
  const scene = $('[data-slate-scene]', slate);
  const title = $('[data-slate-title]', slate);
  const stick = $('.slate-stick--top', slate);
  let current = 0;
  const clap = () => {
    if (reduced || !motion.on) return;
    if (!stick || getComputedStyle(stick).display === 'none') {
      // compact slate (phones): the scene number snaps in instead of the clapstick
      if (scene) gsap.fromTo(scene, { yPercent: -35, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.4, ease: 'expo.out' });
      return;
    }
    gsap.timeline()
      .to(stick, { rotate: 0, y: 0, duration: 0.11, ease: 'power3.in' })
      .to(slate, { y: 2, duration: 0.05, ease: 'none' }, '>-0.01')
      .to(slate, { y: 0, duration: 0.18, ease: 'power2.out' })
      .to(stick, { rotate: -11, y: -4, duration: 0.55, ease: 'expo.out' }, '<');
  };
  const setStep = (i) => {
    if (i === current) return;
    steps[current].classList.remove('is-current');
    steps[i].classList.add('is-current');
    current = i;
    clap();
    if (scene) scene.textContent = steps[i].dataset.step;
    if (title) title.textContent = steps[i].dataset.title;
  };
  steps.forEach((s, i) => {
    ScrollTrigger.create({ trigger: s, start: 'top 58%', end: 'bottom 58%', onToggle: (self) => self.isActive && setStep(i) });
  });
}

/* ------------------------------------------------------------------ the brief: starter, format links, billing block */
function setFormat(value) {
  const sel = $('#f-format');
  if (!sel || !value) return;
  const opt = Array.from(sel.options).find((o) => o.value === value || o.text === value);
  if (opt) sel.value = opt.value;
}
// a film from the screening room goes into the synopsis as a reference, without overwriting what the visitor wrote
function setReference(title) {
  const story = $('#f-story');
  if (!story) return;
  const line = `Reference: ${title}`;
  const text = story.value.trim();
  if (!text || /^Reference: [^\n]*$/.test(text)) story.value = line;
  else if (!text.includes(line)) story.value = `${text}\n${line}`;
}
function goToBrief(focusName = true) {
  const target = $('#brief');
  if (!target) return;
  target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  if (focusName) {
    const name = $('#f-name');
    window.setTimeout(() => name && name.focus({ preventScroll: true }), reduced ? 50 : 900);
  }
}
function initBrief() {
  const starter = $('[data-starter]');
  if (starter) {
    starter.addEventListener('submit', (e) => {
      e.preventDefault();
      const chosen = $('input[name="starter-format"]:checked', starter);
      setFormat(chosen ? chosen.value : '');
      goToBrief();
    });
  }
  $$('a[data-format]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    setFormat(a.dataset.format);
    if (a.dataset.reference) setReference(a.dataset.reference);
    goToBrief();
  }));

  const form = $('[data-brief]');
  if (!form) return;
  const status = $('.bb-status', form);
  const btn = $('button[type="submit"]', form);
  const err = (name, msg) => {
    const field = form.elements[name];
    const holder = field && field.closest('.bb-field');
    const out = $(`[data-error-for="${name}"]`, form);
    if (holder) msg ? holder.setAttribute('data-invalid', '') : holder.removeAttribute('data-invalid');
    if (field) field.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (out) out.textContent = msg || '';
    return !msg;
  };
  const validate = () => {
    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const okName = err('name', name ? '' : 'Add your name so we know who is starring.');
    const okEmail = err('email', !email ? 'Add an email address so we can reply.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? '' : 'That email address looks incomplete. Check it and try again.');
    if (!okName) form.elements.name.focus();
    else if (!okEmail) form.elements.email.focus();
    return okName && okEmail;
  };
  ['name', 'email'].forEach((n) => form.elements[n].addEventListener('input', () => {
    if (form.elements[n].getAttribute('aria-invalid') === 'true') err(n, '');
  }));
  const compose = () => {
    const f = form.elements;
    const lines = [
      `Format: ${f.format.value}`,
      `Name: ${f.name.value.trim()}`,
      `Email: ${f.email.value.trim()}`,
      f.project.value.trim() && `Based on: ${f.project.value.trim()}`,
      f.opening.value.trim() && `Opening: ${f.opening.value.trim()}`,
      f.story.value.trim() && `\nSynopsis:\n${f.story.value.trim()}`,
    ].filter(Boolean);
    return {
      subject: `Brief: ${f.format.value}${f.project.value.trim() ? ` for ${f.project.value.trim()}` : ''}`,
      body: lines.join('\n'),
      data: Object.fromEntries(['format', 'name', 'email', 'project', 'opening', 'story'].map((k) => [k, f[k].value.trim()])),
    };
  };
  const showCopy = (text, intro) => {
    let box = $('.bb-copy', form);
    if (!box) {
      box = document.createElement('div');
      box.className = 'bb-copy';
      box.innerHTML = '<label class="sr-only" for="f-brief-copy">Your brief</label><textarea id="f-brief-copy" readonly></textarea><button class="copy-btn" type="button">Copy the brief</button>';
      $('.bb-actions', form).appendChild(box);
      const ta = $('textarea', box);
      $('button', box).addEventListener('click', () => copyText(ta.value, $('button', box), ta));
    }
    $('textarea', box).value = text;
    status.textContent = intro;
  };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validate()) return;
    const { subject, body, data } = compose();
    const full = `To: ${CONFIG.email}\nSubject: ${subject}\n\n${body}`;
    if (CONFIG.preview) {
      showCopy(full, `This preview cannot send messages. Copy your brief and email it to ${CONFIG.email}.`);
      return;
    }
    if (CONFIG.formEndpoint) {
      btn.disabled = true;
      status.textContent = 'Sending your brief…';
      try {
        const res = await fetch(CONFIG.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ ...data, _subject: subject }) });
        if (!res.ok) throw new Error(String(res.status));
        status.textContent = `Brief received. We will reply to ${data.email}.`;
        form.reset();
      } catch (er) {
        showCopy(full, `That did not go through. Check your connection and try again, or copy the brief and email it to ${CONFIG.email}.`);
      } finally {
        btn.disabled = false;
      }
      return;
    }
    // no form service configured: hand the brief to the visitor's email app
    window.location.href = `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    showCopy(full, 'Your email app should open with the brief filled in. If nothing opens, copy the brief below and send it to us.');
  });

  const copyEmail = $('[data-copy-email]');
  if (copyEmail) copyEmail.addEventListener('click', () => copyText(CONFIG.email, copyEmail, $('[data-email]')));
}

function copyText(text, btn, fallbackEl) {
  const done = (ok) => {
    const old = btn.dataset.label || btn.textContent;
    btn.dataset.label = old;
    btn.textContent = ok ? 'Copied' : 'Select and copy';
    window.setTimeout(() => { btn.textContent = old; }, 1800);
  };
  const select = () => {
    if (!fallbackEl) return;
    if (fallbackEl.select) { fallbackEl.focus(); fallbackEl.select(); return; }
    const r = document.createRange();
    r.selectNodeContents(fallbackEl);
    const s = window.getSelection();
    s.removeAllRanges(); s.addRange(r);
  };
  try {
    navigator.clipboard.writeText(text).then(() => done(true), () => { select(); done(false); });
  } catch (e) { select(); done(false); }
}

/* ------------------------------------------------------------------ reel player */
const reelPlayer = {
  isOpen: false,
  init() {
    const dlg = $('#reel');
    if (!dlg) return;
    this.dlg = dlg;
    this.v = $('[data-reel-video]', dlg);
    this.toggle = $('[data-reel-toggle]', dlg);
    this.scrub = $('[data-reel-scrub]', dlg);
    this.tc = $('[data-reel-tc]', dlg);
    this.barsEls = $$('.reel-bar', dlg);
    $$('[data-open-reel]').forEach((b) => b.addEventListener('click', (e) => {
      e.preventDefault();
      this.open(b.dataset.reelShot ? REEL_MARKS[b.dataset.reelShot] || 0 : 0, b);
    }));
    $('[data-close-reel]', dlg).addEventListener('click', () => this.close());
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); this.close(); });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) this.close(); });
    this.toggle.addEventListener('click', () => (this.v.paused ? this.play() : this.pause()));
    this.v.addEventListener('click', () => (this.v.paused ? this.play() : this.pause()));
    this.v.addEventListener('timeupdate', () => this.sync());
    this.v.addEventListener('ended', () => this.pause());
    this.scrub.addEventListener('input', () => {
      if (this.v.duration) this.v.currentTime = (this.scrub.value / 1000) * this.v.duration;
      this.sync();
    });
    dlg.addEventListener('keydown', (e) => {
      if (e.key === ' ' && e.target === dlg) { e.preventDefault(); this.v.paused ? this.play() : this.pause(); }
    });
  },
  open(at, opener) {
    if (!this.dlg || this.isOpen) return;
    this.opener = opener;
    this.isOpen = true;
    pauseBackground();
    const portrait = window.innerHeight > window.innerWidth * 1.05;
    this.dlg.classList.toggle('is-portrait', portrait);
    const size = portrait ? 'portrait' : (window.innerWidth * Math.min(window.devicePixelRatio || 1, 2) > 1500 ? '1080' : '720');
    const want = `${CONFIG.media}reel-${size}${ext()}`;
    this.v.poster = `${CONFIG.media}reel-poster${portrait ? '-portrait' : ''}.jpg`;
    if (this.v.dataset.src !== want) { this.v.dataset.src = want; this.v.src = want; }
    this.dlg.showModal();
    root.style.overflow = 'hidden';
    const seek = () => { try { this.v.currentTime = at || 0; } catch (e) {} };
    if (this.v.readyState >= 1) seek(); else this.v.addEventListener('loadedmetadata', seek, { once: true });
    this.play();
    if (!reduced) gsap.fromTo(this.barsEls, { scaleY: 1 }, { scaleY: 0, transformOrigin: (i) => (i ? '50% 100%' : '50% 0%'), duration: 0.75, ease: 'expo.inOut' });
    else gsap.set(this.barsEls, { scaleY: 0 });
    this.toggle.focus({ preventScroll: true });
  },
  close() {
    if (!this.isOpen) return;
    const finish = () => {
      this.pause();
      this.dlg.close();
      this.isOpen = false;
      root.style.overflow = '';
      resumeBackground();
      if (this.opener) this.opener.focus({ preventScroll: true });
    };
    if (reduced) { finish(); return; }
    gsap.to(this.barsEls, { scaleY: 1, duration: 0.45, ease: 'expo.in', onComplete: finish });
  },
  play() { const p = this.v.play(); if (p && p.catch) p.catch(() => {}); this.toggle.dataset.paused = 'false'; this.toggle.setAttribute('aria-label', 'Pause the reel'); },
  pause() { this.v.pause(); this.toggle.dataset.paused = 'true'; this.toggle.setAttribute('aria-label', 'Play the reel'); },
  sync() {
    const d = this.v.duration || 0;
    if (d) this.scrub.value = String(Math.round((this.v.currentTime / d) * 1000));
    this.tc.textContent = timecode(this.v.currentTime || 0);
  },
};

/* ------------------------------------------------------------------ screening room: open films on one screen */
// Every film here is by Blender Studio (© Blender Foundation, Creative Commons). None of it is Jinnx work,
// and the credit line travels with the film everywhere it shows: the screen plate, the HUD and the player.
// The same player also plays the studio's own work (src/data/work.js, `own`), credited to Jinnx and
// served from media/work/ instead.
const OWN = WORK.map((w) => ({ ...w, own: true }));
const FILM = Object.fromEntries([...FILMS, ...ATTRACTIONS, ...OWN].map((f) => [f.id, f]));
const PEERTUBE = 'https://video.blender.org';
const mediaDir = (id) => (FILM[id] && FILM[id].own ? 'work/' : 'films/');
const filmMedia = (id, kind) => `${CONFIG.media}${mediaDir(id)}${id}-${kind}${ext()}`;
const filmImage = (id, kind) => `${CONFIG.media}${mediaDir(id)}${id}-${kind}.jpg`;
const startLabel = (format) => `Start ${/^[aeiou]/i.test(format) ? 'an' : 'a'} ${/^\d/.test(format) ? format : format.toLowerCase()}`;
const filmCredit = (f) => `${f.title} (${f.year}) · © ${holderOf(f)} · ${f.licence.name}`;

// while a full-screen player is open, the hero reel, the loops and the screen all wait
const playerOpen = () => reelPlayer.isOpen || screeningPlayer.isOpen;
function pauseBackground() {
  heroReel.pause();
  lazyVideos.forEach((v) => v.pause());
  screeningRoom.pause();
}
function resumeBackground() {
  if (playerOpen()) return;
  heroReel.resume();
  lazyVideos.forEach((v) => { if (v.__inView) playVideo(v); });
  screeningRoom.resume();
}

const screeningRoom = {
  id: FILMS[0].id, auto: true, hold: false, inView: false, video: null,
  init() {
    const sec = $('[data-screening]');
    if (!sec) return;
    this.sec = sec;
    this.video = $('[data-screen-video]', sec);
    this.buttons = $$('[data-film]', sec);
    this.el = {
      stage: $('[data-screen-stage]', sec),
      plate: $('[data-screen-plate]', sec),
      title: $('[data-screen-title]', sec),
      note: $('[data-screen-note]', sec),
      genre: $('[data-screen-genre]', sec),
      runtime: $('[data-screen-runtime]', sec),
      aspect: $('[data-screen-aspect]', sec),
      forLabel: $('[data-screen-for]', sec),
      fullRuntime: $('[data-screen-full-runtime]', sec),
      cta: $('[data-screen-cta]', sec),
    };
    const v = this.video;
    v.muted = true;
    // until someone picks a film, each loop plays once and the programme moves on to the next
    v.loop = false;
    v.poster = filmImage(this.id, 'poster');
    v.addEventListener('ended', () => {
      if (this.auto && !this.hold) this.select(this.next(), false);
      else { v.currentTime = 0; this.resume(); }
    });
    this.buttons.forEach((b) => b.addEventListener('click', () => this.select(b.dataset.film, true)));
    const list = $('.programme', sec);
    list.addEventListener('keydown', (e) => {
      const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      const i = this.buttons.indexOf(document.activeElement);
      if (!(e.key in keys) || i < 0) return;
      e.preventDefault();
      this.buttons[(i + keys[e.key] + this.buttons.length) % this.buttons.length].focus();
    });
    // reading the notes or the programme holds the current film on screen
    const grid = $('.screening-grid', sec);
    grid.addEventListener('pointerenter', () => { this.hold = true; });
    grid.addEventListener('pointerleave', () => { this.hold = false; });
    grid.addEventListener('focusin', () => { this.hold = true; });
    grid.addEventListener('focusout', (e) => { if (!grid.contains(e.relatedTarget)) this.hold = false; });
    $$('[data-screening-play]', sec).forEach((b) => b.addEventListener('click', () => screeningPlayer.open(this.id, 'clip', b)));
    $$('[data-screening-full]', sec).forEach((b) => b.addEventListener('click', () => screeningPlayer.open(this.id, 'full', b)));
    new IntersectionObserver((entries) => entries.forEach((e) => {
      this.inView = e.isIntersecting;
      if (this.inView) this.resume(); else this.pause();
    }), { rootMargin: '120px 0px', threshold: 0.01 }).observe(v);
    motion.onChange((on) => (on ? this.resume() : this.pause()));
  },
  next() {
    const i = FILMS.findIndex((f) => f.id === this.id);
    return FILMS[(i + 1) % FILMS.length].id;
  },
  select(id, byUser) {
    const f = FILM[id];
    if (!f || !this.video) return;
    if (byUser) { this.auto = false; this.video.loop = true; }
    const changed = id !== this.id;
    this.id = id;
    this.buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.film === id)));
    // on small screens the programme scrolls sideways: bring the chosen ticket into view without moving the page
    const list = this.buttons[0].closest('.programme');
    const btn = this.buttons.find((b) => b.dataset.film === id);
    if (list.scrollWidth > list.clientWidth + 1 && btn) {
      const li = btn.parentElement;
      // the list is positioned, so offsetLeft is measured from its own edge and ignores its scroll
      list.scrollTo({ left: li.offsetLeft - parseFloat(getComputedStyle(list).paddingLeft || 0), behavior: reduced ? 'auto' : 'smooth' });
    }
    const el = this.el;
    el.plate.textContent = `${filmCredit(f)} · excerpt`;
    el.title.textContent = f.title;
    el.note.textContent = f.note;
    el.genre.textContent = f.genre;
    el.runtime.textContent = f.runtime;
    el.aspect.textContent = f.aspect;
    el.forLabel.textContent = f.forLabel.toLowerCase();
    el.fullRuntime.textContent = f.runtime;
    el.stage.setAttribute('aria-label', `Play an excerpt of ${f.title}, with sound`);
    el.cta.textContent = startLabel(f.format);
    el.cta.dataset.format = f.format;
    el.cta.dataset.reference = `${f.title} (Blender Studio, ${f.year})`;
    const sc = this.sec.dataset.hud.split('|')[0];
    this.sec.dataset.hud = `${sc}|Screening · ${f.title} · © ${holderOf(f)}`;
    hud.refresh(this.sec);
    if (!changed) return;
    // a hard cut: the new film's still lands at once, its loop takes over when it is ready
    const v = this.video;
    v.pause();
    v.poster = filmImage(id, 'poster');
    v.removeAttribute('src');
    delete v.dataset.src;
    v.load();
    this.resume();
  },
  resume() {
    const v = this.video;
    if (!v || !motion.on || !this.inView || playerOpen()) return;
    const want = filmMedia(this.id, 'loop');
    if (v.dataset.src !== want) { v.dataset.src = want; v.src = want; }
    const p = v.play();
    if (p && p.catch) p.catch(() => {});
  },
  pause() { if (this.video) this.video.pause(); },
};

const screeningPlayer = {
  isOpen: false, mode: 'clip', id: null, muted: false, iframe: null,
  init() {
    const dlg = $('#screening-player');
    if (!dlg) return;
    this.dlg = dlg;
    this.v = $('[data-sp-video]', dlg);
    this.frame = $('[data-sp-frame]', dlg);
    this.title = $('[data-sp-title]', dlg);
    this.credit = $('[data-sp-credit]', dlg);
    this.toggle = $('[data-sp-toggle]', dlg);
    this.sound = $('[data-sp-sound]', dlg);
    this.scrub = $('[data-sp-scrub]', dlg);
    this.tc = $('[data-sp-tc]', dlg);
    this.modeBtn = $('[data-sp-mode]', dlg);
    this.page = $('[data-sp-page]', dlg);
    this.barsEls = $$('.reel-bar', dlg);
    $('[data-sp-close]', dlg).addEventListener('click', () => this.close());
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); this.close(); });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) this.close(); });
    this.toggle.addEventListener('click', () => (this.v.paused ? this.play() : this.pause()));
    this.v.addEventListener('click', () => (this.v.paused ? this.play() : this.pause()));
    this.v.addEventListener('timeupdate', () => this.sync());
    this.v.addEventListener('ended', () => this.pause());
    this.scrub.addEventListener('input', () => {
      if (this.v.duration) this.v.currentTime = (this.scrub.value / 1000) * this.v.duration;
      this.sync();
    });
    this.sound.addEventListener('click', () => { this.muted = !this.muted; this.v.muted = this.muted; this.syncSound(); });
    this.modeBtn.addEventListener('click', () => this.setMode(this.mode === 'full' ? 'clip' : 'full', true));
    dlg.addEventListener('keydown', (e) => {
      const ownFilm = FILM[this.id] && FILM[this.id].own;
      if (e.key === ' ' && e.target === dlg && (this.mode === 'clip' || ownFilm)) { e.preventDefault(); this.v.paused ? this.play() : this.pause(); }
    });
    $$('[data-screening-open]').forEach((b) => b.addEventListener('click', () => this.open(b.dataset.screeningOpen, 'clip', b)));
  },
  open(id, mode, opener) {
    const f = FILM[id];
    if (!this.dlg || !f || this.isOpen) return;
    this.id = id;
    this.opener = opener;
    this.isOpen = true;
    pauseBackground();
    this.title.textContent = f.title;
    // our own work has no outside film page
    this.page.hidden = !f.page;
    if (f.page) this.page.href = f.page;
    this.dlg.style.setProperty('--ar', String(f.ar));
    this.dlg.showModal();
    root.style.overflow = 'hidden';
    this.setMode(mode, false);
    if (!reduced) gsap.fromTo(this.barsEls, { scaleY: 1 }, { scaleY: 0, transformOrigin: (i) => (i ? '50% 100%' : '50% 0%'), duration: 0.75, ease: 'expo.inOut' });
    else gsap.set(this.barsEls, { scaleY: 0 });
    (mode === 'full' ? this.modeBtn : this.toggle).focus({ preventScroll: true });
  },
  setMode(mode, fromButton) {
    const f = FILM[this.id];
    this.mode = mode;
    const full = mode === 'full';
    if (f.own) { this.setOwnMode(f, full, fromButton); return; }
    this.dlg.classList.toggle('is-full', full);
    const whole = f.fullLabel || 'full film';
    this.credit.textContent = ` · ${f.year} · © ${holderOf(f)} · ${f.licence.name} · ${full ? `${whole} from video.blender.org` : (f.clipLabel || 'excerpt')}`;
    this.modeBtn.textContent = full ? 'Back to the excerpt' : `Watch the ${whole} · ${f.runtime}`;
    // trailers play whole, so there is no full film to switch to
    this.modeBtn.hidden = f.full === false || !f.peertube;
    if (full) {
      this.pause();
      // the embed is created on demand, so Blender's server is only contacted when someone asks for the film
      if (!this.iframe) {
        const ifr = document.createElement('iframe');
        ifr.className = 'sp-embed';
        ifr.title = `${f.title}, the full film, playing from Blender's video server`;
        ifr.allow = 'autoplay; fullscreen; picture-in-picture';
        ifr.allowFullscreen = true;
        ifr.src = `${PEERTUBE}/videos/embed/${f.peertube}?autoplay=1&title=0&warningTitle=0&peertubeLink=0&p2p=0`;
        // the embedded player can take focus as it loads, which would swallow Escape; hand it back to our controls
        ifr.addEventListener('load', () => { if (document.activeElement === ifr) this.modeBtn.focus({ preventScroll: true }); }, { once: true });
        this.frame.appendChild(ifr);
        this.iframe = ifr;
      }
    } else {
      this.removeEmbed();
      const want = filmMedia(this.id, 'clip');
      this.v.poster = filmImage(this.id, 'still');
      if (this.v.dataset.src !== want) { this.v.dataset.src = want; this.v.src = want; }
      try { this.v.currentTime = 0; } catch (e) { /* metadata not loaded yet: it starts at 0 anyway */ }
      this.play();
    }
    if (fromButton) this.modeBtn.focus({ preventScroll: true });
  },
  // The studio's own work plays whole from our own files, with our own controls. A piece with a
  // longer cut (`fullId`) offers it on the mode button, in the same player.
  setOwnMode(f, full, fromButton) {
    this.removeEmbed();
    this.dlg.classList.remove('is-full');
    this.credit.textContent = ` · ${f.kind} · Jinnx Animations${full ? ' · full film' : ''}`;
    this.modeBtn.hidden = !f.fullId;
    if (f.fullId) this.modeBtn.textContent = full ? `Back to the ${f.clipLabel || 'short cut'}` : `Watch the full film · ${f.fullRuntime}`;
    // whole films are H.264 only (see render/own/build_own.sh); only the card loops have AV1 copies
    const want = `${CONFIG.media}work/${full ? f.fullId : f.id}-film.mp4`;
    this.v.poster = full ? `${CONFIG.media}work/${f.fullId}-still.jpg` : filmImage(f.id, 'still');
    if (this.v.dataset.src !== want) { this.v.dataset.src = want; this.v.src = want; }
    try { this.v.currentTime = 0; } catch (e) { /* metadata not loaded yet: it starts at 0 anyway */ }
    this.play();
    if (fromButton) this.modeBtn.focus({ preventScroll: true });
  },
  removeEmbed() {
    // removing the frame is what stops the full film
    if (this.iframe) { this.iframe.remove(); this.iframe = null; }
  },
  close() {
    if (!this.isOpen) return;
    const finish = () => {
      this.pause();
      this.removeEmbed();
      this.dlg.close();
      this.dlg.classList.remove('is-full');
      this.isOpen = false;
      root.style.overflow = '';
      resumeBackground();
      if (this.opener) this.opener.focus({ preventScroll: true });
    };
    if (reduced) { finish(); return; }
    gsap.to(this.barsEls, { scaleY: 1, duration: 0.45, ease: 'expo.in', onComplete: finish });
  },
  play() {
    this.v.muted = this.muted;
    const p = this.v.play();
    if (p && p.catch) {
      p.catch(() => {
        // the browser would not start with sound: play silently and show the sound control as off
        this.muted = true;
        this.v.muted = true;
        this.syncSound();
        const q = this.v.play();
        if (q && q.catch) q.catch(() => this.setPaused(true));
      });
    }
    this.setPaused(false);
    this.syncSound();
  },
  pause() { if (this.v) this.v.pause(); this.setPaused(true); },
  setPaused(paused) {
    this.toggle.dataset.paused = String(paused);
    const noun = FILM[this.id] && FILM[this.id].own ? 'film' : 'excerpt';
    this.toggle.setAttribute('aria-label', paused ? `Play the ${noun}` : `Pause the ${noun}`);
  },
  syncSound() {
    this.sound.setAttribute('aria-pressed', String(this.muted));
    this.sound.setAttribute('aria-label', this.muted ? 'Turn sound on' : 'Mute');
  },
  sync() {
    const d = this.v.duration || 0;
    if (d) this.scrub.value = String(Math.round((this.v.currentTime / d) * 1000));
    this.tc.textContent = timecode(this.v.currentTime || 0);
  },
};

/* ------------------------------------------------------------------ logo animation tile: a live sting */
// Amber wipes across, the wordmark rises letter by letter, holds, hard-cuts to black and leaves.
// Only tweens (no class callbacks), so pausing at any time lands on a consistent frame.
function initLogoSting() {
  const el = $('[data-logo-sting]');
  if (!el) return;
  const letters = $$('.ls-word span', el);
  const sub = $('.ls-sub', el);
  const bar = $('.ls-bar', el);
  const HOLD = 2.0; // the frame shown when motion is paused or reduced
  const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.5, paused: true });
  // ground and type colours always change together, in one set, so they can never disagree
  const BLACK = { '--ls-bg': 'var(--void)', '--ls-fg': 'var(--on-dark)' };
  const AMBER = { '--ls-bg': 'var(--amber)', '--ls-fg': 'var(--amber-ink)' };
  tl.set(el, BLACK, 0)
    .set(bar, { scaleX: 0 }, 0)
    .set(letters, { yPercent: 110 }, 0)
    .set(sub, { opacity: 0, letterSpacing: '1.1em' }, 0)
    .to(bar, { scaleX: 1, duration: 0.45, ease: 'expo.inOut' }, 0.15)
    .set(el, AMBER, 0.6)
    .set(bar, { scaleX: 0 }, 0.6)
    .to(letters, { yPercent: 0, duration: 0.75, ease: 'expo.out', stagger: 0.05 }, 0.6)
    .to(sub, { opacity: 1, letterSpacing: '0.42em', duration: 0.9, ease: 'expo.out' }, 0.9)
    .set(el, BLACK, 2.7)
    .to(letters, { yPercent: -110, duration: 0.45, ease: 'expo.in', stagger: 0.04 }, 3.7)
    .to(sub, { opacity: 0, duration: 0.3 }, 3.75);
  let inView = false;
  const sync = () => {
    if (reduced || !motion.on) { tl.pause(HOLD); return; }
    if (inView && !playerOpen()) tl.play(); else tl.pause();
  };
  new IntersectionObserver((entries) => entries.forEach((e) => { inView = e.isIntersecting; sync(); }), { threshold: 0.2 }).observe(el);
  motion.onChange(sync);
  sync();
}

/* ------------------------------------------------------------------ scene selection menu */
function initMenu() {
  const btn = $('.menu-btn');
  const menu = $('#menu');
  if (!btn || !menu) return;
  const links = $$('a', menu);
  const label = $('span', btn);
  const setOpen = (open) => {
    btn.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Close' : 'Menu';
    root.style.overflow = open ? 'hidden' : '';
    if (open) {
      menu.hidden = false;
      if (!reduced) gsap.fromTo(links, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6, ease: 'expo.out', stagger: 0.05 });
      links[0] && links[0].focus({ preventScroll: true });
    } else {
      menu.hidden = true;
    }
  };
  btn.addEventListener('click', () => setOpen(btn.getAttribute('aria-expanded') !== 'true'));
  links.forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') { setOpen(false); btn.focus(); }
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 960 && !menu.hidden) setOpen(false); });
}

/* ------------------------------------------------------------------ play cue that follows the pointer over playable media */
function initCue() {
  const cue = $('.cue');
  if (!cue || !mqFine.matches) return;
  const xTo = gsap.quickTo(cue, 'x', { duration: 0.35, ease: 'power3.out' });
  const yTo = gsap.quickTo(cue, 'y', { duration: 0.35, ease: 'power3.out' });
  const show = (label) => { cue.textContent = label; gsap.to(cue, { opacity: 1, scale: 1, duration: 0.3, ease: 'expo.out' }); };
  const hide = () => gsap.to(cue, { opacity: 0, scale: 0.6, duration: 0.2, ease: 'power2.in' });
  // the cue follows what is actually under the pointer on every move, so it can never stay lit over
  // something else (after the reel closes, or when the page scrolls under a still pointer)
  let active = null;
  const targetOf = (el) => (el && el.closest ? el.closest('.frame-btn, .hero-media, .screen-stage') : null);
  const update = (t) => {
    if (t === active) return;
    active = t;
    if (!t) { hide(); return; }
    show(t.classList.contains('hero-media') ? 'Play reel' : t.classList.contains('screen-stage') ? 'Play excerpt' : 'Play');
  };
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); update(targetOf(e.target)); }, { passive: true });
  window.addEventListener('scroll', () => update(null), { passive: true });
  document.documentElement.addEventListener('pointerleave', () => update(null));
  const heroMedia = $('.hero-media');
  if (heroMedia) {
    heroMedia.style.cursor = 'pointer';
    heroMedia.addEventListener('click', () => reelPlayer.open(0, $('[data-open-reel]')));
  }
}

/* ------------------------------------------------------------------ credits: the wordmark rolls up */
function initCredits() {
  const mark = $('.wordmark span:first-child');
  if (!mark || reduced) return;
  fontsReady().then(() => {
    SplitText.create(mark, {
      type: 'chars', mask: 'chars', autoSplit: true,
      onSplit: (self) => gsap.from(self.chars, {
        yPercent: 100, duration: 1, ease: 'expo.out', stagger: 0.045,
        scrollTrigger: { trigger: mark, start: 'top 88%', once: true },
      }),
    });
  });
}

/* ------------------------------------------------------------------ boot */
async function boot() {
  await probeCodec();
  initMotionToggle();
  initLazyVideos();
  // the letterbox pin wraps the hero in a spacer; start the reel after that move so playback is not interrupted
  initLetterbox();
  heroReel.init();
  initActOne();
  initMarquee();
  initStrip();
  hud.init();
  initSlate();
  initBrief();
  reelPlayer.init();
  screeningRoom.init();
  screeningPlayer.init();
  initLogoSting();
  initMenu();
  initCue();
  initCredits();
  const fromLeader = await runLeader();
  openingTitles(fromLeader);
  ScrollTrigger.sort();
  ScrollTrigger.addEventListener('refresh', resumeVisibleVideos);
  fontsReady().then(() => ScrollTrigger.refresh());
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
