/* =====================================================================
   Sky Shield: the towns (levels).
   Each town has: a name, a picture, what kind of problems fall there,
   how fast and how many, and a painter for its background.
   Edit LEVELS to change the path. Problem kinds:
     number   just type the number on the rock (number pad warm-up)
     add      addition, sums up to `maxSum`
     mul      multiplication, `tables` × 1..9
     div      division facts from `tables` (e.g. 56 ÷ 8)
   A level can mix kinds with `mix: [{kind, weight, ...}, ...]`.

   There are two blocks of towns. Number Valley (LEVELS) teaches the facts.
   The Starlight Frontier (LEVELS2) opens once every Number Valley town is
   saved: faster rocks, more of them at once, and a few `drill` towns where
   swarms of plain numbers fall, for fast number-key practice.
   ===================================================================== */
(function(){
'use strict';

/* Multiplication is learned one table at a time: a town with only that
   table, then a review town that mixes it with the tables already learned. */
const TABLE_ORDER = [2, 5, 3, 4, 9, 6, 7, 8];
const TABLE_TIPS = {
  2: 'Times 2 is just doubling: 2 × 6 is 6 + 6.',
  5: 'Count by 5s like nickels: 5, 10, 15, 20. Every answer ends in 5 or 0.',
  3: 'Count by 3s: 3, 6, 9, 12, 15, 18, 21, 24, 27.',
  4: 'Times 4 is double, then double again: 4 × 6 is 12 doubled, 24.',
  9: 'The digits of a 9s answer add up to 9: 9 × 4 = 36, and 3 + 6 = 9.',
  6: '6 times an even number ends in that same number: 6 × 4 = 24, 6 × 8 = 48.',
  7: 'The 7s are tricky. Here is a trick: 56 = 7 × 8, it goes 5, 6, 7, 8!',
  8: 'Times 8 is double, double, double: 8 × 3 is 6, 12, 24.'
};
const TOWNS = [   // name, icon, scene, variant (day | sunset | night | dawn)
  ['Maplewood Farm', '🐄', 'farm'], ['Pebble Creek', '🐟', 'creek'], ['Sandy Mesa', '🌵', 'desert'],
  ['Harbor Bay', '⛵', 'harbor'], ['Honeybrook', '🐝', 'farm', 'sunset'], ['Tidewater', '🦀', 'harbor', 'night'],
  ['Pinecrest', '🌲', 'snow'], ['Snowberry', '⛄', 'snow', 'night'], ['Clover Hill', '🍀', 'creek', 'sunset'],
  ['Rivermouth', '🦦', 'creek', 'night'], ['Lantern Hollow', '🏮', 'forest'], ['Owl Wood', '🦉', 'forest', 'dawn'],
  ['Copper Canyon', '🪨', 'desert', 'sunset'], ['Cactus Flats', '🦎', 'desert', 'night'], ['Brightwater City', '🏙️', 'city'],
  ['Neon Heights', '🌃', 'city', 'dawn'], ['Gull Point', '🐦', 'harbor', 'sunset'], ['Glimmer Lake', '✨', 'aurora'],
  ['Cinder Isle', '🌋', 'volcano'], ['Frostpeak Station', '🏔️', 'aurora', 'dawn'], ['Ember Cove', '🔥', 'volcano', 'night'],
  ['Aurora Ridge', '🌌', 'aurora', 'night'], ['Starfall Crater', '🌠', 'moon'],
  ['Windmill Downs', '🌬️', 'windmill'], ['Rustdust Colony', '🪐', 'mars'], ['Sunspire Fields', '🌻', 'windmill', 'sunset'],
  ['Red Moon Outpost', '🔴', 'mars', 'night'], ['Moonbeam Base', '🌙', 'moon', 'dawn']
];
const plan = [
  /* Level 1 is a real 10-key lesson: a picture of the number pad with a see-through hand stays on
     screen and shows which finger presses each key. The keys come in a few at a time (see `stages`):
     home keys, thumb on 0, reach up, reach down, every key, then two-digit numbers. */
  { lesson: 'Number pad training', tenKey: true,
    intro: 'No math yet! Type the number on each rock with the number pad, then press Enter. Watch the hand picture on the right: it shows which finger presses each key. Try to look at the rock, not at your fingers.',
    mix: [{ kind: 'number', min: 1, max: 99 }], rocks: 40, maxRocks: 1, stages: [
      { at: 0, keys: '456', title: 'Home keys: 4, 5 and 6', say: 'Home keys. Pointer on 4, middle on 5, ring on 6.' },
      { at: 6, keys: '0', home: true, title: 'Thumb on 0', say: 'Now the zero. Press it with your thumb.' },
      { at: 11, keys: '789', home: true, title: 'Reach up: 7, 8 and 9', say: 'Reach up to 7, 8 and 9, then come back home.' },
      { at: 18, keys: '123', home: true, title: 'Reach down: 1, 2 and 3', say: 'Reach down to 1, 2 and 3, then come back home.' },
      { at: 25, keys: '0123456789', title: 'Every key!', say: 'Every key on the pad now.' },
      { at: 32, two: true, title: 'Two-digit numbers', say: 'Two-digit numbers. Type both digits, then Enter.' }
    ] },
  { lesson: 'Adding up to 10', intro: 'These rocks have adding puzzles. Add the two numbers and type the answer.',
    mix: [{ kind: 'add', maxSum: 10 }], rocks: 14, maxRocks: 2 },
  { lesson: 'Adding up to 18', intro: 'Bigger adding puzzles now, all the way up to 9 + 9.',
    mix: [{ kind: 'add', maxSum: 18, minSum: 8 }], rocks: 16, maxRocks: 2 }
];
TABLE_ORDER.forEach((t, i) => {
  plan.push({ lesson: `Only the ${t}s`, intro: (i === 0 ? 'Time for multiplying! 3 × 2 means 3 groups of 2. ' : '') + `Every rock here is a ${t}s fact. ${TABLE_TIPS[t]}`,
    mix: [{ kind: 'mul', tables: [t] }], rocks: 16, maxRocks: 2, table: t });
  if(i > 0){
    const known = TABLE_ORDER.slice(0, i + 1);
    plan.push({ lesson: `Review: the ${t}s + ${known.length === 2 ? 'the ' + known[0] + 's' : 'earlier tables'}`, intro: `Review time! The ${t}s are mixed in with the tables you already know: ${known.slice(0, -1).join(', ')}.`,
      // the new table shows up about half the time
      mix: [{ kind: 'mul', tables: [t], weight: 1 }, { kind: 'mul', tables: known.slice(0, -1), weight: 1 }], rocks: 20, maxRocks: i > 3 ? 3 : 2, review: true });
  }
});
plan.push({ lesson: 'Mixed: multiplying and adding', intro: 'Watch the sign! Some rocks say + and some say ×.',
  mix: [{ kind: 'mul', tables: TABLE_ORDER, weight: 3 }, { kind: 'add', maxSum: 18, minSum: 6, weight: 1 }], rocks: 22, maxRocks: 3 });
[[2, 5], [3, 4], [6, 9], [7, 8]].forEach((ts, i) => plan.push({
  lesson: `Dividing by ${ts[0]} and ${ts[1]}`,
  intro: (i === 0 ? 'Division undoes multiplying. 20 ÷ 5 asks: 5 times what makes 20? The answer is 4. ' : '') + `These rocks divide by ${ts[0]} and ${ts[1]}. Think of the times table backwards.`,
  mix: [{ kind: 'div', tables: ts }], rocks: 16, maxRocks: 2 }));
/* Then multiplying and dividing together, a few tables at a time, in longer towns.
   Seeing 7 × 8 = 56 next to 56 ÷ 8 = 7 builds the fact family. */
[[2, 5, 3, 4], [9, 6], [7, 8]].forEach((ts, i) => plan.push({
  lesson: `× and ÷ with the ${ts.join(', ')}s`,
  intro: (i === 0 ? 'Now multiplying and dividing come together. They are a family: 4 × 5 = 20, so 20 ÷ 5 = 4. ' : '') + `Rocks here multiply or divide with the ${ts.join(', ')}s. Watch the sign!`,
  mix: [{ kind: 'mul', tables: ts, weight: 1 }, { kind: 'div', tables: ts, weight: 1 }], rocks: 26, maxRocks: 3, review: true }));
plan.push({ lesson: 'Fact families: every × and ÷', intro: 'Every multiplying and dividing fact can fall here. If you know 6 × 7 = 42, you also know 42 ÷ 7 and 42 ÷ 6.',
  mix: [{ kind: 'mul', tables: TABLE_ORDER, weight: 1 }, { kind: 'div', tables: TABLE_ORDER, weight: 1 }], rocks: 30, maxRocks: 3, review: true });
plan.push({ lesson: 'The final defense: everything', intro: 'The final town, out on the Moon. Every multiplying and dividing fact, and the biggest wave of rocks yet!',
  mix: [{ kind: 'mul', tables: TABLE_ORDER, weight: 2 }, { kind: 'div', tables: TABLE_ORDER, weight: 1 }], rocks: 36, maxRocks: 3, review: true });

/* Base fall time (seconds from top to shield): slow at the start, a little faster each town, with
   breathing room whenever a brand-new table or operation is introduced. The game then adapts this
   to the player while they play (see "adaptive speed" in sky-shield.js). */
const LEVELS = plan.map((L, i) => {
  const [name, icon, scene, variant] = TOWNS[i];
  const isNew = !L.review && i > 2;
  const fall = Math.max(9.5, 17 - i * 0.28 + (isNew ? 1.2 : 0));
  return Object.assign({ id: name.toLowerCase().replace(/[^a-z]+/g, '-'), name, icon, scene, variant: variant || 'day', fall, isNew, block: 1 }, L);
});
LEVELS[0].id = 'maplewood';

/* ---------------- Block 2: the Starlight Frontier ----------------
   Out past the Moon. Every fact is already learned, so these towns are about speed:
   the fall time drops from 10.5 s to 8 s (Number Valley ends at 9.5 s) and up to 5 rocks
   fall at once (Number Valley tops out at 3). Three drill towns rain plain numbers:
   lots of them, fast, up to 7 at once, to practice finding the number keys.
   `fall` and `maxRocks` are the town's normal values; the adaptive speed still applies.  */
const ALL_T = TABLE_ORDER, EASY_T = [2, 5, 3, 4], HARD_T = [6, 7, 8, 9];
const FRONTIER = [
  { name: 'Comet Station', icon: '🛰️', scene: 'station', lesson: 'Swarm warm-up: × with 2, 5, 3, 4',
    intro: 'Welcome to the Frontier, Captain! These meteors fall a little faster than the ones in Number Valley. Start with the easy tables.',
    mix: [{ kind: 'mul', tables: EASY_T }], rocks: 22, maxRocks: 3, fall: 10.5, isNew: true },
  { name: 'Sparkstone Mine', icon: '⛏️', scene: 'crystal', lesson: 'Number key rush', drill: true,
    intro: 'A swarm of plain number meteors! No math, just type each number and press Enter as fast as you can. Keep your fingers on the number keys.',
    mix: [{ kind: 'number', min: 1, max: 99 }], rocks: 30, maxRocks: 4, fall: 9 },
  { name: 'Ringworld Outpost', icon: '🪐', scene: 'station', variant: 'dawn', lesson: '× with 6, 7, 8, 9',
    intro: 'The big tables, coming in faster. Remember: 56 = 7 × 8, it goes 5, 6, 7, 8!',
    mix: [{ kind: 'mul', tables: HARD_T }], rocks: 24, maxRocks: 3, fall: 10 },
  { name: 'Glacia Ice Moon', icon: '🧊', scene: 'crystal', variant: 'night', lesson: 'Dividing, faster',
    intro: 'Division meteors from the ice moon. Think of the times table backwards.',
    mix: [{ kind: 'div', tables: ALL_T }], rocks: 24, maxRocks: 3, fall: 10 },
  { name: 'Red Dune Farms', icon: '🌾', scene: 'mars', variant: 'sunset', lesson: 'Every × fact, 4 at a time',
    intro: 'Every multiplying fact can fall here, and now up to four meteors come at once. Blast the lowest one first!',
    mix: [{ kind: 'mul', tables: ALL_T }], rocks: 28, maxRocks: 4, fall: 9.5 },
  { name: 'Orbit Ring Nine', icon: '🛸', scene: 'station', variant: 'night', lesson: 'Meteor storm: two-digit numbers', drill: true,
    intro: 'A meteor storm! Every meteor has a two-digit number. Type them fast, there are lots of them.',
    mix: [{ kind: 'number', min: 10, max: 99 }], rocks: 40, maxRocks: 5, fall: 8 },
  { name: 'Crystal Caverns', icon: '💎', scene: 'crystal', lesson: '× and ÷ with 6, 7, 8, 9',
    intro: 'The tricky tables, multiplying and dividing. They are a family: 6 × 7 = 42, so 42 ÷ 7 = 6.',
    mix: [{ kind: 'mul', tables: HARD_T, weight: 1 }, { kind: 'div', tables: HARD_T, weight: 1 }], rocks: 28, maxRocks: 4, fall: 9.5 },
  { name: 'Dusty Crater', icon: '🌑', scene: 'moon', variant: 'night', lesson: 'Every ÷ fact, 4 at a time',
    intro: 'Division meteors, four at a time. Find the one closest to the shield and blast it first.',
    mix: [{ kind: 'div', tables: ALL_T }], rocks: 28, maxRocks: 4, fall: 9 },
  { name: 'Olympus Camp', icon: '⛰️', scene: 'mars', lesson: 'Everything: × and ÷, 5 at a time',
    intro: 'Every multiplying and dividing fact, and up to five meteors at once. You are a real Frontier pilot now!',
    mix: [{ kind: 'mul', tables: ALL_T, weight: 1 }, { kind: 'div', tables: ALL_T, weight: 1 }], rocks: 32, maxRocks: 5, fall: 8.5 },
  { name: 'Lightspeed Dock', icon: '🚀', scene: 'station', variant: 'sunset', lesson: 'Hyperspeed number keys', drill: true,
    intro: 'The fastest swarm yet: up to seven number meteors at once! Type, Enter, type, Enter. Go, go, go!',
    mix: [{ kind: 'number', min: 1, max: 99 }], rocks: 50, maxRocks: 7, fall: 7 },
  { name: 'Starfire Belt', icon: '☄️', scene: 'crystal', variant: 'dawn', lesson: 'Speed round: × and ÷ with every table',
    intro: 'Meteors from the asteroid belt, faster than ever. Quick answers count double!',
    mix: [{ kind: 'mul', tables: ALL_T, weight: 2 }, { kind: 'div', tables: ALL_T, weight: 1 }], rocks: 34, maxRocks: 5, fall: 8 },
  { name: "The Grumbler's Heart", icon: '💥', scene: 'core', lesson: 'The final battle: everything',
    intro: "This is it, Captain: the Grumbler's rocky heart. Every fact, the fastest meteors, the biggest swarm. Break it into stardust!",
    mix: [{ kind: 'mul', tables: ALL_T, weight: 1 }, { kind: 'div', tables: ALL_T, weight: 1 }, { kind: 'add', maxSum: 18, minSum: 8, weight: 0.3 }], rocks: 40, maxRocks: 5, fall: 8 }
];
const LEVELS2 = FRONTIER.map(L => Object.assign({ id: 'f-' + L.name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, ''), variant: 'day', block: 2, isNew: false }, L));

/* A practice mission made from the player's own tricky facts (shown once they have a few). */
const TRAINING = { id: 'training', name: 'Training Range', icon: '🎯', scene: 'range',
  lesson: 'Your tricky facts', intro: 'Commander Hoot made a practice range with the facts that have been tricky for you. Slow rocks, lots of tries.',
  rocks: 14, fall: 18, maxRocks: 1 };

/* ---------------- problem pools ---------------- */
function poolFor(spec){
  const out = [];
  if(spec.kind === 'number'){
    // mostly single digits at first, then two-digit numbers like real answers
    for(let n = spec.min; n <= spec.max; n++) out.push({ text: String(n), answer: n, say: String(n), w: n < 10 ? 3 : 1 });
  }
  if(spec.kind === 'add'){
    for(let a = 1; a <= 9; a++) for(let b = a; b <= 9; b++){
      const s = a + b; if(s > (spec.maxSum || 18) || s < (spec.minSum || 2)) continue;
      const p = { key: `a${a}+${b}`, text: `${a} + ${b}`, answer: s, say: `${a} plus ${b} is ${s}` };
      if(a !== b) p.flip = Object.assign({}, p, { text: `${b} + ${a}`, say: `${b} plus ${a} is ${s}` });
      out.push(p);
    }
  }
  if(spec.kind === 'mul'){
    const seen = new Set();
    spec.tables.forEach(t => { for(let b = 1; b <= 9; b++){
      const lo = Math.min(t, b), hi = Math.max(t, b), key = `m${lo}x${hi}`;
      if(seen.has(key)) continue; seen.add(key);
      const p = { key, text: `${hi} × ${lo}`, answer: lo * hi, say: `${hi} times ${lo} is ${lo * hi}` };
      if(lo !== hi) p.flip = Object.assign({}, p, { text: `${lo} × ${hi}`, say: `${lo} times ${hi} is ${lo * hi}` });
      out.push(p);
    }});
  }
  if(spec.kind === 'div'){
    spec.tables.forEach(t => { for(let q = 1; q <= 9; q++){
      const n = t * q; out.push({ key: `d${n}/${t}`, text: `${n} ÷ ${t}`, answer: q, say: `${n} divided by ${t} is ${q}` });
    }});
  }
  return out;
}
function problemFromKey(key){
  let m;
  if((m = /^m(\d+)x(\d+)$/.exec(key))){ const a = +m[1], b = +m[2]; const p = { key, text: `${b} × ${a}`, answer: a * b, say: `${b} times ${a} is ${a * b}` }; if(a !== b) p.flip = Object.assign({}, p, { text: `${a} × ${b}`, say: `${a} times ${b} is ${a * b}` }); return p; }
  if((m = /^a(\d+)\+(\d+)$/.exec(key))){ const a = +m[1], b = +m[2]; return { key, text: `${a} + ${b}`, answer: a + b, say: `${a} plus ${b} is ${a + b}` }; }
  if((m = /^d(\d+)\/(\d+)$/.exec(key))){ const n = +m[1], t = +m[2]; return { key, text: `${n} ÷ ${t}`, answer: n / t, say: `${n} divided by ${t} is ${n / t}` }; }
  return null;
}

/* ---------------- background painters ----------------
   paint(ctx, w, h, groundY) draws the whole static scene once per resize.
   Everything is drawn with shapes so the game needs no image files.     */
function rng(seed){ let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function sky(c, w, h, stops){ const g = c.createLinearGradient(0, 0, 0, h); stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col)); c.fillStyle = g; c.fillRect(0, 0, w, h); }
function stars(c, w, h, n, seed, maxY = 0.7){ const r = rng(seed); for(let i = 0; i < n; i++){ c.globalAlpha = 0.3 + r() * 0.7; c.fillStyle = '#fff'; const s = r() < 0.1 ? 2.2 : 1.2; c.fillRect(r() * w, r() * h * maxY, s, s); } c.globalAlpha = 1; }
function disc(c, x, y, r, col, glow){ if(glow){ c.shadowColor = glow; c.shadowBlur = r * 1.2; } c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0; }
function ridge(c, w, base, amp, col, seed, step = 40, sharp = false){
  const r = rng(seed); c.fillStyle = col; c.beginPath(); c.moveTo(0, c.canvas.height);
  let y = base - r() * amp;
  for(let x = 0; x <= w + step; x += step){
    y = sharp ? base - r() * amp : Math.max(base - amp, Math.min(base, y + (r() - 0.5) * amp * 0.6));
    c.lineTo(x, y);
  }
  c.lineTo(w, c.canvas.height); c.closePath(); c.fill();
}
function hills(c, w, base, amp, col, seed, waves = 3){
  const r = rng(seed), ph = r() * 6, ph2 = r() * 6; c.fillStyle = col; c.beginPath(); c.moveTo(0, c.canvas.height);
  for(let x = 0; x <= w; x += 8) c.lineTo(x, base - amp * (0.6 * Math.sin(x / w * Math.PI * waves + ph) + 0.4 * Math.sin(x / w * Math.PI * waves * 2.3 + ph2)));
  c.lineTo(w, c.canvas.height); c.closePath(); c.fill();
}
function ground(c, w, h, gy, col){ c.fillStyle = col; c.fillRect(0, gy, w, h - gy); }
function house(c, x, gy, s, body, roof, win, lit){
  const bw = 34 * s, bh = 26 * s;
  c.fillStyle = body; c.fillRect(x - bw / 2, gy - bh, bw, bh);
  c.fillStyle = roof; c.beginPath(); c.moveTo(x - bw / 2 - 4 * s, gy - bh); c.lineTo(x, gy - bh - 16 * s); c.lineTo(x + bw / 2 + 4 * s, gy - bh); c.closePath(); c.fill();
  c.fillStyle = lit ? win : '#2b3550';
  c.fillRect(x - bw / 2 + 5 * s, gy - bh + 7 * s, 8 * s, 7 * s); c.fillRect(x + bw / 2 - 13 * s, gy - bh + 7 * s, 8 * s, 7 * s);
  c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x - 4 * s, gy - 12 * s, 8 * s, 12 * s);
}
function tower(c, x, gy, bw, bh, body, win, seed){
  const r = rng(seed); c.fillStyle = body; c.fillRect(x - bw / 2, gy - bh, bw, bh);
  for(let yy = gy - bh + 8; yy < gy - 10; yy += 12) for(let xx = x - bw / 2 + 5; xx < x + bw / 2 - 6; xx += 10){
    if(r() < 0.55){ c.fillStyle = win; c.fillRect(xx, yy, 5, 6); }
  }
}
function pine(c, x, gy, s, col, snow){
  c.fillStyle = '#4a3326'; c.fillRect(x - 2 * s, gy - 8 * s, 4 * s, 8 * s);
  for(let i = 0; i < 3; i++){
    const y = gy - 8 * s - i * 11 * s, ww = (16 - i * 4) * s;
    c.fillStyle = col; c.beginPath(); c.moveTo(x - ww, y); c.lineTo(x, y - 16 * s); c.lineTo(x + ww, y); c.closePath(); c.fill();
    if(snow){ c.fillStyle = '#F4FAFF'; c.beginPath(); c.moveTo(x - ww * 0.35, y - 10 * s); c.lineTo(x, y - 16 * s); c.lineTo(x + ww * 0.35, y - 10 * s); c.closePath(); c.fill(); }
  }
}
function roundTree(c, x, gy, s, col){ c.fillStyle = '#5a3d2b'; c.fillRect(x - 2.5 * s, gy - 14 * s, 5 * s, 14 * s); disc(c, x, gy - 22 * s, 12 * s, col); disc(c, x - 8 * s, gy - 16 * s, 8 * s, col); disc(c, x + 8 * s, gy - 16 * s, 8 * s, col); }
function cactus(c, x, gy, s, col){
  c.fillStyle = col; const rr = (x0, y0, ww, hh) => { c.beginPath(); c.roundRect ? c.roundRect(x0, y0, ww, hh, ww / 2) : c.rect(x0, y0, ww, hh); c.fill(); };
  rr(x - 4 * s, gy - 36 * s, 8 * s, 36 * s); rr(x - 14 * s, gy - 26 * s, 6 * s, 14 * s); rr(x - 14 * s, gy - 16 * s, 12 * s, 5 * s); rr(x + 8 * s, gy - 30 * s, 6 * s, 14 * s); rr(x + 2 * s, gy - 20 * s, 12 * s, 5 * s);
}
function dome(c, x, gy, r, col, glass){ c.fillStyle = col; c.beginPath(); c.arc(x, gy, r, Math.PI, 0); c.fill(); c.strokeStyle = glass; c.lineWidth = 2; c.stroke(); }

/* Launch pad in the middle of every town, drawn by the game on top of the scene. */
const SCENES = {
  farm(c, w, h, gy){
    sky(c, w, h, ['#7EC8F5', '#BFE6FF', '#FFF3D6']);
    disc(c, w * 0.82, h * 0.16, Math.min(w, h) * 0.06, '#FFE58A', '#FFE58A');
    hills(c, w, gy - h * 0.12, h * 0.05, '#9CD48B', 3);
    hills(c, w, gy - h * 0.04, h * 0.03, '#7DBE6A', 7, 2);
    ground(c, w, h, gy, '#6AA857');
    // barn + silo
    const bx = w * 0.14, s = Math.max(0.8, w / 1100);
    c.fillStyle = '#C8453B'; c.fillRect(bx - 34 * s, gy - 46 * s, 68 * s, 46 * s);
    c.fillStyle = '#8E2F28'; c.beginPath(); c.moveTo(bx - 40 * s, gy - 46 * s); c.lineTo(bx, gy - 72 * s); c.lineTo(bx + 40 * s, gy - 46 * s); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 3 * s; c.strokeRect(bx - 12 * s, gy - 26 * s, 24 * s, 26 * s);
    c.fillStyle = '#B9C2CC'; c.fillRect(bx + 40 * s, gy - 70 * s, 20 * s, 70 * s); disc(c, bx + 50 * s, gy - 70 * s, 10 * s, '#9AA5B1');
    const r = rng(11);
    [0.3, 0.38, 0.62, 0.7, 0.8, 0.9].forEach(fx => house(c, w * fx, gy, s * (0.9 + r() * 0.3), ['#F6E7C8', '#FFF', '#F3D9B1'][Math.floor(r() * 3)], '#7A5038', '#FFE58A', false));
    [0.24, 0.47, 0.55, 0.96].forEach(fx => roundTree(c, w * fx, gy, s, '#4F9A45'));
  },
  creek(c, w, h, gy){
    sky(c, w, h, ['#9FD8F7', '#D6F0FF', '#F2FFF2']);
    disc(c, w * 0.15, h * 0.14, Math.min(w, h) * 0.05, '#FFF2A8', '#FFF2A8');
    ridge(c, w, gy - h * 0.16, h * 0.08, '#A9C7D9', 21, 60);
    hills(c, w, gy - h * 0.05, h * 0.03, '#8CCB7C', 5, 4);
    ground(c, w, h, gy, '#79B866');
    c.fillStyle = '#58A9E0'; c.beginPath(); c.moveTo(0, gy + h * 0.095); c.bezierCurveTo(w * 0.3, gy + h * 0.065, w * 0.6, gy + h * 0.165, w, gy + h * 0.105); c.lineTo(w, gy + h * 0.145); c.bezierCurveTo(w * 0.6, gy + h * 0.205, w * 0.3, gy + h * 0.105, 0, gy + h * 0.135); c.fill();
    const s = Math.max(0.8, w / 1100), r = rng(4);
    [0.12, 0.22, 0.32, 0.66, 0.76, 0.86].forEach(fx => house(c, w * fx, gy, s, ['#FFFFFF', '#E9F1FF', '#FFE8D6'][Math.floor(r() * 3)], ['#3F6FA8', '#A4513B', '#4C7D52'][Math.floor(r() * 3)], '#FFE58A', false));
    [0.04, 0.4, 0.58, 0.95].forEach(fx => roundTree(c, w * fx, gy, s * 1.1, '#3F8E3E'));
  },
  desert(c, w, h, gy){
    sky(c, w, h, ['#F8B06A', '#FFD49A', '#FFF0CC']);
    disc(c, w * 0.75, h * 0.2, Math.min(w, h) * 0.08, '#FFF4C9', '#FFE1A1');
    // mesas
    c.fillStyle = '#C9724A';
    [[0.05, 0.22, 0.2], [0.55, 0.32, 0.15], [0.8, 0.18, 0.22]].forEach(([x0, ww, hh]) => { c.beginPath(); c.moveTo(w * x0, gy); c.lineTo(w * (x0 + 0.03), gy - h * hh); c.lineTo(w * (x0 + ww - 0.03), gy - h * hh); c.lineTo(w * (x0 + ww), gy); c.fill(); });
    hills(c, w, gy - h * 0.02, h * 0.02, '#E2A867', 9, 5);
    ground(c, w, h, gy, '#E8B97A');
    const s = Math.max(0.8, w / 1100);
    [0.2, 0.3, 0.64, 0.74, 0.86].forEach((fx, i) => {   // adobe houses
      const x = w * fx, bw = 40 * s, bh = (24 + (i % 2) * 8) * s;
      c.fillStyle = '#D9945E'; c.fillRect(x - bw / 2, gy - bh, bw, bh);
      c.fillStyle = '#5A3A26'; c.fillRect(x - bw / 2 + 6 * s, gy - bh + 7 * s, 7 * s, 7 * s); c.fillRect(x + 4 * s, gy - bh + 7 * s, 7 * s, 7 * s);
      c.fillStyle = '#8C5A3A'; for(let k = 0; k < 4; k++) c.fillRect(x - bw / 2 + 4 * s + k * 10 * s, gy - bh + 2 * s, 4 * s, 3 * s);
    });
    [0.08, 0.42, 0.56, 0.95].forEach(fx => cactus(c, w * fx, gy, s * 1.1, '#4E8C4A'));
  },
  harbor(c, w, h, gy){
    sky(c, w, h, ['#5B6FB8', '#E58FA0', '#FFC98B']);
    disc(c, w * 0.5, gy - h * 0.02, Math.min(w, h) * 0.1, '#FFD68A', '#FFB27A');
    c.fillStyle = '#3F6E9E'; c.fillRect(0, gy - h * 0.06, w, h * 0.06 + 2);
    c.fillStyle = 'rgba(255,214,138,.45)'; for(let i = 0; i < 6; i++) c.fillRect(w * 0.44 + (i % 2) * 10, gy - h * 0.055 + i * 6, w * 0.12 - i * 8, 2);
    ground(c, w, h, gy, '#C9B48A');
    const s = Math.max(0.8, w / 1100), r = rng(8);
    // lighthouse
    const lx = w * 0.07; c.fillStyle = '#F4F4F4'; c.beginPath(); c.moveTo(lx - 12 * s, gy); c.lineTo(lx - 7 * s, gy - 80 * s); c.lineTo(lx + 7 * s, gy - 80 * s); c.lineTo(lx + 12 * s, gy); c.fill();
    c.fillStyle = '#D9473B'; c.fillRect(lx - 10 * s, gy - 30 * s, 20 * s, 10 * s); c.fillRect(lx - 8 * s, gy - 62 * s, 16 * s, 10 * s);
    disc(c, lx, gy - 86 * s, 7 * s, '#FFE58A', '#FFE58A');
    // boats
    [0.25, 0.7].forEach(fx => { const x = w * fx, y = gy - h * 0.03; c.fillStyle = '#7A4B32'; c.beginPath(); c.moveTo(x - 20 * s, y); c.lineTo(x + 20 * s, y); c.lineTo(x + 14 * s, y + 7 * s); c.lineTo(x - 14 * s, y + 7 * s); c.fill(); c.fillStyle = '#FFF'; c.beginPath(); c.moveTo(x, y - 2 * s); c.lineTo(x, y - 30 * s); c.lineTo(x + 16 * s, y - 4 * s); c.fill(); });
    [0.18, 0.3, 0.38, 0.62, 0.72, 0.82, 0.92].forEach(fx => house(c, w * fx, gy, s * 0.95, ['#F2C14E', '#7FB7E6', '#F28D7A', '#FFFFFF'][Math.floor(r() * 4)], '#5B4A6E', '#FFE58A', r() < 0.5));
  },
  snow(c, w, h, gy){
    sky(c, w, h, ['#9DB9E3', '#D7E6F7', '#F6FAFF']);
    ridge(c, w, gy - h * 0.12, h * 0.2, '#C7D6EA', 33, 90, true);
    ridge(c, w, gy - h * 0.06, h * 0.1, '#E3ECF7', 34, 70, true);
    ground(c, w, h, gy, '#F4F8FD');
    const s = Math.max(0.8, w / 1100), r = rng(3);
    [0.2, 0.3, 0.62, 0.72, 0.84].forEach(fx => { house(c, w * fx, gy, s, ['#8C4A3A', '#3F5E8C', '#6E7F45'][Math.floor(r() * 3)], '#F4F8FD', '#FFD36E', true); });
    [0.04, 0.09, 0.4, 0.45, 0.55, 0.92, 0.97].forEach(fx => pine(c, w * fx, gy, s * (0.9 + r() * 0.5), '#2F6B4F', true));
    c.fillStyle = 'rgba(255,255,255,.85)'; const sr = rng(77); for(let i = 0; i < 90; i++){ c.beginPath(); c.arc(sr() * w, sr() * gy, 1 + sr() * 2, 0, 7); c.fill(); }
  },
  forest(c, w, h, gy){
    sky(c, w, h, ['#121A3A', '#2A2F5E', '#53407A']);
    stars(c, w, h, 120, 5, 0.6);
    disc(c, w * 0.2, h * 0.15, Math.min(w, h) * 0.05, '#F6F1D3', '#F6F1D3');
    ridge(c, w, gy - h * 0.1, h * 0.06, '#1E2A4A', 15, 30, true);
    ground(c, w, h, gy, '#1B2B26');
    const s = Math.max(0.8, w / 1100), r = rng(6);
    for(let i = 0; i < 18; i++) pine(c, r() * w, gy, s * (0.9 + r() * 0.8), '#15302A', false);
    [0.2, 0.3, 0.62, 0.72, 0.82].forEach(fx => house(c, w * fx, gy, s, '#5B4636', '#3A2C25', '#FFC56E', true));
    // lanterns + fireflies
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(w * 0.15, gy - 60 * s); c.quadraticCurveTo(w * 0.5, gy - 20 * s, w * 0.88, gy - 60 * s); c.stroke();
    for(let i = 1; i < 12; i++){ const t = i / 12, x = w * (0.15 + 0.73 * t), y = gy - 60 * s + Math.sin(t * Math.PI) * 32 * s; disc(c, x, y + 6, 5 * s, ['#FF8A5B', '#FFC94D', '#FF6B8A'][i % 3], '#FFB35B'); }
    for(let i = 0; i < 40; i++) disc(c, r() * w, gy - r() * h * 0.3, 1.6, '#E7FF8A', '#E7FF8A');
  },
  city(c, w, h, gy){
    sky(c, w, h, ['#0B1430', '#1C2E5E', '#3E4F8A']);
    stars(c, w, h, 70, 9, 0.5);
    const r = rng(12);
    for(let x = 0; x < w; x += 46){ tower(c, x + 20, gy, 42, h * (0.12 + r() * 0.18), '#1C2747', 'rgba(255,224,140,.35)', x); }
    for(let x = 10; x < w; x += 70){ if(Math.abs(x - w / 2) < 60) continue; tower(c, x + 25, gy, 56, h * (0.07 + r() * 0.16), '#2A3866', '#FFD36E', x + 3); }
    ground(c, w, h, gy, '#263049');
    c.fillStyle = '#3A4568'; c.fillRect(0, gy, w, 6);
    for(let x = 0; x < w; x += 60){ c.fillStyle = '#FFE08A'; c.fillRect(x + 20, gy + 14, 22, 3); }
  },
  volcano(c, w, h, gy){
    sky(c, w, h, ['#3B1E3F', '#8A3B45', '#F08A4B']);
    stars(c, w, h, 40, 2, 0.35);
    c.fillStyle = '#4A2B2E'; c.beginPath(); c.moveTo(w * 0.55, gy); c.lineTo(w * 0.72, gy - h * 0.34); c.lineTo(w * 0.78, gy - h * 0.34); c.lineTo(w * 0.98, gy); c.fill();
    c.fillStyle = '#FF7A3C'; c.beginPath(); c.moveTo(w * 0.72, gy - h * 0.34); c.lineTo(w * 0.75, gy - h * 0.2); c.lineTo(w * 0.78, gy - h * 0.34); c.fill();
    disc(c, w * 0.75, gy - h * 0.35, 14, 'rgba(255,140,60,.6)', '#FF7A3C');
    c.fillStyle = '#2E6E8E'; c.fillRect(0, gy - h * 0.03, w, h * 0.03 + 2);
    ground(c, w, h, gy, '#3E5A3A');
    const s = Math.max(0.8, w / 1100), r = rng(5);
    [0.1, 0.2, 0.3, 0.64, 0.74, 0.84].forEach(fx => house(c, w * fx, gy, s, ['#E9D9B8', '#F0B08A', '#C7E0C0'][Math.floor(r() * 3)], '#6E3B2E', '#FFD36E', true));
    [0.05, 0.38, 0.58, 0.93].forEach(fx => { const x = w * fx; c.strokeStyle = '#6A4A2E'; c.lineWidth = 4 * s; c.beginPath(); c.moveTo(x, gy); c.quadraticCurveTo(x + 6 * s, gy - 30 * s, x + 2 * s, gy - 50 * s); c.stroke(); c.fillStyle = '#2F7A3E'; for(let k = 0; k < 5; k++){ c.beginPath(); c.ellipse(x + 2 * s + Math.cos(k * 1.3) * 14 * s, gy - 50 * s + Math.sin(k * 1.3) * 4 * s, 16 * s, 5 * s, k * 1.3, 0, 7); c.fill(); } });
  },
  aurora(c, w, h, gy){
    sky(c, w, h, ['#08142E', '#123058', '#2C5E7E']);
    stars(c, w, h, 110, 13, 0.6);
    for(let k = 0; k < 3; k++){
      const g = c.createLinearGradient(0, h * 0.1, 0, h * 0.5); g.addColorStop(0, 'rgba(110,231,160,0)'); g.addColorStop(0.5, `rgba(${k ? '95,211,255' : '110,231,160'},.28)`); g.addColorStop(1, 'rgba(110,231,160,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, h * 0.2 + k * 30);
      for(let x = 0; x <= w; x += 20) c.lineTo(x, h * (0.18 + 0.06 * Math.sin(x / w * 7 + k * 2)) + k * 30);
      for(let x = w; x >= 0; x -= 20) c.lineTo(x, h * (0.42 + 0.05 * Math.sin(x / w * 5 + k)) + k * 20);
      c.fill();
    }
    ridge(c, w, gy - h * 0.08, h * 0.16, '#DDE8F5', 41, 80, true);
    ground(c, w, h, gy, '#EAF2FB');
    const s = Math.max(0.8, w / 1100), r = rng(14);
    [0.18, 0.3, 0.68, 0.8].forEach(fx => { dome(c, w * fx, gy, 26 * s, '#B9C9DF', '#7FA6CF'); c.fillStyle = '#FFD36E'; c.fillRect(w * fx - 4 * s, gy - 12 * s, 8 * s, 8 * s); });
    [0.06, 0.42, 0.56, 0.94].forEach(fx => pine(c, w * fx, gy, s * (0.9 + r() * 0.4), '#1F4A44', true));
  },
  moon(c, w, h, gy){
    sky(c, w, h, ['#03040C', '#0A0F24', '#141B38']);
    stars(c, w, h, 200, 17, 0.8);
    // Earth in the sky
    const er = Math.min(w, h) * 0.07, ex = w * 0.8, ey = h * 0.17;
    disc(c, ex, ey, er, '#3D7DD8', '#5FA8FF'); c.fillStyle = '#5FBF6A';
    c.beginPath(); c.ellipse(ex - er * 0.3, ey - er * 0.2, er * 0.35, er * 0.22, 0.5, 0, 7); c.fill();
    c.beginPath(); c.ellipse(ex + er * 0.35, ey + er * 0.3, er * 0.25, er * 0.3, -0.4, 0, 7); c.fill();
    hills(c, w, gy - h * 0.04, h * 0.03, '#5E6273', 19, 3);
    ground(c, w, h, gy, '#8A8E9C');
    const r = rng(20); c.fillStyle = 'rgba(0,0,0,.18)';
    for(let i = 0; i < 14; i++){ c.beginPath(); c.ellipse(r() * w, gy + 8 + r() * (h - gy - 10), 10 + r() * 30, 3 + r() * 6, 0, 0, 7); c.fill(); }
    const s = Math.max(0.8, w / 1100);
    [0.15, 0.27, 0.68, 0.8, 0.9].forEach((fx, i) => { dome(c, w * fx, gy, (22 + (i % 2) * 10) * s, 'rgba(180,220,255,.35)', '#9FD3FF'); c.fillStyle = '#FFD36E'; c.fillRect(w * fx - 3 * s, gy - 10 * s, 6 * s, 6 * s); });
    c.strokeStyle = '#B8BFCC'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.05, gy); c.lineTo(w * 0.05, gy - 60 * s); c.stroke();
    c.fillStyle = '#FFC94D'; c.fillRect(w * 0.05, gy - 60 * s, 24 * s, 14 * s);
  },
  windmill(c, w, h, gy){
    sky(c, w, h, ['#6FB7F0', '#B6DEFA', '#FDF6E3']);
    disc(c, w * 0.12, h * 0.15, Math.min(w, h) * 0.055, '#FFF1A6', '#FFE58A');
    hills(c, w, gy - h * 0.1, h * 0.05, '#A9D68C', 31, 2);
    // flower field stripes
    ['#F2C94C', '#E86A8A', '#B07CE8', '#F2994A'].forEach((col, k) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, gy - h * 0.03 + k * 4); for(let x = 0; x <= w; x += 20) c.lineTo(x, gy - h * 0.035 + k * 5 + Math.sin(x / 90 + k) * 4); c.lineTo(w, gy); c.lineTo(0, gy); c.fill(); });
    ground(c, w, h, gy, '#7FB45E');
    const s = Math.max(0.8, w / 1100), r = rng(41);
    [0.1, 0.88].forEach(fx => { // windmills (sails drawn still here; they read as windmills)
      const x = w * fx; c.fillStyle = '#EDE3D1'; c.beginPath(); c.moveTo(x - 16 * s, gy); c.lineTo(x - 10 * s, gy - 70 * s); c.lineTo(x + 10 * s, gy - 70 * s); c.lineTo(x + 16 * s, gy); c.fill();
      c.fillStyle = '#8C4A3A'; c.beginPath(); c.moveTo(x - 13 * s, gy - 70 * s); c.lineTo(x, gy - 84 * s); c.lineTo(x + 13 * s, gy - 70 * s); c.fill();
      c.strokeStyle = '#6A4A2E'; c.lineWidth = 3 * s;
      for(let k = 0; k < 4; k++){ const a = k * Math.PI / 2 + 0.4; c.beginPath(); c.moveTo(x, gy - 74 * s); c.lineTo(x + Math.cos(a) * 44 * s, gy - 74 * s + Math.sin(a) * 44 * s); c.stroke();
        c.fillStyle = 'rgba(255,255,255,.85)'; c.save(); c.translate(x, gy - 74 * s); c.rotate(a); c.fillRect(10 * s, -1, 32 * s, 9 * s); c.restore(); }
      disc(c, x, gy - 74 * s, 4 * s, '#4A3326');
    });
    [0.22, 0.32, 0.62, 0.72].forEach(fx => house(c, w * fx, gy, s, ['#FFF6E5', '#F7D6B5', '#E5F0FF'][Math.floor(r() * 3)], '#B5523B', '#FFE58A', false));
    [0.4, 0.58, 0.8].forEach(fx => roundTree(c, w * fx, gy, s, '#5FA34E'));
  },
  mars(c, w, h, gy){
    sky(c, w, h, ['#3A1A1A', '#A1513A', '#E8A070']);
    disc(c, w * 0.2, h * 0.14, Math.min(w, h) * 0.03, '#FFE8C8', '#FFD0A0');
    disc(c, w * 0.7, h * 0.1, Math.min(w, h) * 0.018, '#D8C8B8');
    ridge(c, w, gy - h * 0.12, h * 0.12, '#8C3E2A', 51, 70, true);
    hills(c, w, gy - h * 0.03, h * 0.025, '#B8583A', 52, 3);
    ground(c, w, h, gy, '#C46A44');
    const r = rng(53); c.fillStyle = 'rgba(80,20,10,.25)';
    for(let i = 0; i < 20; i++){ c.beginPath(); c.ellipse(r() * w, gy + 6 + r() * (h - gy - 8), 4 + r() * 18, 2 + r() * 5, 0, 0, 7); c.fill(); }
    const s = Math.max(0.8, w / 1100);
    [0.16, 0.28, 0.7, 0.82].forEach((fx, i) => { dome(c, w * fx, gy, (24 + (i % 2) * 8) * s, 'rgba(255,230,200,.35)', '#FFD0A0'); c.fillStyle = '#7CF3B4'; c.fillRect(w * fx - 6 * s, gy - 14 * s, 12 * s, 3 * s); });
    // solar panels
    [0.06, 0.92].forEach(fx => { const x = w * fx; c.fillStyle = '#2B3F6E'; c.save(); c.translate(x, gy - 14 * s); c.rotate(-0.3); c.fillRect(-18 * s, -6 * s, 36 * s, 12 * s); c.restore(); c.fillStyle = '#888'; c.fillRect(x - 1.5 * s, gy - 12 * s, 3 * s, 12 * s); });
  },
  /* ---- Starlight Frontier scenes ---- */
  station(c, w, h, gy){
    sky(c, w, h, ['#03061A', '#0C1640', '#1E2E66']);
    stars(c, w, h, 190, 61, 0.8);
    // ringed planet
    const pr = Math.min(w, h) * 0.085, px = w * 0.8, py = h * 0.2;
    c.save(); c.translate(px, py); c.rotate(-0.35);
    c.strokeStyle = 'rgba(232,200,150,.55)'; c.lineWidth = pr * 0.16; c.beginPath(); c.ellipse(0, 0, pr * 1.9, pr * 0.5, 0, Math.PI, 0); c.stroke();
    c.restore();
    disc(c, px, py, pr, '#D9A066', '#E8B880');
    c.fillStyle = 'rgba(150,90,50,.35)'; c.fillRect(px - pr * 0.9, py - pr * 0.2, pr * 1.8, pr * 0.14); c.fillRect(px - pr * 0.8, py + pr * 0.25, pr * 1.6, pr * 0.1);
    c.save(); c.translate(px, py); c.rotate(-0.35);
    c.strokeStyle = 'rgba(240,210,160,.75)'; c.lineWidth = pr * 0.16; c.beginPath(); c.ellipse(0, 0, pr * 1.9, pr * 0.5, 0, 0, Math.PI); c.stroke();
    c.restore();
    // a far-off satellite
    c.fillStyle = '#9FB2D8'; c.fillRect(w * 0.18, h * 0.22, 14, 8); c.fillStyle = '#3D6FD8'; c.fillRect(w * 0.18 - 22, h * 0.22 + 1, 18, 6); c.fillRect(w * 0.18 + 18, h * 0.22 + 1, 18, 6);
    // the deck
    ground(c, w, h, gy, '#4A5470');
    c.fillStyle = '#5E6A8A'; c.fillRect(0, gy, w, 5);
    c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 1; for(let x = 0; x < w; x += 70){ c.beginPath(); c.moveTo(x, gy + 5); c.lineTo(x - 30, h); c.stroke(); }
    const s = Math.max(0.8, w / 1100);
    // modules: rounded cabins with round windows
    [0.12, 0.25, 0.68, 0.8, 0.92].forEach((fx, i) => {
      const x = w * fx, bw = (44 + (i % 2) * 14) * s, bh = (26 + (i % 3) * 8) * s;
      c.fillStyle = ['#C9D2E6', '#E3E8F3', '#B7C3DC'][i % 3]; c.beginPath(); c.roundRect ? c.roundRect(x - bw / 2, gy - bh, bw, bh, 10 * s) : c.rect(x - bw / 2, gy - bh, bw, bh); c.fill();
      c.fillStyle = '#FF7A45'; c.fillRect(x - bw / 2, gy - bh * 0.35, bw, 3 * s);
      for(let k = -1; k <= 1; k += 2) disc(c, x + k * bw * 0.22, gy - bh * 0.62, 4.5 * s, '#FFD36E', '#FFD36E');
    });
    // radar dish + antenna
    const ax = w * 0.04; c.strokeStyle = '#B8C2D8'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(ax, gy); c.lineTo(ax, gy - 48 * s); c.stroke();
    c.fillStyle = '#DCE3F0'; c.beginPath(); c.ellipse(ax + 10 * s, gy - 54 * s, 18 * s, 8 * s, -0.6, 0, Math.PI); c.fill();
    disc(c, w * 0.4, gy - 64 * s, 3 * s, '#FF5A3C', '#FF5A3C'); c.strokeStyle = '#8E9AB8'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * 0.4, gy); c.lineTo(w * 0.4, gy - 62 * s); c.stroke();
    disc(c, w * 0.6, gy - 50 * s, 3 * s, '#7CF3B4', '#7CF3B4'); c.beginPath(); c.moveTo(w * 0.6, gy); c.lineTo(w * 0.6, gy - 48 * s); c.stroke();
  },
  crystal(c, w, h, gy){
    sky(c, w, h, ['#120A30', '#2B1C62', '#3D6A9A']);
    stars(c, w, h, 140, 71, 0.65);
    disc(c, w * 0.16, h * 0.16, Math.min(w, h) * 0.045, '#CDE8FF', '#9FD3FF');
    ridge(c, w, gy - h * 0.1, h * 0.12, '#5A6FA8', 72, 60, true);
    hills(c, w, gy - h * 0.03, h * 0.025, '#9EC2E8', 73, 3);
    ground(c, w, h, gy, '#BFD8F2');
    const s = Math.max(0.8, w / 1100), r = rng(74);
    const shard = (x, ht, wd, col) => { c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 14; c.beginPath(); c.moveTo(x - wd, gy); c.lineTo(x - wd * 0.6, gy - ht * 0.75); c.lineTo(x, gy - ht); c.lineTo(x + wd * 0.6, gy - ht * 0.7); c.lineTo(x + wd, gy); c.closePath(); c.fill(); c.shadowBlur = 0;
      c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.moveTo(x - wd * 0.2, gy - ht * 0.1); c.lineTo(x, gy - ht * 0.95); c.lineTo(x + wd * 0.1, gy - ht * 0.1); c.fill(); };
    [0.05, 0.36, 0.44, 0.56, 0.64, 0.95].forEach((fx, i) => {
      const x = w * fx, cols = ['#7FE0FF', '#C58BFF', '#FF8AD8', '#8CFFD0'];
      shard(x - 10 * s, (30 + r() * 30) * s, 7 * s, cols[(i + 1) % 4]); shard(x, (50 + r() * 40) * s, 10 * s, cols[i % 4]); shard(x + 12 * s, (24 + r() * 26) * s, 6 * s, cols[(i + 2) % 4]);
    });
    [0.16, 0.26, 0.74, 0.84].forEach((fx, i) => { dome(c, w * fx, gy, (24 + (i % 2) * 8) * s, 'rgba(200,230,255,.45)', '#9FD3FF'); c.fillStyle = '#FFD36E'; c.fillRect(w * fx - 4 * s, gy - 12 * s, 8 * s, 8 * s); });
  },
  core(c, w, h, gy){
    sky(c, w, h, ['#0A0210', '#2A0A26', '#6A1A2E']);
    stars(c, w, h, 150, 81, 0.75);
    // the Grumbler's heart: a huge cracked rock glowing from inside
    const R = Math.min(w, h) * 0.16, x = w * 0.22, y = h * 0.24, r = rng(82);
    const glow = c.createRadialGradient(x, y, R * 0.6, x, y, R * 1.9); glow.addColorStop(0, 'rgba(255,110,50,.45)'); glow.addColorStop(1, 'rgba(255,60,40,0)');
    c.fillStyle = glow; c.beginPath(); c.arc(x, y, R * 1.9, 0, 7); c.fill();
    c.beginPath(); for(let i = 0; i < 14; i++){ const a = i / 14 * Math.PI * 2, k = 0.82 + r() * 0.22; c.lineTo(x + Math.cos(a) * R * k, y + Math.sin(a) * R * k); } c.closePath();
    const rg = c.createRadialGradient(x - R * 0.3, y - R * 0.3, R * 0.1, x, y, R); rg.addColorStop(0, '#6E4A44'); rg.addColorStop(1, '#2A1416');
    c.fillStyle = rg; c.fill();
    c.strokeStyle = '#FF9A3C'; c.lineWidth = 3; c.shadowColor = '#FF6A2C'; c.shadowBlur = 12;
    for(let i = 0; i < 6; i++){ let a = r() * 7, px = x + Math.cos(a) * R * 0.15, py = y + Math.sin(a) * R * 0.15; c.beginPath(); c.moveTo(px, py);
      for(let k = 0; k < 4; k++){ a += (r() - 0.5) * 1.2; px += Math.cos(a) * R * 0.22; py += Math.sin(a) * R * 0.22; c.lineTo(px, py); } c.stroke(); }
    c.shadowBlur = 0;
    // small chunks breaking off
    for(let i = 0; i < 9; i++){ const a = r() * 7, d = R * (1.2 + r() * 0.9); disc(c, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 3 + r() * 6, '#4A2A28'); }
    ridge(c, w, gy - h * 0.06, h * 0.06, '#3A1E2E', 83, 50, true);
    ground(c, w, h, gy, '#3E3A52');
    c.fillStyle = '#56506E'; c.fillRect(0, gy, w, 5);
    const s = Math.max(0.8, w / 1100);
    [0.14, 0.27, 0.7, 0.83].forEach((fx, i) => { dome(c, w * fx, gy, (24 + (i % 2) * 8) * s, 'rgba(255,200,200,.3)', '#FF9AA0'); c.fillStyle = '#FFD36E'; c.fillRect(w * fx - 4 * s, gy - 12 * s, 8 * s, 8 * s); });
    [0.05, 0.95].forEach(fx => { c.strokeStyle = '#8E86A8'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(w * fx, gy); c.lineTo(w * fx, gy - 56 * s); c.stroke(); disc(c, w * fx, gy - 58 * s, 4 * s, '#5FD3FF', '#5FD3FF'); });
  },
  range(c, w, h, gy){
    sky(c, w, h, ['#24365F', '#3F5C93', '#8EB4E6']);
    hills(c, w, gy - h * 0.06, h * 0.04, '#4E7A5C', 23, 2);
    ground(c, w, h, gy, '#5E8C5F');
    const s = Math.max(0.8, w / 1100);
    [0.15, 0.85].forEach(fx => { const x = w * fx; ['#FFFFFF', '#E9524B', '#FFFFFF', '#E9524B'].forEach((col, i) => disc(c, x, gy - 40 * s, (28 - i * 7) * s, col)); c.fillStyle = '#6A4A2E'; c.fillRect(x - 3 * s, gy - 12 * s, 6 * s, 12 * s); });
    c.fillStyle = '#C9D4E6'; c.fillRect(w * 0.3, gy - 30 * s, w * 0.12, 30 * s); c.fillRect(w * 0.58, gy - 30 * s, w * 0.12, 30 * s);
    c.fillStyle = '#2E6BE6'; c.fillRect(w * 0.3, gy - 34 * s, w * 0.12, 6 * s); c.fillRect(w * 0.58, gy - 34 * s, w * 0.12, 6 * s);
  }
};

window.SkyShieldTowns = { LEVELS, LEVELS2, TRAINING, SCENES, poolFor, problemFromKey };
})();
