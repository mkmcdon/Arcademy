/* =====================================================================
   Mathstorm: the stage.
   Everything you see while playing: the town scene, the townspeople, the
   launcher, the falling rocks and their labels, interceptors, explosions,
   Commander Rivera on the radio, and the control deck at the bottom.
   The stage is a fixed 1280 x 800 picture scaled to fit the window.

   The rules of the game live in sky-shield.js. It tells the stage what to
   show (addRock, shoot, explode, radio...) and the stage calls back when a
   rock reaches the shield (hooks.impact) or an interceptor arrives
   (hooks.hit).
   ===================================================================== */
(function(){
'use strict';
const { BGA, BGD, PSPR, LAUNCHER } = window.SkyShieldAssets;
const { sceneFor, skyGrad, SCENE_CSS } = window.SkyShieldScenes;
const W = 1280, H = 800, NS = 'http://www.w3.org/2000/svg';
const DOME = { cx: 640, cy: 660, rx: 680, ry: 248 };
const domeY = x => { const t = (x - DOME.cx) / DOME.rx; return DOME.cy - DOME.ry * Math.sqrt(Math.max(0, 1 - t * t)); };
const rnd = (a, b) => a + Math.random() * (b - a);
const OL = '#14112B';

function Stage(root, hooks){
root.innerHTML = `<div class="ss"><div id="wrap"> <div id="world">
  <svg id="bg" viewBox="0 0 1280 800" width="1280" height="800"></svg>
  <canvas id="fx" width="1280" height="800"></canvas>
  <svg id="fg" viewBox="0 0 1280 800" width="1280" height="800"></svg>
 </div>
 <div class="vig"></div>
 <div class="panel comm out quiet" id="comm"><div class="face" id="face"></div><div><div class="who">CMDR. RIVERA · RADIO <span class="wave"><b></b><b></b><b></b></span></div><div class="say" id="say"></div></div></div>
 <div class="fact panel" id="fact"></div>
 <div class="flash" id="flash"></div>
  <div class="console">
  <div class="strip">
   <div class="sl">
    <div class="cbtn" id="pauseBtn" title="Pause (Esc)"><svg width="14" height="16" style="position:static"><rect x="1" y="1" width="4" height="14" fill="currentColor"/><rect x="9" y="1" width="4" height="14" fill="currentColor"/></svg></div>
    <div class="cbtn mute" id="mute" title="Sound on/off"></div>
    <div class="town"><span class="s"></span><span class="n"></span></div>
   </div>
   <div class="sr">
    <div class="stat"><span class="s">INBOUND</span><span class="v" id="left">12</span></div>
    <div class="stat"><span class="s">SPEED</span><span class="v" id="spd">1.0×</span></div>
    <div class="stat" id="shieldPanel"><span class="s" id="shieldLbl">SHIELD 100%</span><span class="seg" id="seg"></span></div>
   </div>
  </div>
  <div class="row">
   <div class="ans" id="ans"><div class="l" id="ansL">TARGET<br>CODE</div><div class="v" id="val"><i></i></div></div>
   <div class="keys" id="keys"></div>
   <div class="fire" id="fireBtn">FIRE</div>
  </div>
 </div>
 
 <div class="count" id="count"></div>
 <div class="ssOver"><div class="ssCard"></div></div>
</div></div>`;
const $ = id => root.querySelector('#' + id);
const wrap = $('wrap'), world = $('world'), bg = $('bg'), fg = $('fg'), cv = $('fx'), cx = cv.getContext('2d');
const document = root.ownerDocument;

const SUITS = ['#FF5A7A', '#47E6FF', '#FFB547', '#7BE08F', '#B794FF'];
function fit(){
  const box = root.querySelector('.ss'), s = Math.min(box.clientWidth / W, box.clientHeight / H) || 1;
  wrap.style.transform = `scale(${s}) translate(-50%,-50%)`;
  const dpr = Math.min(2, (window.devicePixelRatio || 1) * s);
  cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

/* ---------- sound: goes through the platform so the grown-ups' sound switch is respected ---------- */
const tone = (f, d = .12, type = 'sine', v = .08, to, delay = 0) => { if(delay) setTimeout(() => MG.sound.tone(f, d, type, v, to), delay * 1000); else MG.sound.tone(f, d, type, v, to); };
const noise = (d = .4, v = .2, lp = 1200) => MG.sound.noise(d, v, lp);
const SFX = {
  key: k => tone(560 + k * 28, .05, 'square', .025),
  lock: () => { tone(880, .07, 'sine', .05); tone(1320, .09, 'sine', .04, null, .06); },
  fire: () => { noise(.35, .12, 2400); tone(300, .25, 'sawtooth', .04, 900); },
  boom: big => { noise(big ? .9 : .6, .2, 900); tone(120, .4, 'sine', .1, 40); },
  fast: () => [784, 988, 1319].forEach((f, i) => tone(f, .14, 'triangle', .05, null, .08 + i * .07)),
  wrong: () => { tone(200, .12, 'square', .05, 150); tone(160, .16, 'square', .05, 120, .1); },
  shield: () => { noise(.7, .22, 600); tone(90, .6, 'sawtooth', .06, 45); },
  radio: () => noise(.12, .04, 4000),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .3, 'triangle', .07, null, i * .12)),
  star: i => tone(880 + i * 220, .2, 'triangle', .07)
};
function drawMute(){ const on = hooks.soundOn(); $('mute').innerHTML = `<svg width="22" height="20" viewBox="0 0 22 20" style="position:static"><path d="M2 7 L7 7 L13 2 L13 18 L7 13 L2 13Z" fill="currentColor"/>${on ? '<path d="M16 6 Q19 10 16 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' : '<path d="M16 7 L21 13 M21 7 L16 13" stroke="#E8463A" stroke-width="2.2" stroke-linecap="round"/>'}</svg>`; }
$('mute').onclick = () => { hooks.toggleSound(); drawMute(); }; drawMute();
$('pauseBtn').onclick = () => hooks.pause();

/* ---------- the scene ---------- */
let T = { sky: ['#3FA9EE', '#8FD3FA', '#E6F6FF'], art: () => '', life: {}, hex: '#FFFFFF', hexOp: .4, seed: 1 };
let playing = false, time = 0, shake = 0, aim = 0, aimTarget = 0, recoil = 0;
let rocks = [], shots = [], parts = [], rings = [], calls = [];
function setTown(level, label){
  parts = []; T = sceneFor(level); T.seed = (level.name || '').length + (level.fall | 0);
  const hexC = T.hex, hexOp = T.hexOp;
  bg.innerHTML = `<defs>${skyGrad(T.sky)}
   <pattern id="hex" width="28" height="48.5" patternUnits="userSpaceOnUse"><path d="M14 0 L28 8 L28 24 L14 32 L0 24 L0 8Z M14 32 L14 48.5" fill="none" stroke="${hexC}" stroke-width="1.2"/></pattern>
   <clipPath id="domeC"><path d="M-40 660 A680 248 0 0 1 1320 660Z"/></clipPath>
   <linearGradient id="hexFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${hexOp}"/><stop offset="1" stop-color="#fff" stop-opacity="${hexOp * .2}"/></linearGradient>
   <mask id="hexMask"><rect width="1280" height="800" fill="url(#hexFade)"/></mask>
   <filter id="glow"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
   <style>${SCENE_CSS}</style></defs>
  <rect width="1280" height="800" fill="url(#sky)"/>
  <g id="cloudsFar"></g>
  ${T.art()}
  <g clip-path="url(#domeC)"><rect class="hexA" x="0" y="380" width="1280" height="222" fill="url(#hex)" mask="url(#hexMask)"/><rect x="0" y="380" width="1280" height="222" fill="${T.dusk ? '#47E6FF' : '#FFFFFF'}" opacity="${T.dusk ? .06 : .1}"/></g>
  <path d="M-40 660 A680 248 0 0 1 1320 660" fill="none" stroke="${OL}" stroke-width="7" opacity="${T.dusk ? 0 : .5}"/>
  <path id="domeLine" d="M-40 660 A680 248 0 0 1 1320 660" fill="none" stroke="${T.dusk ? '#47E6FF' : '#FFFFFF'}" stroke-width="3" filter="url(#glow)"/>
  <rect x="0" y="600" width="1280" height="0"/>`;
  // soft, outline-free scenery to match the townspeople art
  bg.querySelectorAll('[stroke]').forEach(el => { const st = (el.getAttribute('stroke') || '').toUpperCase(); if(st !== '#14112B' && st !== '#1B1535') return; if(el.id === 'domeLine' || el.closest('defs')) return;
    const f = el.getAttribute('fill'); if(f && f !== 'none') el.setAttribute('stroke', 'none'); else { el.setAttribute('stroke-opacity', '.28'); } });
  wrap.querySelector('.town .s').textContent = label;
  wrap.querySelector('.town .n').textContent = level.name;
  buildPeople(); buildLife();
}
/* ---------- foreground: people, launcher, rocks ---------- */
fg.innerHTML = `
<defs>
 <radialGradient id="rockG" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#A3978E"/><stop offset=".55" stop-color="#5E5450"/><stop offset="1" stop-color="#2A2428"/></radialGradient>
 <g id="rk"><path d="M-36 -4 C-38 -24 -20 -36 0 -36 C18 -38 36 -24 36 -4 C38 16 22 34 2 34 C-18 36 -36 20 -36 -4Z" fill="url(#rockG)" stroke="#14112B" stroke-width="3.5"/>
  <circle cx="-10" cy="6" r="7" fill="#2E272A" opacity=".7"/><circle cx="14" cy="-8" r="5" fill="#2E272A" opacity=".6"/><circle cx="10" cy="18" r="3.5" fill="#2E272A" opacity=".6"/>
  <path d="M-28 -12 C-24 -26 -10 -31 4 -31" stroke="#D4C8BE" stroke-width="3" fill="none" opacity=".55" stroke-linecap="round"/></g>
 <filter id="glow2"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
</defs>
<g id="people"></g>
<g id="launcher" transform="translate(640 624) scale(.82)">${LAUNCHER}</g>
<g id="rocks"></g>
<g id="shots"></g>`;

let people = [];
function buildPeople(){
  $('people').innerHTML = ''; people = [];
  const xs = [96, 214, 318, 452, 812, 930, 1040, 1150, 1232], keys = Object.keys(PSPR);
  xs.forEach((x, i) => {
    const key = keys[(i * 3 + T.seed) % keys.length], set = PSPR[key], g = document.createElementNS(NS, 'g'), imgs = {};
    const h = 74, w = h * .75;
    for(const pose in set){ const im = document.createElementNS(NS, 'image'); im.setAttribute('href', set[pose]); im.setAttribute('x', -w / 2); im.setAttribute('y', -h + 2); im.setAttribute('width', w); im.setAttribute('height', h); im.style.display = 'none'; g.appendChild(im); imgs[pose] = im; }
    if(T.people === 'astro') g.insertAdjacentHTML('beforeend', `<g class="helm"><circle cx="0" cy="-45" r="25" fill="rgba(190,235,255,.16)" stroke="rgba(255,255,255,.75)" stroke-width="2"/><path d="M-17 -56 A21 21 0 0 1 -4 -65" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="3" stroke-linecap="round"/><rect x="-12" y="-23" width="24" height="5" rx="2.5" fill="${SUITS[i % SUITS.length]}"/></g>`);
    $('people').appendChild(g);
    people.push({ g, imgs, cur: null, x, y: 634 + (i % 3) * 5, base: x, dir: Math.random() < .5 ? -1 : 1, speed: rnd(11, 22), phase: Math.random() * 8, mode: 'walk', modeT: 0, jumpT: 0 });
  });
}
$('face').innerHTML = `<svg viewBox="-40 -58 80 80" width="76" height="76"><defs><linearGradient id="rvBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6FD3F0"/><stop offset="1" stop-color="#3C8FD6"/></linearGradient></defs><rect x="-40" y="-58" width="80" height="80" fill="url(#rvBg)"/><circle cx="0" cy="-18" r="34" fill="#FFFFFF" opacity=".22"/><g id="rvBody"><path d="M-36 24 Q-36 8 -15 6 L15 6 Q36 8 36 24Z" fill="#2B3A8C"/><path d="M-36 24 Q-36 8 -15 6 L-9 6 L-13 24Z" fill="#22307A"/><rect x="-6" y="0" width="12" height="10" fill="#E7B687"/><path d="M-13 6 L-6 4 L0 13 L6 4 L13 6 L5 22 L-5 22Z" fill="#47E6FF"/><path d="M-6 4 L0 13 L6 4 L3 3 L0 8 L-3 3Z" fill="#E9FBFF"/><path d="M22 12 l1.5 3.2 3.5 .4 -2.6 2.4 .7 3.4 -3.1 -1.7 -3.1 1.7 .7 -3.4 -2.6 -2.4 3.5 -.4Z" fill="#FFD23F"/></g><g id="rvHead"><path d="M-24 -8 C-26 -44 26 -44 24 -8" fill="none" stroke="#FFB547" stroke-width="4.5" stroke-linecap="round"/><path fill="#FFD7B1" d="M -24.15 -11.25 Q -26.5 -8.9 -26.5 -5.55 -26.5 -2.2 -24.15 0.15 -21.75 2.55 -18.5 2.55 -15.2 2.55 -12.8 0.15 -10.5 -2.2 -10.5 -5.55 -10.5 -8.9 -12.8 -11.25 -15.2 -13.7 -18.5 -13.7 -21.75 -13.7 -24.15 -11.25 M -21.85 -2.1 Q -23.25 -3.5 -23.25 -5.55 -23.25 -7.5 -21.85 -9 -20.5 -10.4 -18.5 -10.4 -16.45 -10.4 -15.05 -9 -13.65 -7.5 -13.65 -5.55 -13.65 -3.5 -15.05 -2.1 -16.45 -0.65 -18.5 -0.65 -20.5 -0.65 -21.85 -2.1 M 18.55 -13.7 Q 15.3 -13.7 12.9 -11.25 10.55 -8.9 10.55 -5.55 10.55 -2.2 12.9 0.15 15.3 2.55 18.55 2.55 21.85 2.55 24.25 0.15 26.55 -2.2 26.55 -5.55 26.55 -8.9 24.25 -11.25 21.85 -13.7 18.55 -13.7 M 18.55 -0.65 Q 16.55 -0.65 15.2 -2.1 13.75 -3.5 13.75 -5.55 13.75 -7.5 15.2 -9 16.55 -10.4 18.55 -10.4 20.55 -10.4 22 -9 23.4 -7.5 23.4 -5.55 23.4 -3.5 22 -2.1 20.55 -0.65 18.55 -0.65 Z"/> <path fill="#E7B687" d="M -23.25 -5.55 Q -23.25 -3.5 -21.85 -2.1 -20.5 -0.65 -18.5 -0.65 -16.45 -0.65 -15.05 -2.1 -13.65 -3.5 -13.65 -5.55 -13.65 -7.5 -15.05 -9 -16.45 -10.4 -18.5 -10.4 -20.5 -10.4 -21.85 -9 -23.25 -7.5 -23.25 -5.55 M 15.2 -2.1 Q 16.55 -0.65 18.55 -0.65 20.55 -0.65 22 -2.1 23.4 -3.5 23.4 -5.55 23.4 -7.5 22 -9 20.55 -10.4 18.55 -10.4 16.55 -10.4 15.2 -9 13.75 -7.5 13.75 -5.55 13.75 -3.5 15.2 -2.1 Z"/><path fill="#FFD7B1" d="M 12.25 8.05 Q 17.65 7.3 18.4 2.2 L 21.05 -24 -21 -24 -17.75 8.05 12.25 8.05 Z"/><path fill="#BF7958" d="M 20.4 -44.4 L 7.85 -32.25 Q -9.25 -38.65 -26.55 -27.15 L -18.6 -15.6 -18.6 -20.75 Q -17.8 -20.9 -17 -21.1 -16.85 -21.05 -16.7 -21 -11.45 -18.65 -3.95 -18.65 3.5 -18.65 8.75 -21 10.2 -21.65 11.25 -22.3 15.9 -21.8 20.55 -20.75 L 20.55 -15 25.5 -24.6 Q 27.45 -29.1 27.9 -33.25 27 -39.4 20.4 -44.4 Z"/> <path fill="#DB855C" d="M 7.85 -32.25 L 20.4 -44.4 Q 27 -39.4 27.9 -33.25 29.05 -43.8 20.4 -52 L 7.85 -36.75 Q -9.95 -45.05 -28 -29.15 L -26.55 -27.15 Q -9.25 -38.65 7.85 -32.25 Z"/><g id="rvEyes"><path fill="#FFFFFF" d=" M -12.45 -7.15 Q -12.45 -5.4 -11.35 -4.1 -10.15 -2.8 -8.35 -2.8 -6.65 -2.8 -5.5 -4.1 -4.3 -5.4 -4.3 -7.15 -4.3 -8.9 -5.5 -10.15 -6.65 -11.4 -8.35 -11.4 -10.15 -11.4 -11.35 -10.15 -12.45 -8.9 -12.45 -7.15 M -5.8 -9.65 Q -5.1 -8.6 -5.1 -7.15 -5.1 -5.65 -5.8 -4.65 -6.5 -3.55 -7.55 -3.55 -8.55 -3.55 -9.25 -4.65 -9.95 -5.65 -9.95 -7.15 -9.95 -8.6 -9.25 -9.65 -8.55 -10.7 -7.55 -10.7 -6.5 -10.7 -5.8 -9.65 M 8.6 -11.4 Q 6.9 -11.4 5.65 -10.15 4.55 -8.9 4.55 -7.15 4.55 -5.4 5.65 -4.1 6.9 -2.8 8.6 -2.8 10.35 -2.8 11.45 -4.1 12.7 -5.4 12.7 -7.15 12.7 -8.9 11.45 -10.15 10.35 -11.4 8.6 -11.4 M 5.1 -7.15 Q 5.1 -8.6 5.75 -9.65 6.55 -10.7 7.5 -10.7 8.5 -10.7 9.15 -9.65 9.9 -8.6 9.9 -7.15 9.9 -5.65 9.15 -4.65 8.5 -3.55 7.5 -3.55 6.55 -3.55 5.75 -4.65 5.1 -5.65 5.1 -7.15 Z"/> <path fill="#BF7958" d="M -5.1 -7.15 Q -5.1 -8.6 -5.8 -9.65 -6.5 -10.7 -7.55 -10.7 -8.55 -10.7 -9.25 -9.65 -9.95 -8.6 -9.95 -7.15 -9.95 -5.65 -9.25 -4.65 -8.55 -3.55 -7.55 -3.55 -6.5 -3.55 -5.8 -4.65 -5.1 -5.65 -5.1 -7.15 M 5.75 -9.65 Q 5.1 -8.6 5.1 -7.15 5.1 -5.65 5.75 -4.65 6.55 -3.55 7.5 -3.55 8.5 -3.55 9.15 -4.65 9.9 -5.65 9.9 -7.15 9.9 -8.6 9.15 -9.65 8.5 -10.7 7.5 -10.7 6.55 -10.7 5.75 -9.65 Z"/></g><path fill="#E7B687" d="M 2.6 -2.4 Q 3.65 -3.1 3.65 -4 3.65 -4.95 2.6 -5.7 1.6 -6.35 0.15 -6.35 -1.25 -6.35 -2.25 -5.7 -3.2 -4.95 -3.2 -4 -3.2 -3.1 -2.25 -2.4 -1.25 -1.65 0.15 -1.65 1.6 -1.65 2.6 -2.4 Z"/><path fill="#BF7958" d="M -22.3 -20.5 L -20.45 -4.6 Q -20.35 -3.6 -19.5 -2.9 -18.7 -2.3 -17.7 -2.45 L -17.65 -2.45 Q -16.65 -2.55 -16.05 -3.35 -15.45 -4.2 -15.55 -5.2 L -17.45 -21.1 Q -17.6 -22.15 -18.4 -22.75 -19.15 -23.35 -20.15 -23.3 L -20.2 -23.3 Q -21.15 -23.15 -21.8 -22.3 -22.45 -21.55 -22.3 -20.5 M 18.45 -22.75 Q 17.65 -22.15 17.5 -21.1 L 15.65 -5.2 Q 15.55 -4.2 16.15 -3.35 16.7 -2.55 17.7 -2.45 L 17.75 -2.45 Q 18.75 -2.3 19.55 -2.9 20.4 -3.6 20.5 -4.6 L 22.4 -20.5 Q 22.55 -21.55 21.9 -22.3 21.25 -23.15 20.25 -23.3 L 20.2 -23.3 Q 19.2 -23.35 18.45 -22.75 Z"/><g id="rvSmile"><path fill="#FFFFFF" d=" M 2.75 3.2 L 2.75 0 -4.9 0 Q -5.25 0 -5.55 0.25 -5.9 0.4 -5.95 0.75 -6.05 1 -5.95 1.4 -5.9 1.9 -5.6 2.45 -5.35 2.8 -5.05 3.2 L 2.75 3.2 Z"/> <path fill="#BF7958" d="M 6.55 0.25 Q 6.25 0 5.9 0 L 2.75 0 2.75 3.2 -5.05 3.2 Q -4.75 3.75 -4.25 4.1 -2.3 6 0.5 6 3.2 6 5.2 4.15 L 5.3 4.1 Q 6.05 3.4 6.55 2.45 6.85 1.9 7 1.4 7.05 1 6.95 0.75 6.85 0.4 6.55 0.25 Z"/></g><g id="rvO" style="display:none"><path fill="#BF7958" d=" M 1.25 4.25 Q 2 3.5 2 2.5 2 1.45 1.25 0.75 0.6 0 -0.5 0 -1.55 0 -2.3 0.75 -3 1.45 -3 2.5 -3 3.5 -2.3 4.25 -1.55 5 -0.5 5 0.6 5 1.25 4.25 Z"/></g><g id="rvClosed" style="display:none"><path transform="translate(.5 2.6)" fill="#BF7958" d="M-5 -0.6 Q-0.5 2.6 4 -0.6 Q4.6 0 4 .7 Q-0.5 4.4 -5 .7 Q-5.6 0 -5 -0.6Z"/></g><g id="rvBrows"><path fill="#BF7958" d="M -13.45 -15.72 Q -8.42 -19.02 -3.40 -17.32 L -3.40 -14.62 Q -8.42 -16.32 -13.45 -13.02 Z"/><path fill="#BF7958" d="M 4.45 -15.00 Q 9.38 -16.70 14.30 -13.40 L 14.30 -10.70 Q 9.38 -14.00 4.45 -12.30 Z"/></g><g id="rvBrowsS" style="display:none"><path fill="#BF7958" d=" M -3.4 -14 L -4.35 -17.45 -13.45 -15.05 -12.45 -11.6 -3.4 -14 Z"/><path fill="#BF7958" d=" M 4.95 -19.4 L 4.45 -15.85 13.7 -14.5 14.3 -18.05 4.95 -19.4 Z"/></g><rect x="19.5" y="-14" width="9" height="15" rx="3.8" fill="#FFB547"/><rect x="-28.5" y="-14" width="9" height="15" rx="3.8" fill="#FFB547"/><rect x="22.3" y="-11" width="3.5" height="9" rx="1.7" fill="#D98A1F"/><path d="M24 0 Q24 9 11 7.5" fill="none" stroke="#FFB547" stroke-width="1.9" stroke-linecap="round"/><ellipse cx="10" cy="7.3" rx="2.7" ry="2.1" fill="#3C3E41"/></g></svg>`;
const keysEl = $('keys');
[1,2,3,4,5,6,7,8,9,0].forEach(n => { const b = document.createElement('div'); b.className = 'k'; b.textContent = n; b.dataset.k = n; keysEl.appendChild(b); });
const bk = document.createElement('div'); bk.className = 'k'; bk.dataset.k = 'Backspace'; bk.style.width = '60px'; bk.innerHTML = '<svg width="24" height="18" viewBox="0 0 24 18" style="position:static"><path d="M7 1 L23 1 L23 17 L7 17 L1 9Z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M11 5 L18 13 M18 5 L11 13" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'; keysEl.appendChild(bk);

const RV = { mood: 'happy', moodT: 9, talk: false, blink: 2, blinkT: 0, glance: 0, glanceT: 3, mouth: '' };
function riveraTick(dt){
  if(!$('rvHead')) return; const now = performance.now() / 1000;
  RV.moodT += dt; RV.blink -= dt; if(RV.blink <= 0){ RV.blinkT = .13; RV.blink = rnd(2.2, 4.8); if(Math.random() < .25) RV.blink = .3; }
  RV.blinkT = Math.max(0, RV.blinkT - dt);
  RV.glanceT -= dt; if(RV.glanceT <= 0){ RV.glance = RV.glance ? 0 : rnd(-1.4, 1.4); RV.glanceT = RV.glance ? rnd(.6, 1.2) : rnd(2, 5); }
  const worried = RV.mood === 'worried', shock = worried && RV.moodT < .9;
  let mouth = worried ? 'rvClosed' : 'rvSmile';
  if(shock) mouth = 'rvO'; else if(RV.talk) mouth = ['rvClosed', 'rvO', 'rvSmile', 'rvO'][Math.floor(now * 11) % 4];
  if(mouth !== RV.mouth){ ['rvSmile', 'rvO', 'rvClosed'].forEach(id => $(id).style.display = id === mouth ? '' : 'none'); RV.mouth = mouth; }
  $('rvBrows').style.display = worried ? 'none' : ''; $('rvBrowsS').style.display = worried ? '' : 'none';
  const k = RV.blinkT > 0 ? .12 : shock ? 1.15 : 1;
  $('rvEyes').setAttribute('transform', `translate(${RV.glance.toFixed(2)} -7) scale(1 ${k}) translate(0 7)`);
  const hop = !worried && RV.moodT < .5 ? -Math.sin(RV.moodT / .5 * Math.PI) * 3 : 0, shakeX = shock ? Math.sin(now * 38) * 1.6 * (1 - RV.moodT / .9) : 0;
  const bob = RV.talk ? Math.sin(now * 13) * .55 : 0, tilt = Math.sin(now * 1.7) * 1.6 + (RV.talk ? Math.sin(now * 6.5) * 1.8 : 0);
  $('rvHead').setAttribute('transform', `translate(${shakeX.toFixed(2)} ${(hop + bob).toFixed(2)}) rotate(${tilt.toFixed(2)} 0 6)`);
  $('rvBody').setAttribute('transform', `translate(0 ${(Math.sin(now * 2.2) * .5 + hop * .4).toFixed(2)})`);
}
let sayTimer = null, sayHide = null;
function radio(text, mood = 'happy'){
  const comm = $('comm'), say = $('say');
  clearInterval(sayTimer); clearTimeout(sayHide);
  comm.classList.remove('out', 'quiet'); SFX.radio();
  RV.mood = mood; RV.moodT = 0; RV.talk = true;
  let i = 0; say.textContent = '';
  sayTimer = setInterval(() => { say.textContent = text.slice(0, ++i); if(i >= text.length){ clearInterval(sayTimer); comm.classList.add('quiet'); RV.talk = false; } }, 22);
  sayHide = setTimeout(() => comm.classList.add('out'), 2600 + text.length * 22);
}

const FIRE = ['255,246,216', '255,211,107', '255,138,61', '226,69,46'].map(c => { const e = document.createElement('canvas'); e.width = e.height = 64; const g = e.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, `rgba(${c},1)`); gr.addColorStop(.45, `rgba(${c},.75)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return e; });
let amb = [], farClouds = [], lifeT = {};
function buildLife(){
  amb = []; lifeT = {}; const L = T.life || {};
  const g = $('cloudsFar'); g.innerHTML = ''; farClouds = [];
  if(L.clouds){
    for(let i = 0; i < 7; i++){
      const depth = i < 4 ? .45 + Math.random() * .2 : .75 + Math.random() * .2, el = document.createElementNS(NS, 'g');
      const w = 120 + Math.random() * 140;
      const ck = 'cloud' + (1 + i % 4); el.innerHTML = `<image href="${BGA[ck]}" width="${w.toFixed(0)}" height="${(w * BGD[ck][1] / BGD[ck][0]).toFixed(0)}" opacity="${((L.cloudOp || .85) * (depth < .7 ? .6 : 1)).toFixed(2)}"/>`;
      g.appendChild(el);
      farClouds.push({ el, x: Math.random() * 1500 - 200, y: 60 + Math.random() * 300 * (depth < .7 ? .8 : 1), v: (6 + depth * 14) * (Math.random() < .5 ? 1 : 1), s: depth });
    }
  }
  if(L.fireflies) for(let i = 0; i < 26; i++) amb.push({ k: 'fly', x: rnd(0, 1280), y: rnd(470, 620), ph: rnd(0, 6), sp: rnd(.5, 1.4) });
  if(L.pollen) for(let i = 0; i < 30; i++) amb.push({ k: 'mote', x: rnd(0, 1280), y: rnd(360, 620), ph: rnd(0, 6) });
  if(L.butterflies) for(let i = 0; i < 4; i++) amb.push({ k: 'bfly', x: rnd(0, 1280), y: rnd(520, 600), ph: rnd(0, 6), c: ['#FFD23F', '#FF8FB8', '#47E6FF', '#FFFFFF'][i] });
  if(L.sparkle) for(let i = 0; i < 26; i++) amb.push({ k: 'glint', x: rnd(0, 1280), y: rnd(L.sparkle[0], L.sparkle[1]), ph: rnd(0, 6), sp: rnd(1.5, 3.5) });
  if(L.dust) for(let i = 0; i < 40; i++) amb.push({ k: 'dust', x: rnd(0, 1280), y: rnd(0, 560), z: rnd(.3, 1) });
  if(L.cars) for(let i = 0; i < 5; i++) amb.push({ k: 'car', x: rnd(-200, 1400), lane: i % 2, v: (i % 2 ? -1 : 1) * rnd(70, 130), c: ['#FF5A7A', '#47E6FF', '#FFD23F', '#7BE08F', '#B794FF'][i] });
}
function updateLife(dt){
  const L = T.life || {};
  farClouds.forEach(c => { c.x += c.v * dt; if(c.x > 1350) c.x = -320; c.el.setAttribute('transform', `translate(${c.x.toFixed(1)} ${c.y.toFixed(1)}) scale(${c.s.toFixed(2)})`); });
  const every = (key, a, b, f) => { lifeT[key] = (lifeT[key] ?? rnd(0, b)) - dt; if(lifeT[key] <= 0){ lifeT[key] = rnd(a, b); f(); } };
  if(L.birds) every('birds', 6, 12, () => { const dir = Math.random() < .5 ? 1 : -1, y = rnd(120, 330), n = 3 + Math.floor(Math.random() * 4), sc = L.vultures ? 1.4 : rnd(.8, 1.1);
    for(let i = 0; i < n; i++) amb.push({ k: 'bird', x: dir > 0 ? -40 - i * 26 : 1320 + i * 26, y: y + Math.abs(i - n / 2) * 10 + i * 3, v: dir * rnd(70, 90), ph: rnd(0, 6), s: sc, soar: !!L.vultures }); });
  if(L.shooting) every('shoot', 2.5, 6, () => amb.push({ k: 'shoot', x: rnd(100, 1100), y: rnd(30, 260), vx: rnd(500, 800) * (Math.random() < .5 ? 1 : -1), vy: rnd(160, 260), life: rnd(.6, .9), max: .9 }));
  if(L.plane) every('plane', 10, 18, () => amb.push({ k: 'plane', x: -60, y: rnd(70, 160), v: rnd(40, 60) }));
  if(L.sats) every('sat', 7, 12, () => amb.push({ k: 'sat', x: -40, y: rnd(60, 300), v: rnd(30, 55), r: rnd(0, 6) }));
  if(L.ships) every('ship', 5, 10, () => { const d = Math.random() < .5 ? 1 : -1; amb.push({ k: 'ship', x: d > 0 ? -60 : 1340, y: rnd(150, 420), v: d * rnd(120, 220) }); });
  for(const a of amb){
    a.ph = (a.ph || 0) + dt;
    if(a.k === 'bird' || a.k === 'plane' || a.k === 'sat' || a.k === 'ship'){ a.x += a.v * dt; if(a.x < -400 || a.x > 1700) a.dead = true; }
    else if(a.k === 'fly'){ a.x += Math.sin(a.ph * a.sp) * 12 * dt; a.y += Math.cos(a.ph * a.sp * .7) * 9 * dt; }
    else if(a.k === 'mote'){ a.x += (14 + Math.sin(a.ph) * 6) * dt; a.y += Math.sin(a.ph * .8) * 5 * dt; if(a.x > 1290) a.x = -10; }
    else if(a.k === 'bfly'){ a.x += Math.sin(a.ph * .4) * 40 * dt; a.y += Math.cos(a.ph * 1.3) * 18 * dt; a.x = (a.x + 1300) % 1300; }
    else if(a.k === 'shoot'){ a.x += a.vx * dt; a.y += a.vy * dt; a.life -= dt; if(a.life <= 0) a.dead = true; }
    else if(a.k === 'dust'){ a.x -= 6 * a.z * dt; if(a.x < -5) a.x = 1285; }
    else if(a.k === 'car'){ a.x += a.v * dt; if(a.v > 0 && a.x > 1380) a.x = -120; if(a.v < 0 && a.x < -120) a.x = 1380; }
  }
  amb = amb.filter(a => !a.dead);
}
function drawLife(){
  for(const a of amb){
    if(a.k === 'bird'){
      const f = a.soar ? .3 + Math.sin(a.ph * 2) * .15 : Math.sin(a.ph * 11) ; const s = 9 * a.s;
      cx.strokeStyle = T.dusk ? 'rgba(20,17,43,.8)' : '#1B1535'; cx.lineWidth = 2.6; cx.lineCap = 'round'; cx.lineJoin = 'round';
      cx.beginPath(); cx.moveTo(a.x - s, a.y - f * s * .6); cx.quadraticCurveTo(a.x - s * .4, a.y - s * .3 - f * s * .3, a.x, a.y); cx.quadraticCurveTo(a.x + s * .4, a.y - s * .3 - f * s * .3, a.x + s, a.y - f * s * .6); cx.stroke();
    } else if(a.k === 'fly'){
      const b = Math.max(0, Math.sin(a.ph * 2.2 + a.sp * 5)); if(b < .05) continue;
      cx.save(); cx.globalCompositeOperation = 'lighter';
      const g = cx.createRadialGradient(a.x, a.y, 0, a.x, a.y, 10); g.addColorStop(0, `rgba(230,255,150,${(.9 * b).toFixed(3)})`); g.addColorStop(1, 'rgba(230,255,150,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(a.x, a.y, 10, 0, 6.283); cx.fill(); cx.restore();
    } else if(a.k === 'mote'){
      cx.fillStyle = `rgba(255,250,210,${(.45 + .35 * Math.sin(a.ph * 2)).toFixed(3)})`; cx.beginPath(); cx.arc(a.x, a.y, 1.8, 0, 6.283); cx.fill();
    } else if(a.k === 'bfly'){
      const w = Math.abs(Math.sin(a.ph * 14)) * 6 + 1;
      cx.fillStyle = a.c; cx.strokeStyle = '#1B1535'; cx.lineWidth = 1.5;
      cx.beginPath(); cx.ellipse(a.x - 3, a.y, w, 5, -.4, 0, 6.283); cx.fill(); cx.stroke(); cx.beginPath(); cx.ellipse(a.x + 3, a.y, w, 5, .4, 0, 6.283); cx.fill(); cx.stroke();
    } else if(a.k === 'glint'){
      const b = Math.max(0, Math.sin(a.ph * a.sp)); if(b < .3) continue; const l = 2 + b * 5;
      cx.strokeStyle = `rgba(255,255,255,${(b * .9).toFixed(3)})`; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(a.x - l, a.y); cx.lineTo(a.x + l, a.y); cx.moveTo(a.x, a.y - l * .6); cx.lineTo(a.x, a.y + l * .6); cx.stroke();
    } else if(a.k === 'shoot'){
      const k = a.life / a.max, len = .09; cx.save(); cx.globalCompositeOperation = 'lighter';
      const g = cx.createLinearGradient(a.x, a.y, a.x - a.vx * len, a.y - a.vy * len); g.addColorStop(0, `rgba(255,255,255,${k.toFixed(3)})`); g.addColorStop(1, 'rgba(160,220,255,0)');
      cx.strokeStyle = g; cx.lineWidth = 2.5; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(a.x - a.vx * len, a.y - a.vy * len); cx.stroke(); cx.restore();
    } else if(a.k === 'plane'){
      const on = Math.sin(a.ph * 6) > .6;
      cx.fillStyle = 'rgba(220,225,240,.7)'; cx.fillRect(a.x - 10, a.y - 1.5, 20, 3);
      cx.fillStyle = on ? '#FF5A5F' : 'rgba(255,90,95,.25)'; cx.beginPath(); cx.arc(a.x - 10, a.y, 2.2, 0, 6.283); cx.fill();
      cx.fillStyle = !on ? '#FFFFFF' : 'rgba(255,255,255,.3)'; cx.beginPath(); cx.arc(a.x + 10, a.y, 2, 0, 6.283); cx.fill();
    } else if(a.k === 'sat'){
      cx.save(); cx.translate(a.x, a.y); cx.rotate(a.r + a.ph * .3);
      cx.fillStyle = '#5A79C8'; cx.fillRect(-16, -3, 10, 6); cx.fillRect(6, -3, 10, 6); cx.fillStyle = '#E9EDF5'; cx.fillRect(-5, -4, 10, 8);
      cx.restore(); if(Math.sin(a.ph * 5) > .7){ cx.fillStyle = '#FF5A5F'; cx.beginPath(); cx.arc(a.x, a.y - 6, 2, 0, 6.283); cx.fill(); }
    } else if(a.k === 'ship'){
      const d = Math.sign(a.v); cx.save(); cx.translate(a.x, a.y); cx.scale(d, 1);
      cx.globalCompositeOperation = 'lighter'; const g = cx.createLinearGradient(-60, 0, -10, 0); g.addColorStop(0, 'rgba(71,230,255,0)'); g.addColorStop(1, 'rgba(71,230,255,.8)');
      cx.fillStyle = g; cx.beginPath(); cx.moveTo(-60, 0); cx.lineTo(-10, -4); cx.lineTo(-10, 4); cx.fill(); cx.globalCompositeOperation = 'source-over';
      cx.fillStyle = '#E9EDF5'; cx.strokeStyle = '#1B1535'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(-12, -6); cx.lineTo(10, -3); cx.lineTo(16, 0); cx.lineTo(10, 3); cx.lineTo(-12, 6); cx.closePath(); cx.fill(); cx.stroke();
      cx.fillStyle = '#47E6FF'; cx.fillRect(2, -2, 5, 3); cx.restore();
    } else if(a.k === 'dust'){
      cx.fillStyle = `rgba(255,255,255,${(.15 + .35 * a.z).toFixed(3)})`; cx.beginPath(); cx.arc(a.x, a.y, .6 + a.z, 0, 6.283); cx.fill();
    } else if(a.k === 'car'){
      const y = a.lane ? 620 : 634, d = Math.sign(a.v);
      cx.save(); cx.translate(a.x, y); cx.scale(d, 1);
      cx.globalCompositeOperation = 'lighter'; const g = cx.createLinearGradient(18, 0, 90, 0); g.addColorStop(0, 'rgba(255,240,190,.55)'); g.addColorStop(1, 'rgba(255,240,190,0)');
      cx.fillStyle = g; cx.beginPath(); cx.moveTo(18, -6); cx.lineTo(90, -16); cx.lineTo(90, 8); cx.lineTo(18, 0); cx.fill(); cx.globalCompositeOperation = 'source-over';
      cx.fillStyle = a.c; cx.strokeStyle = '#1B1535'; cx.lineWidth = 2.5;
      cx.beginPath(); cx.roundRect(-22, -14, 42, 12, 4); cx.fill(); cx.stroke(); cx.beginPath(); cx.roundRect(-12, -22, 22, 10, 4); cx.fill(); cx.stroke();
      cx.fillStyle = '#9FD6F2'; cx.fillRect(-8, -20, 6, 6); cx.fillRect(1, -20, 6, 6);
      cx.fillStyle = '#FF5A5F'; cx.fillRect(-23, -11, 3, 4); cx.fillStyle = '#FFF6C8'; cx.fillRect(18, -11, 3, 4);
      cx.fillStyle = '#1B1535'; cx.beginPath(); cx.arc(-12, -1, 4, 0, 6.283); cx.arc(10, -1, 4, 0, 6.283); cx.fill();
      cx.restore();
    }
  }
}

/* ---------- rocks ---------- */
const labelText = r => r.wrong >= 2 ? `${r.p.text} = ${r.p.answer}` : r.p.text;
function relabel(r){ const t = labelText(r), w = Math.max(96, 34 + t.length * 16.5); r.txt.textContent = t; r.box.setAttribute('x', -w / 2); r.box.setAttribute('width', w); }
function addRock(p, x, fall){
  const scale = rnd(.85, 1.05), g = document.createElementNS(NS, 'g');
  g.innerHTML = `
    <g class="brk" opacity="0"><g class="brkS"><path d="M-54 -38 L-54 -54 L-38 -54 M38 -54 L54 -54 L54 -38 M54 38 L54 54 L38 54 M-38 54 L-54 54 L-54 38" fill="none" stroke="#47E6FF" stroke-width="2.5" stroke-linecap="round"/></g>
      <circle class="ring" r="66" fill="none" stroke="#FFB547" stroke-width="1.2" stroke-dasharray="4 6" opacity="0"/></g>
    <g class="spin"><g class="wob"><use href="#rk" transform="scale(${scale})"/></g></g>
    <g class="lbl" opacity="0" transform="translate(0 66)">
      <path d="M0 -34 L0 -24" stroke="#6FDBFA" stroke-width="3" class="lead"/>
      <rect x="-62" y="-24" width="124" height="48" rx="13" fill="#1D2857" stroke="#6FDBFA" stroke-width="3" class="box"/>
      <text x="0" y="10" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="29" fill="#E8F7FF" class="txt"></text>
    </g>
    <text class="lockTxt" y="108" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="13" letter-spacing="2" fill="#7BE08F" opacity="0">LOCKED</text>`;
  $('rocks').appendChild(g);
  const endY = domeY(x) - 30;
  const r = { g, p, x, y: -50, vx: (640 - x) * rnd(.01, .03) / fall, vy: (endY + 50) / fall, endY, rot: rnd(0, 360), vr: rnd(-40, 40), scale,
    lock: 0, lockAmt: 0, appear: 0, wrong: 0, missed: false, locked: false, dead: false, shakeT: 0, born: performance.now(),
    brk: g.querySelector('.brk'), brkS: g.querySelector('.brkS'), ring: g.querySelector('.ring'), lbl: g.querySelector('.lbl'), box: g.querySelector('.box'), txt: g.querySelector('.txt'), lead: g.querySelector('.lead'), lockTxt: g.querySelector('.lockTxt'), spinG: g.querySelector('.spin') };
  relabel(r); rocks.push(r); return r;
}
function removeRock(r){ r.dead = true; r.g.remove(); }
function clear(){ rocks.forEach(r => r.g.remove()); rocks = []; shots = []; parts = parts.filter(p => p.type === 'flake'); rings = []; calls.forEach(c => c.d.remove()); calls = []; $('fact').classList.remove('on'); count(''); typed(''); }

/* ---------- the launcher fires ---------- */
function shoot(target, quick){
  const ang = target ? Math.atan2(target.x - 640, -(target.y - 570)) : rnd(-1, 1);
  aimTarget = ang; recoil = 1;
  const tip = { x: 640 + Math.sin(ang) * 68, y: 570 - Math.cos(ang) * 68 };
  for(let i = 0; i < 16; i++) parts.push({ x: tip.x, y: tip.y, vx: Math.sin(ang) * rnd(60, 220) + rnd(-90, 90), vy: -Math.cos(ang) * rnd(60, 220) + rnd(-60, 40), life: rnd(.25, .5), max: .5, r: rnd(2, 5), c: '#FFE7A8' });
  for(let i = 0; i < 10; i++) parts.push({ x: 640 + rnd(-70, 70), y: 616, vx: rnd(-80, 80), vy: rnd(-40, -10), life: rnd(.5, 1), max: 1, r: rnd(8, 16), c: 'rgba(200,210,230,', type: 'smoke' });
  const m = $('muzzle'); if(m){ m.style.transition = 'none'; m.setAttribute('opacity', '1'); requestAnimationFrame(() => { m.style.transition = 'opacity .18s'; m.setAttribute('opacity', '0'); }); }
  // a miss flies to an empty patch of sky and fizzles
  const dud = target ? null : { x: 640 + Math.sin(ang) * rnd(260, 420), y: 570 - Math.cos(ang) * rnd(260, 420) };
  shots.push({ x: tip.x, y: tip.y, sx: tip.x, sy: tip.y, t: 0, dur: .42, target: target || dud, dud: !target, quick, trail: [] });
  SFX.fire();
}

function explode(x, y, big){
  shake = Math.max(shake, big ? 12 : 7);
  rings.push({ x, y, r: 10, max: big ? 150 : 110, life: .5, max0: .5, c: '255,231,168' });
  rings.push({ x, y, r: 4, max: 70, life: .3, max0: .3, c: '255,255,255', fill: true });
  for(let i = 0; i < 26; i++){ const a = rnd(0, 6.28), s = rnd(120, 420); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(.3, .7), max: .7, r: rnd(1.5, 3.5), c: ['#FFE7A8','#FFB547','#FF8A5B','#FFFFFF'][i % 4], type: 'spark' }); }
  for(let i = 0; i < 10; i++){ const a = rnd(0, 6.28), s = rnd(80, 260); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, life: rnd(.8, 1.4), max: 1.4, r: rnd(4, 9), rot: rnd(0, 6), vr: rnd(-8, 8), c: '#5E5450', type: 'chunk', g: 520 }); }
  for(let i = 0; i < 12; i++){ const a = rnd(0, 6.28), s = rnd(20, 90); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(.7, 1.3), max: 1.3, r: rnd(12, 26), c: 'rgba(120,110,130,', type: 'smoke' }); }
}
function callout(x, y, html, color, dur = 1.1){
  const d = document.createElement('div'); d.className = 'call'; d.innerHTML = html; d.style.color = color; d.style.textShadow = `0 0 14px ${color}`;
  wrap.appendChild(d); calls.push({ d, x, y, t: 0, dur });
}
function cheer(){ people.forEach((p, i) => { p.mode = 'cheer'; p.modeT = 1.6 + i * .05; p.jumpT = i * .06; }); }
function duck(x){ people.forEach(p => { if(Math.abs(p.x - x) < 420){ p.mode = 'duck'; p.modeT = 1.4; } }); }
function shieldFx(r){
  const x = r.x, y = r.y + 20;
  explode(x, y, true); SFX.shield(); shake = 16;
  rings.push({ x, y, r: 10, max: 520, life: 1, max0: 1, c: '71,230,255', dome: true });
  rings.push({ x, y, r: 10, max: 300, life: .7, max0: .7, c: '255,90,95', dome: true });
  const dl = $('domeLine'), base = T.dusk ? '#47E6FF' : '#FFFFFF';
  if(dl){ dl.style.transition = 'none'; dl.setAttribute('stroke', '#FF5A5F'); dl.setAttribute('stroke-width', '6');
    setTimeout(() => { dl.style.transition = 'stroke .8s, stroke-width .8s'; dl.setAttribute('stroke', base); dl.setAttribute('stroke-width', '3'); }, 120); }
  const sp = $('shieldPanel'); sp.classList.remove('hit'); void sp.offsetWidth; sp.classList.add('hit');
  const f = $('flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
  duck(x);
}

/* ---------- the control deck ---------- */
let hudShield = -1;
function bump(id, v){ const e = $(id); if(e.textContent === String(v)) return; e.textContent = v; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
function hud(left, speed, shield, max){
  bump('left', left); const sp = speed.toFixed(1) + '×'; if($('spd').textContent !== sp) $('spd').textContent = sp;
  if(shield !== hudShield){
    const per = 10 / max, lost = hudShield > shield && hudShield >= 0;
    $('seg').innerHTML = Array.from({ length: 10 }, (_, i) => `<i class="${i < shield * per ? '' : 'off'}${lost && i >= shield * per && i < hudShield * per ? ' lost' : ''}"></i>`).join('');
    $('shieldLbl').textContent = `SHIELD ${Math.round(shield / max * 100)}%`; hudShield = shield;
  }
}
function typed(value, pop){
  $('val').innerHTML = value.split('').map((c, i) => i === value.length - 1 && pop ? `<b>${c}</b>` : `<span>${c}</span>`).join('') + '<i></i>';
  $('fireBtn').classList.toggle('ready', !!value);
}
function keyDown(k){ const el = k === 'Enter' ? $('fireBtn') : $('keys').querySelector(`[data-k="${k}"]`); if(el){ el.classList.add('dn'); setTimeout(() => el.classList.remove('dn'), 110); } }
function wrongFlash(){ const a = $('ans'); a.classList.remove('wrong'); void a.offsetWidth; a.classList.add('wrong'); SFX.wrong(); setTimeout(() => a.classList.remove('wrong'), 420); }
function lockFlash(){ const a = $('ans'); a.classList.add('locked'); $('ansL').innerHTML = 'LOCKED<br>ON'; SFX.lock(); setTimeout(() => { a.classList.remove('locked'); $('ansL').innerHTML = 'TARGET<br>CODE'; }, 450); }
$('keys').addEventListener('pointerdown', e => { const b = e.target.closest('.k'); if(b){ e.preventDefault(); hooks.key(b.dataset.k); } });
$('fireBtn').addEventListener('pointerdown', e => { e.preventDefault(); hooks.key('Enter'); });
function fact(eq, note){ const fe = $('fact'); fe.innerHTML = `<small>${note}</small>${eq}`; fe.classList.remove('on'); void fe.offsetWidth; fe.classList.add('on'); }
function count(label, tip){ const e = $('count'); if(e.dataset.v === label + '|' + (tip || '')) return; e.dataset.v = label + '|' + (tip || ''); e.innerHTML = label ? `<b>${label}</b>${tip ? `<small>${tip}</small>` : ''}` : ''; if(label){ const b = e.firstChild; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; } }

/* ---------- every frame ---------- */
function tick(dt, isPlaying){
  playing = isPlaying; time += dt;
  for(const r of rocks){
    if(playing){ r.y += r.vy * dt; r.x += r.vx * dt; }
    r.rot += r.vr * dt; if(r.shakeT > 0) r.shakeT -= dt;
    if(r.y > -30) r.appear = Math.min(1, r.appear + dt * 3.2);
    r.lock = r.locked ? 2 : 0;
    r.lockAmt += ((r.lock ? 1 : 0) - r.lockAmt) * Math.min(1, dt * 12);
    if(dt && playing){
      const sp = Math.hypot(r.vx, r.vy) || 1, ux = r.vx / sp, uy = r.vy / sp, px = -uy, py = ux, rad = 34 * r.scale;
      const n = Math.min(12, Math.floor(r.fireAcc = (r.fireAcc || 0) + dt * 190)); r.fireAcc -= n;
      for(let i = 0; i < n; i++){
        const side = rnd(-.9, .9), back = rnd(0, .55) + Math.abs(side) * .25;
        parts.push({ x: r.x - ux * rad * back + px * rad * side, y: r.y - uy * rad * back + py * rad * side,
          vx: -ux * rnd(70, 170) + px * rnd(-24, 24) + r.vx * .25, vy: -uy * rnd(70, 170) + py * rnd(-24, 24) + r.vy * .25,
          life: rnd(.3, .7), max: .7, r: rnd(9, 17) * r.scale * (1 - Math.abs(side) * .35), type: 'fire' });
      }
      r.smokeAcc = (r.smokeAcc || 0) + dt * 22;
      while(r.smokeAcc >= 1){ r.smokeAcc--; parts.push({ x: r.x - ux * rad * 1.3 + px * rnd(-8, 8), y: r.y - uy * rad * 1.3 + py * rnd(-8, 8), vx: -ux * rnd(20, 50), vy: -uy * rnd(20, 50), life: rnd(.8, 1.3), max: 1.3, r: rnd(8, 14), c: 'rgba(90,84,96,', type: 'smoke' }); }
    }
    if(playing && !r.dead && r.y >= r.endY) hooks.impact(r);
  }
  rocks = rocks.filter(r => !r.dead);
  // interceptors
  for(const s of shots){
    if(s.done) continue;
    s.t += dt / s.dur;
    const r = s.target, e = Math.min(1, s.t), ease = 1 - Math.pow(1 - e, 2);
    const mx = (s.sx + r.x) / 2 + (r.x - s.sx) * .15, my = Math.min(s.sy, r.y) - 40;
    const px = (1 - ease) * (1 - ease) * s.sx + 2 * (1 - ease) * ease * mx + ease * ease * r.x;
    const py = (1 - ease) * (1 - ease) * s.sy + 2 * (1 - ease) * ease * my + ease * ease * r.y;
    s.ang = Math.atan2(px - s.x, -(py - s.y)); s.x = px; s.y = py;
    s.trail.push({ x: px, y: py, life: .35 });
    if(dt) parts.push({ x: px, y: py, vx: rnd(-15, 15), vy: rnd(-15, 15), life: rnd(.3, .6), max: .6, r: rnd(4, 8), c: 'rgba(200,220,255,', type: 'smoke' });
    if(e >= 1){
      s.done = true;
      if(s.dud){ for(let i = 0; i < 10; i++){ const a = rnd(0, 6.28), v = rnd(40, 160); parts.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(.3, .6), max: .6, r: rnd(1.5, 3), c: '#CCD6EA' }); } callout(px, py, '?', '#CCD6EA', .8); noise(.15, .04, 600); }
      else if(!r.dead) hooks.hit(r, s.quick);
    }
  }
  shots = shots.filter(s => !s.done || s.trail.length);
  shots.forEach(s => { s.trail.forEach(p => p.life -= dt); s.trail = s.trail.filter(p => p.life > 0); });
  updateLife(dt);
  if(dt){
    const em = (rate, f) => { let n = rate * dt; while(n > 0){ if(Math.random() < n) f(); n -= 1; } };
  if(dt){
    const em = (rate, f) => { let n = rate * dt; while(n > 0){ if(Math.random() < n) f(); n -= 1; } };
    if(T.ambient === 'snow') em(45, () => parts.push({ x: rnd(-40, 1300), y: -10, vx: rnd(-18, 8), vy: rnd(28, 60), life: 16, max: 16, r: rnd(1.4, 3.6), c: '#FFFFFF', type: 'flake', ph: rnd(0, 6) }));
    if(T.ambient === 'dust') em(5, () => parts.push({ x: -20, y: rnd(380, 640), vx: rnd(50, 110), vy: rnd(-6, 6), life: 14, max: 14, r: rnd(1.5, 3), c: '#FFE3B8', type: 'flake', ph: rnd(0, 6) }));
    if(T.ambient === 'volcano'){
      em(4, () => parts.push({ x: 640 + rnd(-30, 30), y: 300, vx: rnd(4, 18), vy: rnd(-34, -18), life: rnd(5, 8), max: 8, r: rnd(16, 26), c: 'rgba(70,60,72,', type: 'smoke', grow: 9 }));
      em(7, () => parts.push({ x: 640 + rnd(-40, 40), y: 300, vx: rnd(-60, 60), vy: rnd(-140, -70), g: 120, life: rnd(1.2, 2.2), max: 2.2, r: rnd(1.5, 3), c: Math.random() < .5 ? '#FF8A1F' : '#FFD36B', type: 'spark' }));
    }
    (T.smoke || []).forEach(([x, y]) => em(2.2, () => parts.push({ x: x + rnd(-2, 2), y, vx: rnd(4, 12), vy: rnd(-26, -16), life: rnd(2.5, 3.5), max: 3.5, r: rnd(5, 8), c: 'rgba(240,244,252,', type: 'smoke', grow: 6, keep: true })));
  }
  }
  for(const p of parts){ p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if(p.g) p.vy += p.g * dt; if(p.type === 'fire'){ p.vx *= .94; p.vy *= .94; p.vy -= 30 * dt; }
    else if(p.type === 'smoke'){ if(!p.grow){ p.vx *= .96; p.vy *= .96; } p.r += dt * (p.grow || 18); }
    else if(p.type === 'flake'){ p.x += Math.sin(time * 1.5 + p.ph) * 12 * dt; if(p.y > 700) p.life = 0; } else { p.vx *= .985; p.vy *= .985; } if(p.vr) p.rot += p.vr * dt; }
  parts = parts.filter(p => p.life > 0);
  rings.forEach(g => { g.life -= dt; g.r += (g.max - g.r) * Math.min(1, dt * 9); });
  rings = rings.filter(g => g.life > 0);
  // aim: idle tracks the lowest rock gently
  if(!recoil || recoil < .5){ const low = rocks.filter(r => !r.dead).sort((a, b) => b.y - a.y)[0]; if(low && playing) aimTarget = Math.atan2(low.x - 640, -(low.y - 570)) * .6; else aimTarget = Math.sin(time * .5) * .15; }
  aim += (aimTarget - aim) * Math.min(1, dt * (recoil > .5 ? 30 : 4));
  recoil = Math.max(0, recoil - dt * 4);
  shake = Math.max(0, shake - dt * 40);
  // people
  for(const p of people){
    p.modeT -= dt; if(p.modeT <= 0 && p.mode !== 'walk'){ p.mode = 'walk'; }
    let y = p.y, pose = 'idle';
    if(p.mode === 'walk'){
      if(p.pauseT > 0){ p.pauseT -= dt; }
      else { p.x += p.dir * p.speed * dt; if(Math.abs(p.x - p.base) > 46) p.dir *= -1; if(Math.random() < dt * .22){ p.pauseT = rnd(.8, 2.4); } p.phase += dt * p.speed * .62; pose = 'walk' + (Math.floor(p.phase) % 8); }
    } else if(p.mode === 'cheer'){
      const t = Math.max(0, time * 9 - p.jumpT * 9);
      y -= Math.abs(Math.sin(T.lowG ? t * .45 : t)) * (T.lowG ? 34 : 15);
      pose = 'cheer' + (Math.floor(time * 5 + p.jumpT * 9) % 2);
    } else { pose = 'duck'; p.x += Math.sin(time * 40) * .25; }
    if(p.cur !== pose){ if(p.cur) p.imgs[p.cur].style.display = 'none'; p.imgs[pose].style.display = ''; p.cur = pose; }
    p.g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${y.toFixed(1)}) scale(${p.dir < 0 ? -1 : 1} 1)`);
  }
  // callouts
  for(const c of calls){ c.t += dt; const k = c.t / c.dur; c.d.style.left = c.x + 'px'; c.d.style.top = (c.y - k * 50) + 'px'; c.d.style.opacity = k < .1 ? k * 10 : k > .7 ? (1 - k) / .3 : 1; c.d.style.transform = `translate(-50%,-50%) scale(${k < .15 ? .6 + k / .15 * .5 : 1.1 - Math.min(.1, (k - .15))})`; if(k >= 1) c.d.remove(); }
  calls = calls.filter(c => c.t < c.dur);
  draw(dt); riveraTick(dt);
}

function draw(dt){
  // world shake
  const sx = shake ? rnd(-shake, shake) * .5 : 0, sy = shake ? rnd(-shake, shake) * .5 : 0;
  world.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`;
  // launcher
  $('barrel').setAttribute('transform', `rotate(${(aim * 180 / Math.PI).toFixed(2)}) translate(0 ${(recoil * 12).toFixed(1)})`);
  $('core').setAttribute('r', (7 + Math.sin(time * 4) * 1.2 + recoil * 4).toFixed(2));
  [...document.querySelectorAll('.led')].forEach((l, i) => l.setAttribute('opacity', (.35 + .65 * (Math.sin(time * 3 + i * 1.2) > 0 ? 1 : 0)).toFixed(2)));
  // rocks (svg)
  for(const r of rocks){
    const wob = Math.sin(time * 3 + r.rot) * 1.5;
    r.g.setAttribute('transform', `translate(${r.x.toFixed(1)} ${r.y.toFixed(1)})`);
    r.spinG.setAttribute('transform', `rotate(${r.rot.toFixed(1)})`);
    const a = r.appear, ea = 1 - Math.pow(1 - a, 3);
    r.brk.setAttribute('opacity', (ea * (r.dead ? .4 : 1)).toFixed(2));
    const bs = (1.6 - .6 * ea) * (1 - r.lockAmt * .12) + Math.sin(time * 10) * .02 * r.lockAmt;
    r.brkS.setAttribute('transform', `scale(${bs.toFixed(3)}) rotate(${(r.lockAmt * 45 * (r.lock === 2 ? 0 : 1) * 0).toFixed(1)})`);
    const col = r.lock === 2 ? '#7BE08F' : r.lock === 1 ? '#FFB547' : '#47E6FF';
    r.brkS.firstElementChild.setAttribute('stroke', col);
    r.brkS.firstElementChild.setAttribute('stroke-width', r.lock ? 3.5 : 2.5);
    r.ring.setAttribute('opacity', (r.lockAmt * .9).toFixed(2)); r.ring.setAttribute('stroke', col);
    r.ring.setAttribute('transform', `rotate(${(time * 90) % 360})`);
    r.lbl.setAttribute('opacity', Math.min(1, a * 1.6).toFixed(2));
    r.lbl.setAttribute('transform', `translate(0 ${(66 - (1 - ea) * 14).toFixed(1)}) scale(${(.85 + .15 * ea).toFixed(3)})`);
    r.box.setAttribute('stroke', col); r.lead.setAttribute('stroke', col);
    r.box.setAttribute('fill', r.lock === 2 ? '#12402E' : r.lock === 1 ? '#4A3310' : '#1D2857');
    r.txt.setAttribute('fill', r.lock === 2 ? '#7BE08F' : r.lock === 1 ? '#FFB547' : '#E8F7FF');
    r.lockTxt.setAttribute('opacity', r.lockAmt.toFixed(2)); r.lockTxt.setAttribute('fill', col);
    r.lockTxt.textContent = r.lock === 2 ? 'LOCKED' : 'LOCKING…';
    r.txt.setAttribute('font-size', r.lock === 2 ? 30 : 28);
    // danger: pulse red when close to the shield
    const danger = Math.max(0, (r.y - (r.endY - 160)) / 160);
    if(danger > 0 && !r.lock){ const on = Math.sin(time * 14) > 0; r.box.setAttribute('stroke', on ? '#FF5A5F' : col); r.brkS.firstElementChild.setAttribute('stroke', on ? '#FF5A5F' : col); }
  }
  // canvas effects
  cx.clearRect(0, 0, W, H);
  cx.save(); cx.translate(0, 0);
  drawLife();
  // heat glow and the hot leading edge of each rock
  for(const r of rocks){
    if(r.dead && !r.targeted) continue;
    const rad = 34 * r.scale, sp = Math.hypot(r.vx, r.vy) || 1, ang = Math.atan2(r.vy, r.vx), fl = 1 + Math.sin(time * 37 + r.rot) * .08;
    cx.save(); cx.globalCompositeOperation = 'lighter';
    const g = cx.createRadialGradient(r.x, r.y, rad * .6, r.x, r.y, rad * 2.3 * fl);
    g.addColorStop(0, 'rgba(255,170,80,.42)'); g.addColorStop(1, 'rgba(255,90,60,0)');
    cx.fillStyle = g; cx.beginPath(); cx.arc(r.x, r.y, rad * 2.3 * fl, 0, 6.283); cx.fill();
    cx.lineCap = 'round';
    cx.strokeStyle = 'rgba(255,236,190,.75)'; cx.lineWidth = 5; cx.beginPath(); cx.arc(r.x, r.y, rad * 1.06, ang - 1.15, ang + 1.15); cx.stroke();
    cx.strokeStyle = 'rgba(255,150,70,.5)'; cx.lineWidth = 9; cx.beginPath(); cx.arc(r.x, r.y, rad * 1.16, ang - 1.35, ang + 1.35); cx.stroke();
    cx.restore();
  }
  // particles
  for(const p of parts){
    const k = Math.max(0, p.life / p.max);
    if(p.type === 'flake'){ cx.globalAlpha = Math.min(1, k * 4) * .9; cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill(); cx.globalAlpha = 1; }
    else if(p.type === 'smoke'){ cx.fillStyle = p.c + (k * (p.grow ? .5 : .22)).toFixed(3) + ')'; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill(); }
    else if(p.type === 'fire'){ const spr = FIRE[k > .78 ? 0 : k > .55 ? 1 : k > .3 ? 2 : 3], rr = p.r * (.5 + .9 * k); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = Math.min(1, k * 1.5); cx.drawImage(spr, p.x - rr, p.y - rr, rr * 2, rr * 2); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
    else if(p.type === 'chunk'){ cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.globalAlpha = Math.min(1, k * 2); cx.fillStyle = p.c; cx.strokeStyle = '#14112B'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(-p.r, -p.r * .6); cx.lineTo(p.r * .8, -p.r); cx.lineTo(p.r, p.r * .7); cx.lineTo(-p.r * .5, p.r); cx.closePath(); cx.fill(); cx.stroke(); cx.restore(); }
    else { cx.globalCompositeOperation = 'lighter'; cx.fillStyle = p.c; cx.globalAlpha = k; cx.beginPath(); cx.arc(p.x, p.y, p.r * (.5 + k * .5), 0, 6.283); cx.fill(); cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over'; }
  }
  // rings (dome ripples are clipped to the shield)
  for(const g of rings){
    const k = g.life / g.max0;
    cx.save();
    if(g.dome){ cx.beginPath(); cx.ellipse(DOME.cx, DOME.cy, DOME.rx, DOME.ry, 0, Math.PI, 2 * Math.PI); cx.closePath(); cx.clip(); }
    cx.globalCompositeOperation = 'lighter';
    if(g.fill){ cx.fillStyle = `rgba(${g.c},${(k * .9).toFixed(3)})`; cx.beginPath(); cx.arc(g.x, g.y, g.r, 0, 6.283); cx.fill(); }
    else { cx.strokeStyle = `rgba(${g.c},${(k * .9).toFixed(3)})`; cx.lineWidth = g.dome ? 10 * k + 2 : 6 * k + 1; cx.beginPath(); cx.arc(g.x, g.y, g.r, 0, 6.283); cx.stroke(); }
    cx.restore();
  }
  // interceptors
  for(const s of shots){
    cx.save(); cx.globalCompositeOperation = 'lighter';
    for(let i = 1; i < s.trail.length; i++){ const a = s.trail[i - 1], b = s.trail[i]; cx.strokeStyle = `rgba(71,230,255,${(b.life / .35 * .8).toFixed(3)})`; cx.lineWidth = 4 * b.life / .35 + 1; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); }
    cx.restore();
    if(!s.done){
      cx.save(); cx.translate(s.x, s.y); cx.rotate(s.ang || 0);
      cx.fillStyle = 'rgba(255,181,71,.9)'; cx.beginPath(); cx.moveTo(-4, 8); cx.lineTo(0, 22 + Math.random() * 8); cx.lineTo(4, 8); cx.fill();
      cx.fillStyle = '#E8F7FF'; cx.strokeStyle = '#14112B'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(0, -16); cx.lineTo(7, 9); cx.lineTo(0, 5); cx.lineTo(-7, 9); cx.closePath(); cx.fill(); cx.stroke();
      cx.restore();
    }
  }
  cx.restore();
}

fit();
return { W, H, domeY, el: { wrap, over: root.querySelector('.ssOver'), card: root.querySelector('.ssCard') }, fit, setTown, addRock, removeRock, relabel, clear, shoot, explode, shieldFx,
  callout, cheer, duck, radio, hud, typed, keyDown, wrongFlash, lockFlash, fact, count, tick, drawMute, SFX,
  rocks: () => rocks, radioOn: () => !$('comm').classList.contains('out'), busy: () => shots.some(s => !s.done), shakeBy: n => { shake = Math.max(shake, n); } };
}
window.SkyShieldStage = Stage;
})();
