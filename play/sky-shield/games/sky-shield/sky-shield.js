/* =====================================================================
   Sky Shield
   Rocks with math puzzles fall toward a town. The answer to each puzzle
   is that rock's coordinates: type it, press FIRE (or Enter), and the
   interceptor flies to it. Rocks that get through drain the town's shield.

   Learning design
   - Level 1 teaches the number pad (10-key): a short finger lesson, then a
     long town of plain numbers with a see-through hand on a number pad
     picture that shows which finger presses each key.
   - Every answer is recorded per fact (MG.facts), with how long it took.
   - A missed fact comes back two rocks later, then once more a bit after
     that. Weak and new facts are picked more often than known ones.
   - A wrong answer never ends anything: try again; after two tries the
     rock shows its answer so the right fact is what gets practiced.
   - When a rock gets through, the full fact is shown big and read aloud.

   Two blocks of towns: Number Valley, then (once every Valley town is
   saved) the Starlight Frontier, with its own story, faster and busier
   rocks, and number-key drill towns. Each block has its own saved speed.
   ===================================================================== */
(function(){
'use strict';
const { LEVELS, LEVELS2, TRAINING, SCENES, poolFor, problemFromKey } = window.SkyShieldTowns;
const GAME_ID = 'sky-shield';
const SHIELD_MAX = 5;

const STORY = [
  { art: '🌌 ☄️', text: 'Far out in space, a huge, grumpy space rock called the Grumbler wandered too close to the Sun. CRACK! It split into hundreds of pieces.' },
  { art: '☄️ ☄️ 🏘️', text: 'Now those pieces are falling toward Number Valley, and the families, farms and towns down there need protection.' },
  { art: '🦉 🛡️', text: 'Hello! I\'m Commander Hoot, leader of the Sky Shield. A glowing shield covers each town, but every rock that hits it drains some of its power.' },
  { art: '🔢 📡', text: 'Here\'s the tricky part. The Grumbler was made of number crystals, so every piece carries a math puzzle. The answer to the puzzle is that rock\'s secret coordinates.' },
  { art: '⌨️ 🚀 💥', text: 'Type the answer and press Enter, or tap FIRE. Your interceptor zooms straight to those coordinates, and BOOM, the rock turns to dust.' },
  { art: '🧑‍🚀 ⭐', text: 'You are our newest cadet, {name}. Your first post is Maplewood Farm, where you\'ll train to type coordinates like a real pilot. Ready?' }
];
const STORY2 = [
  { art: '🏆 🦉', text: 'Amazing work, {name}! Every town in Number Valley is safe, and Commander Hoot has promoted you to Captain of the Sky Shield!' },
  { art: '🔭 🌑', text: 'But the big telescope just spotted something. The biggest piece of the Grumbler, its rocky heart, is still out past the Moon, and it\'s grumpier than ever.' },
  { art: '💫 ☄️ ☄️ ☄️', text: 'The Heart is spinning faster and faster, flinging off whole swarms of meteors. They fly faster than the rocks in Number Valley, and lots of them come at once.' },
  { art: '🛰️ 🪐 💎', text: 'Out there is the Starlight Frontier: space stations, ice moons, crystal mines and farms on Mars. Their shields are brand new, and they need a fast pilot.' },
  { art: '🔢 ⚡ ⌨️', text: 'Some swarms are only plain numbers, but tons of them. Those are speed drills: keep your fingers on the number pad and blast them all.' },
  { art: '🧑‍🚀 🚀 ✨', text: 'Captain {name}, your first stop is Comet Station. Fly out to the Frontier and follow the meteors all the way to the Grumbler\'s Heart. Ready?' }
];
/* The number pad lesson. It plays the first time a player opens Maplewood Farm (and again from
   its briefing). Steps with `keys` wait for those keys to be pressed, in order, on the number pad. */
const TENKEY_LESSON = [
  { art: '🦉 🎯', text: 'Welcome to Maplewood Farm, {name}! Before we stop any rocks, we have to learn to enter coordinates the right way.' },
  { art: '🔢 👀', text: 'This first town is easy: no math yet. Each rock just shows a number, and you type the number you see. The trick is to type it quickly, without looking at your fingers.' },
  { pad: true, text: 'Pilots type coordinates on the number pad. It\'s the block of number keys on the right side of the keyboard, sometimes called the 10-key. You only need your right hand.' },
  { keys: ['5'], text: 'Find the 5 in the middle. It has a tiny bump you can feel. Rest your middle finger on 5, then press it.' },
  { keys: ['4', '6'], text: 'Your pointer finger rests on 4, and your ring finger rests on 6. 4, 5 and 6 are your home keys. Press 4, then 6.' },
  { keys: ['0', 'Enter'], text: 'Your thumb rests on the big 0 key at the bottom, and your pinky rests on Enter. Press 0, then Enter.' },
  { keys: ['7', '4', '1'], text: 'Each finger moves straight up and down its own column. Your pointer finger presses 7, 4 and 1. Try it!' },
  { keys: ['8', '5', '2'], text: 'Your middle finger presses 8, 5 and 2.' },
  { keys: ['9', '6', '3'], text: 'Your ring finger presses 9, 6 and 3.' },
  { keys: ['7', '5', '3', '0', '9', '1', 'Enter'], text: 'After each reach, slide back home to 4, 5 and 6. Now mix it up: press each key as it lights up.' },
  { pad: true, text: 'You\'ve got it! This number pad picture stays on the screen at Maplewood Farm and shows which finger to use. Try to keep your eyes on the rocks, not on your hand.' }
];
/* The blocks of towns. `key` counts the towns opened in that block, `seen` marks its story as
   shown, `speed` is the player's saved rock speed in that block. Block 2 opens when every town
   in block 1 has been saved. */
const BLOCKS = [
  { n: 1, name: 'Number Valley', icon: '🏘️', levels: LEVELS, key: 'unlocked', seen: 'introSeen', speed: 'speed', story: STORY,
    blurb: 'Pick a town to protect. Each town you save opens the next one.' },
  { n: 2, name: 'Starlight Frontier', icon: '🌌', levels: LEVELS2, key: 'unlocked2', seen: 'intro2Seen', speed: 'speed2', story: STORY2,
    blurb: 'Faster meteors, bigger swarms. Save each place to open the next one.' }
];
const ALL = LEVELS.concat(LEVELS2);
const blockOf = L => BLOCKS[(L.block || 1) - 1];
/* Arcademy free demo (window.ARCADEMY_DEMO, set by the web build): only the first DEMO_TOWNS towns
   of Number Valley open, and the Starlight Frontier stays closed. The full game leaves this off. */
const DEMO_TOWNS = window.ARCADEMY_DEMO ? 6 : 0;
const FULL_GAME_URL = 'https://arcademy.turnkeyunlimited.com/#games';
const inDemo = L => !DEMO_TOWNS || (LEVELS.indexOf(L) >= 0 && LEVELS.indexOf(L) < DEMO_TOWNS);
const opened = (d, B) => DEMO_TOWNS
  ? (B.n === 1 ? Math.max(1, Math.min(d.unlocked || 1, DEMO_TOWNS)) : 0)
  : (B.n === 1 ? Math.max(1, d.unlocked || 1) : (d.unlocked2 || 0));
/* opens block 2 once all of block 1 is saved; returns true the moment it opens */
function checkUnlocks(d){
  if(DEMO_TOWNS) return false;
  if(!d.unlocked2 && LEVELS.every(L => d.best[L.id])){ d.unlocked2 = 1; return true; }
  return false;
}
/* the key pressed, reading the number pad by position so it works even with Num Lock off */
function padKey(e){
  const m = /^Numpad(\d)$/.exec(e.code || '');
  if(m) return m[1];
  if(e.code === 'NumpadEnter') return 'Enter';
  return e.key;
}
const PRAISE = ['Great!', 'Nice!', 'Got it!', 'Boom!', 'Yes!', 'Super!'];

function stars(n, of = 3){ let s = ''; for(let i = 0; i < of; i++) s += i < n ? '⭐' : '<span class="dim">⭐</span>'; return s; }
function totalStars(d){ return Object.values(d.best || {}).reduce((a, b) => a + b, 0); }

/* problems for a level */
function levelPool(level, player){
  if(level.id === 'training'){
    return MG.facts.tricky(player, null, 14).map(problemFromKey).filter(Boolean);
  }
  const out = [];
  level.mix.forEach(spec => {
    const items = poolFor(spec), weight = spec.weight || 1;
    // spread the mix weight across the items so a kind's share doesn't depend on how many facts it has
    items.forEach(p => { p.w = (p.w || 1) * weight / items.length * 100; out.push(p); });
  });
  return out;
}

MG.register({
  id: GAME_ID, name: 'Sky Shield', icon: '☄️', skill: 'Number keys, adding, times tables, dividing',
  defaults: { unlocked: 1, introSeen: false, best: {}, stars: 0, unlocked2: 0, intro2Seen: false, tenKeySeen: false },
  progress(player){
    const d = player.games[GAME_ID]; if(!d) return 'New! Start the story';
    checkUnlocks(d);
    if(d.unlocked2) return `Frontier ${Math.min(d.unlocked2, LEVELS2.length)} of ${LEVELS2.length} · ${totalStars(d)} ⭐`;
    const n = Math.min(d.unlocked, LEVELS.length);
    return `Town ${n} of ${LEVELS.length} · ${totalStars(d)} ⭐`;
  },
  panel(player, d){
    checkUnlocks(d);
    const rows = B => B.levels.map((L, i) => `<tr><td>${i + 1}. ${MG.esc(L.name)}</td><td>${MG.esc(L.lesson)}${L.drill ? ' (number keys)' : ''}</td><td>${i < opened(d, B) ? (d.best[L.id] ? '⭐'.repeat(d.best[L.id]) : 'open') : 'locked'}</td></tr>`).join('');
    return `<h3>Sky Shield: Number Valley</h3>
      <table class="simple"><tr><th>Town</th><th>Practices</th><th>Best</th></tr>${rows(BLOCKS[0])}</table>
      <h3>Sky Shield: Starlight Frontier</h3>
      <p class="muted">${d.unlocked2 ? 'Open.' : `Opens when every Number Valley town is saved (${LEVELS.filter(L => d.best[L.id]).length} of ${LEVELS.length} so far).`} Faster rocks, up to 5 at once, and number-key drill towns with up to 7.</p>
      <table class="simple"><tr><th>Place</th><th>Practices</th><th>Best</th></tr>${rows(BLOCKS[1])}</table>
      <p class="muted">Rock speed now: <b>${(d.speed || 1).toFixed(2)}×</b> in Number Valley, <b>${(d.speed2 || 1).toFixed(2)}×</b> in the Frontier (each block's normal speed). It rises when answers come quickly on the first try and drops after misses, and it carries over between games.</p>
      <div class="btnRow">
        <button class="btn" data-game="${GAME_ID}" data-game-action="resetSpeed">Reset rock speed to 1×</button>
        <button class="btn" data-game="${GAME_ID}" data-game-action="unlockAll">Open all towns</button>
        <button class="btn" data-game="${GAME_ID}" data-game-action="replayStory">Show the stories and number pad lesson again</button>
      </div>`;
  },
  panelAction(action, player, d){
    if(action === 'unlockAll'){ d.unlocked = LEVELS.length; d.unlocked2 = LEVELS2.length; }
    if(action === 'replayStory'){ d.introSeen = false; d.intro2Seen = false; d.tenKeySeen = false; }
    if(action === 'resetSpeed'){ d.speed = 1; d.speed2 = 1; }
  },
  start(ctx){ return new SkyShield(ctx); }
});

class SkyShield{
  constructor(ctx){
    this.ctx = ctx; this.d = ctx.data; this.player = ctx.player;
    this.state = 'menu'; this.raf = 0; this.typed = '';
    this.build();
    // the number pad pictures: one on the field during the 10-key town, one in the lesson card
    const TenKey = window.SkyShieldTenKey;
    this.padPlay = new TenKey({ onKey: k => this.input(k) });
    this.padPlay.el.classList.add('ssTen');
    this.el.field.appendChild(this.padPlay.el);
    this.padTut = new TenKey({ onKey: k => this.state === 'tutor' && this.tutorKey(k) });
    this.onKey = e => this.key(e);
    this.onKeyUp = e => this.keyGlow(padKey(e), false);
    this.onResize = () => this.resize();
    this.onVis = () => { if(document.hidden && this.state === 'play') this.pause(); };
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVis);
    checkUnlocks(this.d);
    const B = this.d.unlocked2 && this.d.intro2Seen ? BLOCKS[1] : BLOCKS[0];
    this.mapBlock = B.n;
    this.level = B.levels[Math.min(opened(this.d, B), B.levels.length) - 1];
    this.resize();
    this.loop = this.loop.bind(this); this.last = performance.now(); this.raf = requestAnimationFrame(this.loop);
    if(!this.d.introSeen) this.story(1, 0);
    else if(this.d.unlocked2 && !this.d.intro2Seen){ this.mapBlock = 2; this.story(2, 0); }   // the Frontier just opened
    else this.townMap();
  }
  stop(){
    cancelAnimationFrame(this.raf);
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVis);
  }

  /* ---------- DOM ---------- */
  build(){
    const r = this.ctx.root;
    r.innerHTML = `
    <div class="ss">
      <div class="ssField">
        <canvas></canvas>
        <div class="ssHud">
          <div class="ssHudL"><button class="ssBtn" data-act="pause" aria-label="Pause">⏸</button><div class="ssTag ssTown"></div></div>
          <div class="ssHudR"><div class="ssTag ssSpeed" title="Rock speed: goes up when answers come quickly, down after misses"></div><div class="ssTag ssLeft"></div><div class="ssTag ssShield" aria-label="Shield power"></div></div>
        </div>
        <div class="ssFact"></div>
        <div class="ssOver"><div class="ssCard"></div></div>
      </div>
      <div class="ssPad">
        <div class="ssAnswer"><span class="lbl">TARGET<br>CODE</span><span class="val"></span><span class="cur"></span></div>
        <div class="ssKeys">
          ${[1,2,3,4,5,6,7,8,9,0].map(n => `<button class="ssKey" data-k="${n}">${n}</button>`).join('')}
          <button class="ssKey back" data-k="Backspace" aria-label="Delete">⌫</button>
        </div>
        <button class="ssFire" data-k="Enter">FIRE 🚀</button>
      </div>
    </div>`;
    const q = s => r.querySelector(s);
    this.el = { field: q('.ssField'), canvas: q('canvas'), town: q('.ssTown'), left: q('.ssLeft'), speed: q('.ssSpeed'), shield: q('.ssShield'), fact: q('.ssFact'),
      over: q('.ssOver'), card: q('.ssCard'), val: q('.ssAnswer .val'), pad: q('.ssPad') };
    this.c = this.el.canvas.getContext('2d');
    this.bg = document.createElement('canvas');
    this.el.pad.addEventListener('pointerdown', e => {
      const b = e.target.closest('[data-k]'); if(!b) return;
      e.preventDefault(); this.input(b.dataset.k);
    });
    q('[data-act="pause"]').addEventListener('click', () => this.state === 'play' ? this.pause() : null);
    this.el.card.addEventListener('click', e => {
      const b = e.target.closest('[data-go]'); if(!b) return;
      MG.sound.tone(660, 0.08, 'triangle', 0.08);
      this.go(b.dataset.go, b.dataset.arg);
    });
  }
  resize(){
    const f = this.el.field, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = f.clientWidth, h = f.clientHeight; if(!w || !h) return;
    this.w = w; this.h = h; this.dpr = dpr;
    [this.el.canvas, this.bg].forEach(cv => { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); });
    this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.groundY = h * 0.86;
    this.s = Math.max(0.75, Math.min(1.4, Math.min(w, h * 1.6) / 1000));
    this.rockR = Math.max(26, Math.min(46, Math.min(w, h) * 0.055));
    // the shield dome over the town
    this.dome = { cx: w / 2, cy: this.groundY + h * 0.06, rx: w * 0.64, ry: h * 0.24 };
    this.paintBg();
  }
  domeY(x){ const d = this.dome, t = (x - d.cx) / d.rx; return d.cy - d.ry * Math.sqrt(Math.max(0, 1 - t * t)); }
  paintBg(){
    const b = this.bg.getContext('2d'); b.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    b.clearRect(0, 0, this.w, this.h);
    (SCENES[this.level.scene] || SCENES.farm)(b, this.w, this.h, this.groundY);
    this.life = new window.SkyShieldTownLife(this.level, this.w, this.h, this.groundY, this.s);
    // time-of-day variants so towns that share a landscape still look different
    const tint = { sunset: ['#FF9A6A', 0.32, 'multiply'], night: ['#2A3570', 0.55, 'multiply'], dawn: ['#7A4A7A', 0.7, 'screen'] }[this.level.variant];
    if(tint){
      b.save(); b.globalCompositeOperation = tint[2]; b.globalAlpha = tint[1]; b.fillStyle = tint[0]; b.fillRect(0, 0, this.w, this.h); b.restore();
      if(this.level.variant === 'night'){
        let sd = 99; const r = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296);
        b.fillStyle = '#fff'; for(let i = 0; i < 90; i++){ b.globalAlpha = 0.3 + r() * 0.6; b.fillRect(r() * this.w, r() * this.groundY * 0.55, 1.5, 1.5); }
        b.globalAlpha = 1;
      }
    }
  }

  /* ---------- overlays ---------- */
  overlay(html, wide){ this.menuAt = performance.now(); this.el.card.className = 'ssCard' + (wide === true ? ' ssMap' : wide ? ' ' + wide : ''); this.el.card.innerHTML = html; this.el.over.classList.add('on'); }
  closeOverlay(){ this.el.over.classList.remove('on'); }
  go(what, arg){
    if(what === 'storyNext'){ const [b, i] = arg.split(':'); this.story(+b, +i); }
    if(what === 'storyDone'){
      const B = BLOCKS[+arg - 1]; this.d[B.seen] = true; this.ctx.save(); MG.hush(); this.mapBlock = B.n;
      const i = B.levels.findIndex(L => !this.d.best[L.id]);
      if(i >= 0 && i < opened(this.d, B)) this.briefing(B.levels[i]); else this.townMap();
    }
    if(what === 'map') this.townMap();
    if(what === 'block'){   // switch the map to a block; its story plays the first time
      const B = BLOCKS[+arg - 1]; if(!opened(this.d, B)) return;
      this.mapBlock = B.n; if(!this.d[B.seen]) this.story(B.n, 0); else this.townMap();
    }
    if(what === 'town'){
      const L = arg === 'training' ? TRAINING : ALL.find(X => X.id === arg);
      if(L !== TRAINING && !inDemo(L)) this.demoEnd(); else this.briefing(L);
    }
    if(what === 'full') window.open(FULL_GAME_URL, '_blank');
    if(what === 'play') this.countdown();
    if(what === 'resume') this.resume();
    if(what === 'home'){ MG.hush(); this.ctx.exit(); }
    if(what === 'players'){ MG.hush(); this.ctx.exit(); MG.toPlayers(); }
    if(what === 'tutorNext') this.tutorial(+arg);
    if(what === 'tutor'){ this.level = LEVELS[0]; this.paintBg(); this.clearField(); this.tutorial(this.d.tenKeySeen ? 2 : 0); }   // a replay skips the welcome
    if(what === 'tutorDone'){ this.d.tenKeySeen = true; this.ctx.save(); MG.hush(); this.briefing(LEVELS[0]); }
    if(what === 'story') this.story(this.mapBlock || 1, 0);
  }
  story(b, i){
    this.state = 'menu';
    const list = BLOCKS[b - 1].story;
    const s = list[i], text = s.text.replace(/\{name\}/g, this.player.name), last = i === list.length - 1;
    this.overlay(`<div class="ssArt">${s.art}</div><p>${MG.esc(text)}</p>
      <div class="ssBtns">${last ? `<button class="ssBig" data-go="storyDone" data-arg="${b}">I'm ready! 🚀</button>` : `<button class="ssBig" data-go="storyNext" data-arg="${b}:${i + 1}">Next ➜</button>`}
      ${!last ? `<button class="ssSoft" data-go="storyDone" data-arg="${b}">Skip story</button>` : ''}</div>
      <div class="ssDots">${list.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>`);
    MG.say(text);
  }
  townMap(){
    this.state = 'menu'; MG.hush();
    this.padPlay.el.classList.remove('on');
    const d = this.d, tricky = MG.facts.tricky(this.player, null, 14);
    checkUnlocks(d);
    let B = BLOCKS[(this.mapBlock || 1) - 1]; if(!opened(d, B)) B = BLOCKS[0];
    this.mapBlock = B.n;
    const open = opened(d, B);
    let cards = B.levels.map((L, i) => {
      const locked = i >= open, best = d.best[L.id] || 0, next = !locked && i === open - 1 && !best;
      return `<button class="ssTownCard ${locked ? (DEMO_TOWNS && i >= DEMO_TOWNS ? 'locked demoLock' : 'locked') : ''} ${next ? 'next' : ''} ${L.drill ? 'drill' : ''}" data-go="town" data-arg="${L.id}">
        <span class="ic">${locked ? '🔒' : L.icon}</span><span class="tn">${i + 1}. ${MG.esc(L.name)}</span>
        <span class="ls">${L.drill ? '⌨️ ' : ''}${MG.esc(L.lesson)}</span><span class="st">${best ? '⭐'.repeat(best) : locked ? '' : 'Not saved yet'}</span></button>`;
    }).join('');
    // level 0: the number pad finger lesson, always open so it can be replayed any time
    if(B.n === 1) cards = `<button class="ssTownCard lesson" data-go="tutor"><span class="ic">🖐️</span><span class="tn">0. Finger lesson</span>
        <span class="ls">Where your fingers go on the number pad</span><span class="st">${d.tenKeySeen ? '✅ Done' : 'Start here!'}</span></button>` + cards;
    if(tricky.length >= 3) cards += `<button class="ssTownCard train" data-go="town" data-arg="training"><span class="ic">${TRAINING.icon}</span><span class="tn">${TRAINING.name}</span><span class="ls">Practice ${tricky.length} tricky facts</span><span class="st">Bonus</span></button>`;
    // tabs for the blocks; a locked block says what opens it
    const saved = LEVELS.filter(L => d.best[L.id]).length;
    const tabs = BLOCKS.map(X => {
      const isOpen = opened(d, X) > 0;
      return `<button class="ssTab ${X.n === B.n ? 'on' : ''} ${isOpen ? '' : 'locked'}" data-go="block" data-arg="${X.n}" ${isOpen ? '' : 'disabled'}>${isOpen ? X.icon : '🔒'} ${MG.esc(X.name)}</button>`;
    }).join('');
    const teaser = DEMO_TOWNS ? `<p class="ssTeaser">🔒 This free demo has ${DEMO_TOWNS} towns. The full game has ${LEVELS.length + LEVELS2.length} towns, every times table and division. <a href="${FULL_GAME_URL}" target="_blank" rel="noopener">Grown-ups: get the full game</a></p>`
      : !d.unlocked2 ? `<p class="ssTeaser">🔒 Save all ${LEVELS.length} towns in Number Valley to open a new adventure out in space! (${saved} of ${LEVELS.length} saved)</p>` : '';
    this.overlay(`<div class="ssTabs">${tabs}</div><h2>${MG.esc(B.name)}</h2><p class="muted">${MG.esc(B.blurb)}</p>
      <div class="ssTowns">${cards}</div>${B.n === 1 ? teaser : ''}
      <div class="ssBtns"><button class="ssSoft" data-go="home">🎮 All games</button><button class="ssSoft" data-go="players">👥 Switch player</button><button class="ssSoft" data-go="story">📖 Story</button></div>`, true);
  }
  demoEnd(){
    this.state = 'menu'; MG.hush();
    this.overlay(`<div class="ssArt">🔒🚀</div><h2>That's the end of the free demo</h2>
      <p>The full Sky Shield has ${LEVELS.length + LEVELS2.length} towns, every times table, dividing, and an adventure out in space.</p>
      <p class="muted">Grown-ups: get it at arcademy.turnkeyunlimited.com</p>
      <div class="ssBtns"><button class="ssBig" data-go="full">Get the full game</button><button class="ssSoft" data-go="map">Towns</button></div>`);
    MG.say('That is the end of the free demo. Ask a grown-up about the full game!');
  }
  briefing(level){
    this.level = level; this.paintBg(); this.state = 'menu'; this.clearField();
    if(level.tenKey && !this.d.tenKeySeen){ this.tutorial(0); return; }   // the number pad lesson comes first
    const pool = levelPool(level, this.player);
    if(!pool.length){ this.townMap(); return; }
    const count = level.tenKey ? `${level.rocks} number rocks, one at a time. Use the right finger for each key. 🖐️`
      : level.drill ? `${level.rocks} number meteors, up to ${level.maxRocks} at once. Type fast! ⌨️⚡`
      : `${this.goalFor(level, pool)} rocks are coming. Quick answers count double! ⚡`;
    this.overlay(`<div class="ssArt">${level.icon}</div><h2>${MG.esc(level.name)}</h2>
      <p><b>${MG.esc(level.lesson)}</b></p><p>${MG.esc(level.intro)}</p>
      <p class="muted">${count}</p>
      <div class="ssBtns"><button class="ssBig" data-go="play">Defend ${MG.esc(level.name)}! 🚀</button>${level.tenKey ? '<button class="ssSoft" data-go="tutor">🖐️ Finger lesson</button>' : ''}<button class="ssSoft" data-go="map">Towns</button></div>`);
    MG.say(`${level.name}. ${level.intro}`);
  }
  /* ---------- the number pad lesson ---------- */
  tutorial(i){
    const s = TENKEY_LESSON[i], last = i === TENKEY_LESSON.length - 1;
    const text = s.text.replace(/\{name\}/g, this.player.name);
    this.tutStep = i; this.tutIdx = 0;
    this.state = s.keys ? 'tutor' : 'menu';
    const keyName = k => k === 'Enter' ? 'Enter' : k;
    const btn = s.keys ? '' : last ? '<button class="ssBig" data-go="tutorDone">Let\'s go! 🚀</button>'
      : `<button class="ssBig" data-go="tutorNext" data-arg="${i + 1}">Next ➜</button>`;
    this.overlay(`<div class="ssTut ${s.art ? 'noPad' : ''}">
        ${s.art ? `<div class="ssArt">${s.art}</div>` : '<div class="ssTutPad"></div>'}
        <div class="ssTutText"><p>${MG.esc(text)}</p>
          ${s.keys ? `<div class="ssTutKeys">${s.keys.map((k, j) => `<span class="${j ? '' : 'now'}">${keyName(k)}</span>`).join('')}</div><p class="ssTutHint muted"></p>` : ''}</div>
      </div>
      <div class="ssBtns">${btn}${last ? '' : '<button class="ssSoft" data-go="tutorDone">Skip the lesson</button>'}</div>
      <div class="ssDots">${TENKEY_LESSON.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>`, 'ssTutCard');
    if(!s.art){
      this.el.card.querySelector('.ssTutPad').appendChild(this.padTut.el);
      this.padTut.setTitle('');
      this.padTut.setTarget(s.keys ? s.keys[0] : null);
      if(!s.keys) this.padTut.setCaption('Home: 4 5 6, thumb on 0');
    }
    MG.say(text);
  }
  tutorKey(k){
    const s = TENKEY_LESSON[this.tutStep]; if(!s || !s.keys) return;
    const want = s.keys[this.tutIdx], hint = this.el.card.querySelector('.ssTutHint');
    if(k !== want){
      this.padTut.press(k, false); MG.sound.tone(180, 0.15, 'square', 0.04, 140);
      if(hint) hint.textContent = `That was ${k}. Find ${want} with your ${window.SkyShieldTenKey.fingerName(want).toLowerCase()}.`;
      return;
    }
    this.padTut.press(k, true); MG.sound.tone(520 + (k === 'Enter' ? 400 : +k * 30), 0.08, 'triangle', 0.06);
    const chips = this.el.card.querySelectorAll('.ssTutKeys span');
    if(chips[this.tutIdx]){ chips[this.tutIdx].className = 'ok'; }
    if(hint) hint.textContent = this.typedHint || '';
    this.tutIdx++;
    if(this.tutIdx < s.keys.length){ chips[this.tutIdx].className = 'now'; this.padTut.setTarget(s.keys[this.tutIdx]); return; }
    // step done: back home, a little cheer, then the next step
    this.padTut.setTarget(null); this.padTut.setCaption('Great! ✅');
    MG.sound.chord([523, 659, 784], 0.08, 0.25);
    this.state = 'tutorWait';
    const step = this.tutStep;
    setTimeout(() => { if(this.state === 'tutorWait' && this.tutStep === step) this.tutorial(step + 1); }, 750);
  }
  countdown(){
    this.closeOverlay(); MG.hush(); this.startLevel();
    this.state = 'count'; this.count = 3.2;
  }

  /* ---------- level ---------- */
  clearField(){ if(this.padPlay) this.padPlay.el.classList.remove('on'); this.rocks = []; this.missiles = []; this.parts = []; this.texts = []; this.rings = []; this.flashes = []; this.factT = 0; if(this.el) this.el.fact.classList.remove('on'); this.typed = ''; this.renderTyped(); }
  startLevel(){
    const L = this.level;
    this.clearField();
    this.pool = levelPool(L, this.player);
    this.session = MG.facts.session(this.player, this.pool);
    this.goal = this.goalFor(L, this.pool);
    this.shield = SHIELD_MAX; this.spawned = 0; this.resolved = 0; this.done = 0; this.right = 0; this.wrongTries = 0; this.hits = 0;
    this.speed = this.startSpeed(L); this.band = Math.floor(this.speed * 5);
    this.streak = 0; this.missedFacts = []; this.spawnT = 0.6; this.shake = 0; this.flash = 0; this.lastResolve = performance.now();
    this.stage = null; this.lastNum = null; this.rowHintAt = 0;
    this.padPlay.el.classList.toggle('on', !!L.tenKey);
    if(L.tenKey){ this.padPlay.setTarget(null); this.padPlay.setTitle(L.stages[0].title); }
    this.el.town.textContent = `${L.icon} ${L.name}`;
    this.renderHud();
  }
  renderHud(){
    const sp = this.speed.toFixed(1);
    if(this.el.speed.dataset.v !== sp){ this.el.speed.dataset.v = sp; this.el.speed.textContent = `🚀 ${sp}×`; }
    this.el.left.textContent = `☄️ ${Math.max(0, this.goal - this.done)} left`;
    let h = ''; for(let i = 0; i < SHIELD_MAX; i++) h += `<i class="${i < this.shield ? '' : 'off'}"></i>`;
    this.el.shield.innerHTML = '🛡️ ' + h;
  }
  progress(){ return Math.min(1, this.done / this.goal); }
  /* ---------- adaptive speed ----------
     Each player has a rock speed (1.0 = the town's normal speed) that is saved between games.
     Quick first-try answers nudge it up, slow answers and misses bring it down, and a rock that
     reaches the shield slows everything down at once. Towns that bring in something new start
     no faster than 1.1×, so a new table never begins at full tilt. */
  speedKey(L){ return L.id === 'training' ? 'speed' : blockOf(L).speed; }
  startSpeed(L){
    const sp = this.d[this.speedKey(L)] || 1;
    if(L.id === 'training') return Math.min(sp, 0.9);
    if(L.tenKey) return Math.min(sp, 1);   // the number pad lesson stays gentle
    return L.isNew ? Math.min(sp, 1.1) : sp;
  }
  adapt(f){
    this.speed = Math.max(0.6, Math.min(2.2, this.speed * f));
    const band = Math.floor(this.speed * 5);           // announce each step of 0.2×
    if(band > this.band && this.speed > 1.05) this.float(this.w / 2, this.groundY - 70 * this.s, 'Speeding up! ⏩', '#FFC94D');
    this.band = band;
  }
  /* Levels finish sooner for a player who already knows the facts: the rock count shrinks by up
     to 40% when the facts in this town are already "known fast", and every quick first-try answer
     counts as two rocks. */
  goalFor(level, pool){
    const keyed = pool.filter(p => p.key);
    if(!keyed.length || level.drill) return level.rocks;
    const fast = keyed.filter(p => MG.facts.strength(this.player.facts[p.key]) === 4).length / keyed.length;
    return Math.max(8, Math.round(level.rocks * (1 - 0.4 * fast)));
  }
  /* how many rocks may fall at once right now: starts small and builds to the town's maxRocks.
     Frontier towns start with 2, and number drills build up twice as fast, so they feel like a swarm. */
  maxNow(){
    const L = this.level, start = L.block === 2 ? 2 : 1, ramp = L.drill ? 3.2 : 1.6;
    return Math.min(L.maxRocks, start + Math.floor(this.progress() * L.maxRocks * ramp));
  }
  spawn(){
    const L = this.level, R = this.rockR;
    const avoid = new Set(this.rocks.filter(r => !r.dead).map(r => r.p.answer));
    const p = L.stages ? this.tenKeyProblem() : this.session.next(avoid);
    // in the number pad town, rocks fall to the left of the number pad picture
    const padW = L.tenKey ? this.padPlay.el.offsetWidth : 0, spanW = Math.max(R * 4, this.w - R * 4.4 - (padW ? padW + R : 0));
    let x = 0;
    for(let tries = 0; tries < 14; tries++){
      x = R * 2.2 + Math.random() * spanW;
      if(this.rocks.every(r => r.dead || Math.abs(r.x - x) > R * 3.2 || r.y > this.h * 0.45)) break;
    }
    const fall = Math.max(4.5, L.fall / this.speed * (1 - 0.08 * this.progress()) * (this.spawned === 0 ? 1.15 : 1));
    const startY = -R, endY = this.domeY(x) - R * 0.6;
    const pts = []; for(let i = 0; i < 9; i++) pts.push(0.78 + Math.random() * 0.3);
    this.rocks.push({ p, x, y: startY, vy: (endY - startY) / fall, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.8,
      born: performance.now(), pts, wrong: 0, missed: false, locked: false, dead: false, shakeT: 0, tint: Math.random() });
    this.spawned++;
  }

  /* The number pad town brings in a few keys at a time (the level's `stages`): home keys, the
     thumb, reaching up, reaching down, every key, then two-digit numbers. */
  tenKeyProblem(){
    const L = this.level, st = L.stages.filter(x => this.spawned >= x.at).pop();
    if(st !== this.stage){
      this.stage = st; this.padPlay.setTitle(st.title);
      if(this.spawned > 0){ this.float(this.w * 0.4, this.h * 0.3, st.title, '#FFC94D'); MG.sound.chord([523, 659, 784]); }
      MG.say(st.say);
    }
    let n = 0;
    for(let tries = 0; tries < 8; tries++){
      if(st.two) n = 10 + Math.floor(Math.random() * 90);
      else {
        // new keys most of the time, home keys now and then so the fingers practice coming back
        const keys = st.home && Math.random() < (st.keys.length === 1 ? 0.45 : 0.3) ? '456' : st.keys;
        n = +keys[Math.floor(Math.random() * keys.length)];
      }
      if(n !== this.lastNum) break;
    }
    this.lastNum = n;
    return { text: String(n), answer: n, say: String(n) };
  }
  /* which key the hand picture should point at now: the next digit of the rock being typed, then Enter */
  tenKeyTarget(){
    const live = this.rocks.filter(r => !r.dead && !r.locked).sort((a, b) => b.y - a.y);
    if(!live.length) return null;
    const t = this.typed, r = live.find(r => t && String(r.p.answer).startsWith(t)) || live[0], a = String(r.p.answer);
    if(!t) return a[0];
    if(!a.startsWith(t)) return null;
    return t.length >= a.length ? 'Enter' : a[t.length];
  }

  /* ---------- input ---------- */
  key(e){
    if(e.metaKey || e.ctrlKey || e.altKey) return;
    const k = padKey(e);
    if(this.state === 'tutor' || this.state === 'tutorWait'){
      if(/^[0-9]$/.test(k) || k === 'Enter'){
        e.preventDefault();
        if(this.state === 'tutor'){
          this.typedHint = /^Digit/.test(e.code || '') ? 'Use the number pad on the right side of the keyboard, not the number row on top.' : '';
          this.tutorKey(k);
        }
      }
      return;
    }
    if(this.state === 'menu'){
      if(e.key === 'Enter' && performance.now() - this.menuAt > 1200){ const b = this.el.card.querySelector('.ssBig'); if(b && this.el.over.classList.contains('on')){ e.preventDefault(); b.click(); } }
      return;
    }
    if(e.key === 'Escape' || e.key === 'p'){ if(this.state === 'play') this.pause(); else if(this.state === 'paused') this.resume(); return; }
    if(/^[0-9]$/.test(k) || k === 'Backspace' || k === 'Enter' || k === ' ' || k === 'Delete'){
      e.preventDefault(); this.keyGlow(k, true); this.input(k === ' ' ? 'Enter' : k === 'Delete' ? 'Backspace' : k);
      // in the number pad town, a gentle reminder when the number row on top is used
      if(this.level.tenKey && this.state === 'play' && /^Digit/.test(e.code || '') && performance.now() - this.rowHintAt > 7000){
        this.rowHintAt = performance.now(); this.float(this.w * 0.4, this.h * 0.5, 'Use the number pad ➡️', '#5FD3FF');
      }
    }
  }
  keyGlow(k, on){
    if(k === ' ') k = 'Enter';
    const b = this.el.pad.querySelector(`[data-k="${k}"]`); if(!b) return;
    b.classList.toggle('down', on); if(on) setTimeout(() => b.classList.remove('down'), 160);
  }
  input(k){
    if(this.state !== 'play') return;
    if(this.level.tenKey) this.padPlay.press(k, true);
    if(k === 'Backspace'){ this.typed = this.typed.slice(0, -1); this.renderTyped(); return; }
    if(k === 'Enter'){ if(this.typed) this.fire(+this.typed); this.typed = ''; this.renderTyped(); return; }
    if(this.typed.length >= 2) this.typed = this.typed.slice(1);   // answers are at most 2 digits
    this.typed += k; this.renderTyped();
    MG.sound.tone(520 + (+k) * 30, 0.05, 'square', 0.03);
  }
  renderTyped(){ if(this.el) this.el.val.textContent = this.typed; }

  fire(n){
    const now = performance.now();
    const live = this.rocks.filter(r => !r.dead && !r.locked);
    if(!live.length) return;
    const hits = live.filter(r => r.p.answer === n).sort((a, b) => b.y - a.y);
    if(hits.length){
      const r = hits[0]; r.locked = true;
      const ms = now - Math.max(r.born, this.lastResolve);
      if(!r.missed) this.session.result(r.p, true, ms);
      else this.session.result(r.p, true, null);   // fixed after a miss: counts toward the review, not as a fast answer
      r.fast = !r.missed && ms < 3500;
      if(!r.missed) this.adapt(ms < 3500 ? 1.06 : ms < 6000 ? 1.02 : 1);   // right but slow: hold steady
      this.missiles.push({ x: this.w / 2, y: this.groundY - 26 * this.s, target: r, trail: [] });
      this.aimTo = Math.atan2(r.y - this.groundY, r.x - this.w / 2);
      MG.sound.tone(300, 0.35, 'sawtooth', 0.05, 900); MG.sound.noise(0.25, 0.06, 2500);
      this.lastResolve = now;
      return;
    }
    // Wrong code: blame the rock whose answer is closest (usually the one being worked on)
    const r = live.slice().sort((a, b) => Math.abs(a.p.answer - n) - Math.abs(b.p.answer - n) || b.y - a.y)[0];
    r.wrong++; r.shakeT = 0.45; this.wrongTries++; this.streak = 0;
    if(r.wrong === 1) this.adapt(0.92);
    if(!r.missed && r.p.key){ r.missed = true; this.session.result(r.p, false); this.noteMissed(r.p); }
    else if(!r.missed){ r.missed = true; }
    this.missiles.push({ x: this.w / 2, y: this.groundY - 26 * this.s, dud: true, tx: this.w / 2 + (Math.random() - 0.5) * this.w * 0.5, ty: this.h * (0.2 + Math.random() * 0.25), trail: [] });
    this.float(r.x, r.y + this.rockR * 1.7, r.wrong >= 2 ? `It's ${r.p.answer}!` : 'Try again!', '#FFD36E');
    MG.sound.tone(180, 0.25, 'square', 0.05, 120);
  }
  noteMissed(p){ if(p.key && !this.missedFacts.some(x => x.key === p.key)) this.missedFacts.push(p); }

  /* ---------- pause ---------- */
  pause(){
    this.state = 'paused';
    this.overlay(`<div class="ssArt">⏸</div><h2>Paused</h2>
      <div class="ssBtns"><button class="ssBig" data-go="resume">Keep playing</button><button class="ssSoft" data-go="tutor">🖐️ Finger lesson</button><button class="ssSoft" data-go="map">Towns</button><button class="ssSoft" data-go="home">🎮 All games</button><button class="ssSoft" data-go="players">👥 Switch player</button></div>`);
  }
  resume(){ this.closeOverlay(); this.state = 'play'; this.last = performance.now(); }

  /* ---------- loop ---------- */
  loop(t){
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, (t - this.last) / 1000); this.last = t;
    if(!this.w) { this.resize(); return; }
    if(this.state === 'count'){ this.count -= dt; if(this.count <= 0){ this.state = 'play'; this.lastResolve = performance.now(); } }
    if(this.state === 'play') this.update(dt);
    if(this.level.tenKey && this.state !== 'menu'){ this.padPlay.setTarget(this.state === 'play' ? this.tenKeyTarget() : null); this.padPlay.update(dt); }
    this.padTut.update(dt);
    this.updateFx(this.state === 'paused' ? 0 : dt);
    this.draw(t / 1000);
  }
  update(dt){
    const L = this.level;
    // spawning
    const alive = this.rocks.filter(r => !r.dead).length;
    this.spawnT -= dt;
    if(this.done + alive < this.goal && alive < this.maxNow() && (this.spawnT <= 0 || alive === 0)){
      if(alive === 0 && this.spawnT > 0.7) this.spawnT = 0.7;      // don't make him wait for the next rock
      if(this.spawnT <= 0){ this.spawn(); this.spawnT = L.fall / this.speed / Math.max(1, L.maxRocks) * (0.55 + Math.random() * 0.3); }
    }
    // rocks
    for(const r of this.rocks){
      if(r.dead) continue;
      r.y += r.vy * dt; r.rot += r.vr * dt; if(r.shakeT > 0) r.shakeT -= dt;
      if(r.y + this.rockR * 0.6 >= this.domeY(r.x)) this.impact(r);
    }
    // missiles
    for(const m of this.missiles){
      if(m.done) continue;
      const tx = m.dud ? m.tx : m.target.x, ty = m.dud ? m.ty : m.target.y;
      const dx = tx - m.x, dy = ty - m.y, dist = Math.hypot(dx, dy), sp = this.h * 1.5 * dt;
      m.trail.push([m.x, m.y]); if(m.trail.length > 14) m.trail.shift();
      m.ang = Math.atan2(dy, dx);
      if(dist <= sp + (m.dud ? 4 : this.rockR * 0.5)){
        m.done = true;
        if(m.dud){ this.burst(m.x, m.y, 10, ['#CCD6EA', '#8090B0'], 0.5); this.float(m.x, m.y, '?', '#CCD6EA'); MG.sound.noise(0.15, 0.04, 600); }
        else this.destroy(m.target);
      } else { m.x += dx / dist * sp; m.y += dy / dist * sp; }
    }
    this.missiles = this.missiles.filter(m => !m.done);
    this.rocks = this.rocks.filter(r => !r.dead);
    this.renderHud();
    if(this.shield <= 0) return this.endLevel(false);
    if(this.done >= this.goal && !this.rocks.length && !this.missiles.length && !this.factT) this.endLevel(true);
  }
  destroy(r){
    if(r.dead) return;
    const dbl = r.fast && !this.level.drill && !this.level.tenKey;   // in number drills and the number pad lesson every rock counts
    r.dead = true; this.resolved++; this.right++; this.streak++; this.done += dbl ? 2 : 1;
    if(r.fast) this.spawnT = Math.min(this.spawnT, 0.35);   // quick answers keep the rocks coming
    this.explode(r.x, r.y, 1, r.tint < 0.5 ? '#7E6A5C' : '#6E5F6E');
    if(this.life) this.life.cheer(r.x);
    this.rings.push({ x: r.x, y: r.y, t: 0 });
    MG.sound.noise(0.45, 0.16, 1400); MG.sound.tone(880, 0.12, 'triangle', 0.06);
    let msg = r.missed ? 'Got it!' : PRAISE[Math.floor(Math.random() * PRAISE.length)], col = '#7CF3B4';
    if(r.fast) { msg = dbl ? 'Fast! ⚡ ×2' : 'Fast! ⚡'; col = '#5FD3FF'; }
    if(this.streak > 0 && this.streak % 5 === 0 && this.streak <= (this.level.drill ? 50 : 20)){ msg = `${this.streak} in a row! 🔥`; col = '#FFC94D'; MG.sound.chord([523, 659, 784, 1047]); }
    this.float(r.x, r.y, msg, col);
  }
  impact(r){
    r.dead = true; this.resolved++; this.done++; this.shield--;
    this.adapt(0.85);
    this.rocks.forEach(o => { if(!o.dead) o.vy *= 0.85; });   // give him a breather right away
    this.hits++; this.streak = 0;
    if(!r.missed){ r.missed = true; if(r.p.key) this.session.result(r.p, false); }
    this.noteMissed(r.p);
    this.explode(r.x, this.domeY(r.x), 1.2);
    this.burst(r.x, this.domeY(r.x), 20, ['#5FD3FF', '#FFFFFF'], 1);
    if(this.life) this.life.scare(r.x);
    this.rings.push({ x: r.x, y: this.domeY(r.x), t: 0, shield: true });
    this.shake = 0.35; this.flash = 0.6;
    MG.sound.noise(0.6, 0.22, 500); MG.sound.tone(140, 0.4, 'sawtooth', 0.06, 60);
    // show and say the whole fact so the right one is what sticks
    if(r.p.key){   // plain number rocks have no fact to show
      const eq = `${r.p.text} = ${r.p.answer}`;
      this.el.fact.innerHTML = `${MG.esc(eq)}<small>Remember this one!</small>`;
      this.el.fact.classList.add('on'); this.factT = 3.2;
      MG.say(r.p.say || eq);
    }
  }

  /* ---------- effects ----------
     particle kinds: spark (glowing, additive), chunk (bits of rock), smoke (grows and fades) */
  burst(x, y, n, cols, power){
    for(let i = 0; i < n; i++){
      const a = Math.random() * Math.PI * 2, sp = (60 + Math.random() * 260) * power * this.s;
      this.parts.push({ kind: 'spark', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.5 + Math.random() * 0.6, t: 0, col: cols[i % cols.length], sz: 1.5 + Math.random() * 3 * power, g: 200 });
    }
  }
  explode(x, y, power, rockCol){
    this.burst(x, y, Math.round(22 * power), ['#FFF3C4', '#FFD36E', '#FF8A4B', '#FF5A3C'], power);
    for(let i = 0; i < 10 * power; i++){
      const a = Math.random() * Math.PI * 2, sp = (40 + Math.random() * 170) * this.s;
      this.parts.push({ kind: 'chunk', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.8 + Math.random() * 0.6, t: 0, col: rockCol || '#7E6A5C', sz: (3 + Math.random() * 5) * this.s, rot: Math.random() * 6, g: 380 });
    }
    for(let i = 0; i < 7 * power; i++){
      this.parts.push({ kind: 'smoke', x: x + (Math.random() - 0.5) * 20, y: y + (Math.random() - 0.5) * 20, vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 30, life: 1 + Math.random() * 0.8, t: 0, col: '120,110,115', sz: (8 + Math.random() * 10) * this.s, g: 0 });
    }
    this.flashes.push({ x, y, t: 0, r: this.rockR * 2.2 * power });
  }
  float(x, y, text, col){ this.texts.push({ x, y, text, col, t: 0 }); }
  updateFx(dt){
    const now = performance.now() / 1000;
    this.parts = (this.parts || []).filter(p => (p.t += dt) < p.life);
    this.parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; p.vx *= 0.98; if(p.kind === 'smoke'){ p.sz += 14 * dt; p.vy *= 0.97; } if(p.rot != null) p.rot += dt * 6; });
    this.texts = (this.texts || []).filter(f => (f.t += dt) < 1.3);
    this.rings = (this.rings || []).filter(g => (g.t += dt) < 0.6);
    this.flashes = (this.flashes || []).filter(f => (f.t += dt) < 0.35);
    if(dt > 0){
      // embers off falling rocks, smoke off interceptors
      for(const r of (this.rocks || [])) if(!r.dead && Math.random() < dt * 30)
        this.parts.push({ kind: 'spark', x: r.x + (Math.random() - 0.5) * this.rockR, y: r.y - this.rockR * 0.6, vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 40, life: 0.35 + Math.random() * 0.3, t: 0, col: Math.random() < 0.5 ? '#FFB35B' : '#FF7A3C', sz: 1.5 + Math.random() * 2.5, g: 0 });
      for(const m of (this.missiles || [])) if(Math.random() < dt * 40)
        this.parts.push({ kind: 'smoke', x: m.x, y: m.y, vx: (Math.random() - 0.5) * 10, vy: 6, life: 0.6, t: 0, col: '225,228,236', sz: 3 * this.s, g: 0 });
    }
    if(this.life) this.life.update(dt, now);
    const up = -Math.PI / 2, cur = this.aim ?? up; this.aim = cur + ((this.aimTo ?? up) - cur) * Math.min(1, dt * 10);
    if(this.shake > 0) this.shake -= dt;
    if(this.flash > 0) this.flash -= dt;
    if(this.factT > 0){ this.factT -= dt; if(this.factT <= 0){ this.factT = 0; this.el.fact.classList.remove('on'); } }
  }

  /* ---------- drawing ---------- */
  draw(time){
    const c = this.c, w = this.w, h = this.h, s = this.s;
    c.save();
    if(this.shake > 0) c.translate((Math.random() - 0.5) * 12 * this.shake, (Math.random() - 0.5) * 12 * this.shake);
    c.drawImage(this.bg, 0, 0, w, h);
    if(this.life) this.life.drawSky(c, time);
    this.drawShield(time);
    this.drawLauncher(time);
    if(this.life) this.life.drawPeople(c, time);
    // smoke behind everything that moves
    for(const p of (this.parts || [])) if(p.kind === 'smoke'){ c.fillStyle = `rgba(${p.col},${0.45 * (1 - p.t / p.life)})`; c.beginPath(); c.arc(p.x, p.y, p.sz, 0, 7); c.fill(); }
    // missiles
    for(const m of (this.missiles || [])){
      c.save(); c.translate(m.x, m.y); c.rotate((m.ang || -Math.PI / 2) + Math.PI / 2);
      const fl = (12 + Math.random() * 8) * s;
      const g = c.createRadialGradient(0, 8 * s, 0, 0, 8 * s, fl);
      g.addColorStop(0, 'rgba(255,240,200,.95)'); g.addColorStop(0.4, 'rgba(255,140,60,.7)'); g.addColorStop(1, 'rgba(255,90,40,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 8 * s, fl, 0, 7); c.fill();
      c.fillStyle = m.dud ? '#AAB4C8' : '#F4F6FA'; c.beginPath(); c.moveTo(0, -13 * s); c.quadraticCurveTo(6 * s, -6 * s, 5 * s, 7 * s); c.lineTo(-5 * s, 7 * s); c.quadraticCurveTo(-6 * s, -6 * s, 0, -13 * s); c.fill();
      c.fillStyle = m.dud ? '#7A8499' : '#FF5A3C'; c.beginPath(); c.moveTo(0, -13 * s); c.quadraticCurveTo(3 * s, -10 * s, 3.5 * s, -6 * s); c.lineTo(-3.5 * s, -6 * s); c.quadraticCurveTo(-3 * s, -10 * s, 0, -13 * s); c.fill();
      c.fillStyle = '#5FD3FF'; c.fillRect(-7 * s, 3 * s, 3 * s, 5 * s); c.fillRect(4 * s, 3 * s, 3 * s, 5 * s);
      c.restore();
    }
    for(const r of (this.rocks || [])) this.drawRock(r, time);
    // explosion flashes, shock rings, chunks and sparks
    for(const f of (this.flashes || [])){
      const k = f.t / 0.35, g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * (0.6 + k));
      g.addColorStop(0, `rgba(255,255,230,${1 - k})`); g.addColorStop(0.4, `rgba(255,190,90,${0.8 * (1 - k)})`); g.addColorStop(1, 'rgba(255,120,60,0)');
      c.fillStyle = g; c.beginPath(); c.arc(f.x, f.y, f.r * (0.6 + k), 0, 7); c.fill();
    }
    for(const g of (this.rings || [])){ c.strokeStyle = g.shield ? `rgba(95,211,255,${1 - g.t / 0.6})` : `rgba(255,230,160,${1 - g.t / 0.6})`; c.lineWidth = 4; c.beginPath(); c.arc(g.x, g.y, 10 + g.t * 160 * s, 0, 7); c.stroke(); }
    for(const p of (this.parts || [])) if(p.kind === 'chunk'){
      c.globalAlpha = 1 - p.t / p.life; c.fillStyle = p.col; c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.sz / 2, -p.sz / 2, p.sz, p.sz * 0.8); c.restore();
    }
    c.globalCompositeOperation = 'lighter';
    for(const p of (this.parts || [])) if(p.kind === 'spark'){ c.globalAlpha = 1 - p.t / p.life; c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.sz, 0, 7); c.fill(); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for(const f of (this.texts || [])){
      c.globalAlpha = Math.min(1, 2.2 - f.t * 1.7); c.font = `900 ${Math.round(26 * s)}px Nunito, sans-serif`;
      c.lineWidth = 5; c.strokeStyle = 'rgba(10,18,40,.8)'; c.strokeText(f.text, f.x, f.y - f.t * 50);
      c.fillStyle = f.col; c.fillText(f.text, f.x, f.y - f.t * 50);
    }
    c.globalAlpha = 1;
    if(this.flash > 0){ c.fillStyle = `rgba(255,120,80,${this.flash * 0.25})`; c.fillRect(0, 0, w, h); }
    // soft vignette pulls the eye to the middle
    const v = c.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.45, w / 2, h * 0.45, Math.max(w, h) * 0.8);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,20,.28)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
    if(this.state === 'count'){
      const n = Math.ceil(this.count - 0.2);
      c.font = `900 ${Math.round(110 * s)}px Nunito, sans-serif`; c.lineWidth = 8; c.strokeStyle = 'rgba(10,18,40,.7)';
      const label = n > 0 ? String(n) : 'GO!';
      c.strokeText(label, w / 2, h * 0.4); c.fillStyle = '#FFC94D'; c.fillText(label, w / 2, h * 0.4);
      const tip = this.level.tenKey ? 'Type the number with the number pad, then press Enter'
        : this.level.drill ? 'Number swarm! Type each number, then Enter' : '';
      if(tip){
        c.font = `800 ${Math.round(22 * s)}px Nunito, sans-serif`; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(10,18,40,.7)'; c.lineWidth = 5;
        c.strokeText(tip, w / 2, h * 0.4 + 80 * s); c.fillText(tip, w / 2, h * 0.4 + 80 * s);
      }
    }
    c.restore();
  }
  drawShield(time){
    const c = this.c, d = this.dome, pw = (this.shield ?? SHIELD_MAX) / SHIELD_MAX;
    if(pw <= 0) return;
    c.save();
    c.beginPath(); c.ellipse(d.cx, d.cy, d.rx, d.ry, 0, Math.PI, 0); c.closePath();
    const g = c.createRadialGradient(d.cx, d.cy, d.ry * 0.2, d.cx, d.cy, d.rx);
    const a = (0.1 + 0.12 * pw) * (1 + 0.15 * Math.sin(time * 2));
    g.addColorStop(0, 'rgba(95,211,255,0)'); g.addColorStop(0.75, `rgba(95,211,255,${a * 0.35})`); g.addColorStop(1, `rgba(140,230,255,${a})`);
    c.fillStyle = g; c.fill();
    c.beginPath(); c.ellipse(d.cx, d.cy, d.rx, d.ry, 0, Math.PI, 0);
    c.strokeStyle = `rgba(160,236,255,${0.35 + 0.45 * pw})`; c.lineWidth = 2 + 2 * pw; c.setLineDash(pw < 0.5 ? [10, 8] : []); c.stroke();
    // a glint that slides along the dome
    c.setLineDash([]); const t0 = Math.PI + ((time * 0.25) % 1) * Math.PI;
    c.beginPath(); c.ellipse(d.cx, d.cy, d.rx, d.ry, 0, t0, Math.min(2 * Math.PI, t0 + 0.12));
    c.strokeStyle = `rgba(255,255,255,${0.5 * pw})`; c.lineWidth = 4; c.stroke();
    c.restore();
  }
  drawLauncher(time){
    const c = this.c, x = this.w / 2, gy = this.groundY, s = this.s;
    // bunker
    c.fillStyle = '#2E3858'; c.beginPath(); c.moveTo(x - 52 * s, gy + 2); c.lineTo(x - 34 * s, gy - 20 * s); c.lineTo(x + 34 * s, gy - 20 * s); c.lineTo(x + 52 * s, gy + 2); c.fill();
    c.fillStyle = '#46527A'; c.fillRect(x - 34 * s, gy - 22 * s, 68 * s, 5 * s);
    for(let i = -2; i <= 2; i++){ const on = Math.floor(time * 2 + i) % 2 === 0; c.fillStyle = on ? '#7CF3B4' : '#2E5A48'; c.beginPath(); c.arc(x + i * 11 * s, gy - 9 * s, 2.4 * s, 0, 7); c.fill(); }
    // turret, turning toward the last target
    c.save(); c.translate(x, gy - 24 * s); c.rotate((this.aim ?? -Math.PI / 2) + Math.PI / 2);
    c.fillStyle = '#C9D2E3'; c.fillRect(-4.5 * s, -30 * s, 9 * s, 30 * s);
    c.fillStyle = '#FF7A45'; c.fillRect(-5.5 * s, -32 * s, 11 * s, 5 * s);
    c.restore();
    c.fillStyle = '#E8ECF5'; c.beginPath(); c.arc(x, gy - 22 * s, 11 * s, Math.PI, 0); c.fill();
    c.fillStyle = '#5FD3FF'; c.beginPath(); c.arc(x, gy - 24 * s, 4 * s, 0, 7); c.fill();
  }
  drawRock(r, time){
    const c = this.c, R = this.rockR;
    let x = r.x; if(r.shakeT > 0) x += Math.sin(time * 70) * 6 * (r.shakeT / 0.45);
    // fiery trail
    const g = c.createLinearGradient(x, r.y - R * 3.6, x, r.y);
    g.addColorStop(0, 'rgba(255,140,60,0)'); g.addColorStop(0.7, 'rgba(255,170,80,.45)'); g.addColorStop(1, 'rgba(255,230,160,.8)');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - R * 0.85, r.y); c.quadraticCurveTo(x - R * 0.2, r.y - R * 2.5, x, r.y - R * 4.2); c.quadraticCurveTo(x + R * 0.2, r.y - R * 2.5, x + R * 0.85, r.y); c.fill();
    // rock body: shaded so it looks round, with a hot glowing edge
    c.save(); c.translate(x, r.y); c.rotate(r.rot);
    c.beginPath();
    r.pts.forEach((k, i) => { const a = i / r.pts.length * Math.PI * 2, px = Math.cos(a) * R * k, py = Math.sin(a) * R * k; i ? c.lineTo(px, py) : c.moveTo(px, py); });
    c.closePath();
    const base = r.tint < 0.5 ? ['#B49A84', '#7E6A5C', '#3E3029'] : ['#A797A6', '#6E5F6E', '#352A35'];
    const rg = c.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R * 1.1);
    rg.addColorStop(0, base[0]); rg.addColorStop(0.55, base[1]); rg.addColorStop(1, base[2]);
    c.shadowColor = 'rgba(255,130,50,.85)'; c.shadowBlur = R * 0.5;
    c.fillStyle = rg; c.fill(); c.shadowBlur = 0;
    c.fillStyle = 'rgba(0,0,0,.22)'; [[0.35, -0.25, 0.2], [-0.35, 0.25, 0.15], [0.15, 0.45, 0.11], [-0.2, -0.45, 0.09]].forEach(([a, b, rr]) => { c.beginPath(); c.arc(a * R, b * R, rr * R, 0, 7); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.12)'; [[0.31, -0.29, 0.2], [-0.38, 0.21, 0.15]].forEach(([a, b, rr]) => { c.beginPath(); c.arc(a * R, b * R, rr * R, Math.PI * 1.1, Math.PI * 1.7); c.lineTo(a * R, b * R); c.fill(); });
    c.restore();
    // the puzzle label: a big readable pill on the rock
    const text = r.wrong >= 2 ? `${r.p.text} = ${r.p.answer}` : r.p.text;
    const fs = Math.round(Math.max(24, R * 0.78));
    c.font = `900 ${fs}px Nunito, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const tw = c.measureText(text).width + fs * 0.8, th = fs * 1.3;
    c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
    c.fillStyle = r.locked ? 'rgba(124,243,180,.97)' : r.wrong ? 'rgba(255,236,170,.98)' : 'rgba(255,255,255,.97)';
    c.beginPath(); (c.roundRect ? c.roundRect(x - tw / 2, r.y - th / 2, tw, th, th / 2) : c.rect(x - tw / 2, r.y - th / 2, tw, th)); c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.lineWidth = 3; c.strokeStyle = r.locked ? '#2E9E62' : 'rgba(20,30,60,.35)'; c.stroke();
    c.fillStyle = '#1B2540'; c.fillText(text, x, r.y + fs * 0.04);
    if(r.locked){ // target lock brackets
      c.strokeStyle = '#7CF3B4'; c.lineWidth = 3; const b = R * 1.35, k = R * 0.4;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => { c.beginPath(); c.moveTo(x + sx * b, r.y + sy * (b - k)); c.lineTo(x + sx * b, r.y + sy * b); c.lineTo(x + sx * (b - k), r.y + sy * b); c.stroke(); });
    }
  }

  /* ---------- end of a level ---------- */
  endLevel(won){
    this.state = 'menu'; MG.hush();
    this.padPlay.el.classList.remove('on');
    const L = this.level, d = this.d, B = L.id === 'training' ? null : blockOf(L), idx = B ? B.levels.indexOf(L) : -1;
    const starsWon = won ? (this.hits === 0 ? 3 : this.hits <= 2 ? 2 : 1) : 0;
    let newBlock = false;
    if(won && idx >= 0){
      d.best[L.id] = Math.max(d.best[L.id] || 0, starsWon);
      d[B.key] = Math.max(opened(d, B), Math.min(B.levels.length, idx + 2));
      d.stars = totalStars(d);
      newBlock = checkUnlocks(d);
    }
    if(L.id !== 'training' && !L.tenKey) d[this.speedKey(L)] = Math.round(this.speed * 100) / 100;
    this.ctx.log({ level: idx >= 0 ? idx + 1 : 'T', levelName: L.name, speed: Math.round(this.speed * 10) / 10, right: this.right, miss: this.missedFacts.length, result: won ? `saved ${'⭐'.repeat(starsWon)}` : 'shield ran out' });
    this.ctx.save();
    const facts = this.missedFacts.length ? `<p class="muted" style="margin-top:14px">Facts to remember:</p><div class="ssFacts">${this.missedFacts.map(p => `<span>${MG.esc(p.text)} = ${p.answer}</span>`).join('')}</div>` : '';
    const next = idx >= 0 && idx + 1 < B.levels.length ? B.levels[idx + 1] : null;
    if(won){
      MG.sound.chord([523, 659, 784, 1047, 1319], 0.12, 0.4);
      const finale = idx >= 0 && idx === B.levels.length - 1;
      const unsaved = LEVELS.filter(X => !d.best[X.id]).length;
      // block 2 waiting: offer it from any win in block 1 until its story has been seen
      const frontier = d.unlocked2 && !d.intro2Seen && B && B.n === 1;
      let finaleMsg = '';
      if(finale && B.n === 1) finaleMsg = `<p>You protected every town in Number Valley. Commander Hoot is giving you the Golden Wing badge! 🥇</p>`
        + (unsaved ? `<p class="muted">Save the other ${unsaved} town${unsaved > 1 ? 's' : ''} in Number Valley to open a new adventure out in space! 🔒🌌</p>` : '');
      if(finale && B.n === 2) finaleMsg = `<p>You broke the Grumbler's Heart into stardust! The whole sky is safe. Commander Hoot is giving you the Star Captain medal! 🌟🎖️</p>`;
      if(newBlock || frontier) finaleMsg += `<p><b>🌌 A new adventure is open: the Starlight Frontier!</b></p>`;
      this.overlay(`<div class="ssArt">${finale ? '🏆' : '🎉'}</div><h2>${MG.esc(L.name)} is safe!</h2>
        <div class="ssStars">${stars(starsWon)}</div>
        <p>You stopped ${this.right} of ${this.resolved} rocks.${this.hits === 0 ? ' Not a single one got through!' : ''}</p>
        ${finaleMsg}
        ${facts}
        <div class="ssBtns">${newBlock || frontier ? `<button class="ssBig" data-go="block" data-arg="2">To the Starlight Frontier! 🚀</button>`
            : next ? `<button class="ssBig" data-go="town" data-arg="${next.id}">Next: ${MG.esc(next.name)} ➜</button>` : ''}
          <button class="ssSoft" data-go="town" data-arg="${L.id}">Play again</button><button class="ssSoft" data-go="map">Towns</button></div>`);
      MG.say(`${L.name} is safe! ${starsWon} star${starsWon > 1 ? 's' : ''}.${newBlock || frontier ? ' A new adventure is open, the Starlight Frontier!' : next ? ' Next stop, ' + next.name + '.' : ''}`);
    } else {
      MG.sound.chord([392, 330, 262], 0.15, 0.4, 'sine');
      this.overlay(`<div class="ssArt">🛡️🔋</div><h2>The shield needs recharging</h2>
        <p>You stopped ${this.right} rocks. Commander Hoot says: every try makes your brain faster. Let's go again!</p>
        ${facts}
        <div class="ssBtns"><button class="ssBig" data-go="town" data-arg="${L.id}">Try again 💪</button><button class="ssSoft" data-go="map">Towns</button></div>`);
      MG.say('The shield needs recharging. Let\'s try again!');
    }
  }
}
})();
