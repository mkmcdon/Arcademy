/* =====================================================================
   Mathstorm: the towns (levels).
   Each town has: a name, a picture, what kind of problems fall there,
   how fast and how many. `scene` and `variant` pick its scenery (see scenes.js).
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

window.SkyShieldTowns = { LEVELS, LEVELS2, TRAINING, poolFor, problemFromKey };
})();
