/* =====================================================================
   MathGames platform
   - Players (each child has their own name, avatar and progress)
   - Saved progress in the browser (localStorage), plus portable profiles: an auto-updated save
     file (Chrome/Edge) and per-player profile files that load on another computer
   - Fact tracking shared by every game: which facts a player knows, which
     they miss, and how fast they answer (MG.facts)
   - Sound effects and read-aloud (MG.sound, MG.say)
   - A registry: each game calls MG.register({...}) from its own script

   A game definition looks like:
     MG.register({
       id: 'sky-shield', name: 'Sky Shield', icon: '☄️', skill: 'Multiplication facts',
       progress(player){ return 'Town 3 of 10'; },   // short line on the game card
       start(ctx){ ... }                               // ctx described in startGame()
     });
   ===================================================================== */
(function(){
'use strict';
const STORE_KEY = 'mathgames.v1';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const MG = window.MG = { games: [], $, esc };
MG.register = def => { MG.games.push(def); if(document.readyState !== 'loading' && P) renderHome(); };

/* ---------------- Storage ---------------- */
function blankStore(){ return { version: 1, players: [], lastPlayer: null, deleted: {} }; }
function normalizePlayer(p){
  p.facts = p.facts || {};
  p.games = p.games || {};
  p.history = p.history || [];
  p.settings = Object.assign({ sound: true, voice: true }, p.settings || {});
  return p;
}
function loadStore(){
  try{
    const s = JSON.parse(localStorage.getItem(STORE_KEY));
    if(s && Array.isArray(s.players)){ s.players.forEach(normalizePlayer); return s; }
  }catch(e){}
  return blankStore();
}
let store = loadStore();
let P = null;                       // current player
function persistLocal(){ try{ localStorage.setItem(STORE_KEY, JSON.stringify(store)); }catch(e){} }
MG.save = () => {
  const now = Date.now(); store.savedAt = now;
  if(P) P.updated = now;                       // the newest copy of a player wins when profiles are merged
  persistLocal(); scheduleFileWrite();
};
MG.player = () => P;
MG.gameData = (player, gameId, defaults) => {
  if(!player.games[gameId]) player.games[gameId] = JSON.parse(JSON.stringify(defaults || {}));
  return player.games[gameId];
};

/* ---------------- Sound + voice ---------------- */
let actx = null;
function ac(){
  if(!actx){ try{ actx = new (window.AudioContext || window.webkitAudioContext)(); }catch(e){ return null; } }
  if(actx.state === 'suspended') actx.resume();
  return actx;
}
MG.sound = {
  tone(freq, dur = 0.2, type = 'sine', vol = 0.12, slideTo){
    if(P && !P.settings.sound) return;
    const a = ac(); if(!a) return;
    const o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if(slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur = 0.4, vol = 0.18, lowpass = 900){
    if(P && !P.settings.sound) return;
    const a = ac(); if(!a) return;
    const n = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
    for(let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = buf; f.type = 'lowpass'; f.frequency.value = lowpass; g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(a.destination); src.start();
  },
  chord(freqs, gap = 0.09, dur = 0.3, type = 'triangle', vol = 0.1){
    freqs.forEach((f, i) => setTimeout(() => MG.sound.tone(f, dur, type, vol), i * gap * 1000));
  }
};
let voice = null;
function pickVoice(){
  try{
    // American English voices first, so the story isn't read with a British accent
    const vs = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
    const us = vs.filter(v => /^en[-_]US/i.test(v.lang));
    voice = us.find(v => /natural|google us|samantha|aria|jenny/i.test(v.name)) || us[0]
      || vs.find(v => /google us|samantha|aria|jenny/i.test(v.name)) || vs[0] || null;
  }catch(e){}
}
try{ pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }catch(e){}
MG.say = (text, opts = {}) => new Promise(res => {
  if(!P || !P.settings.voice || !window.speechSynthesis){ res(); return; }
  try{
    if(!opts.queue) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if(voice) u.voice = voice;
    u.lang = voice ? voice.lang : 'en-US';
    u.rate = opts.rate || 0.95; u.pitch = 1.05;
    let done = false; const fin = () => { if(!done){ done = true; res(); } };
    u.onend = fin; u.onerror = fin;
    setTimeout(fin, 1500 + text.length * 90);   // never hang if the browser drops the event
    speechSynthesis.speak(u);
  }catch(e){ res(); }
});
MG.hush = () => { try{ speechSynthesis.cancel(); }catch(e){} };

/* ---------------- Fact tracking ----------------
   A "fact" is a problem with a stable key, e.g. multiplication 3×7 and 7×3
   share the key "m3x7"; addition "a4+9"; division "d56/8".
   Each player keeps per-fact stats:
     seen, right, miss, streak (right in a row), times (last 5 answer times, ms), last (timestamp)
   Strength 0..4 is what grown-ups see in the grid and what the picker uses:
     0 new, 1 needs practice (missed recently), 2 learning, 3 knows it, 4 knows it fast   */
const FAST_MS = 4000;
const facts = MG.facts = {
  stat(player, key){ return player.facts[key]; },
  strength(st){
    if(!st || !st.seen) return 0;
    if(st.streak === 0) return 1;
    if(st.streak < 3) return 2;
    const t = (st.times || []).slice(-3);
    const fast = t.length >= 3 && t.every(x => x <= FAST_MS);
    return fast ? 4 : 3;
  },
  record(player, key, correct, ms){
    const st = player.facts[key] || (player.facts[key] = { seen: 0, right: 0, miss: 0, streak: 0, times: [] });
    st.seen++; st.last = Date.now();
    if(correct){ st.right++; st.streak++; if(ms != null){ st.times.push(Math.round(ms)); if(st.times.length > 5) st.times.shift(); } }
    else { st.miss++; st.streak = 0; }
  },
  /* Facts this player finds hardest: missed recently, or missed a lot. */
  tricky(player, prefix, limit = 12){
    return Object.entries(player.facts)
      .filter(([k, st]) => (!prefix || k.startsWith(prefix)) && st.miss > 0 && facts.strength(st) <= 2)
      .sort((a, b) => (b[1].miss - b[1].right * 0.5) - (a[1].miss - a[1].right * 0.5))
      .slice(0, limit).map(([k]) => k);
  },
  /* A practice session over a pool of problems.
     pool: array of problems {key, text, answer, say}.  Problems without a key are not tracked.
     next(avoidAnswers) picks the next problem: facts missed in this session come back after a
     couple of rocks (and once more a bit later); otherwise facts are weighted by strength, so
     weak and new facts show up more than ones already known fast. */
  session(player, pool){
    const review = [];            // {p, wait}
    const recent = [];            // last few keys, to avoid repeats
    const missed = new Set();     // keys missed this session
    const confirmed = {};         // key -> correct answers since being missed
    const weightOf = p => {
      const sw = p.key ? [3, 6, 3.5, 1.2, 0.5][facts.strength(player.facts[p.key])] : 1;
      return (p.w || 1) * sw;      // p.w: the level's mix weight (e.g. new table vs review)
    };
    function next(avoid){
      avoid = avoid || new Set();
      review.forEach(r => r.wait--);
      const ri = review.findIndex(r => r.wait <= 0 && !avoid.has(r.p.answer));
      if(ri >= 0){ const r = review.splice(ri, 1)[0]; note(r.p); return flip(r.p); }
      let cands = pool.filter(p => !avoid.has(p.answer) && !recent.includes(p.key || p.text));
      if(!cands.length) cands = pool.filter(p => !avoid.has(p.answer));
      if(!cands.length) cands = pool;
      let total = 0; const w = cands.map(p => (total += weightOf(p)));
      const x = Math.random() * total;
      const p = cands[w.findIndex(v => v >= x)] || cands[0];
      note(p); return flip(p);
    }
    function note(p){ recent.push(p.key || p.text); if(recent.length > Math.min(4, Math.floor(pool.length / 2))) recent.shift(); }
    // multiplication facts are practiced in both orders
    function flip(p){ return (p.flip && Math.random() < 0.5) ? p.flip : p; }
    function result(p, correct, ms){
      if(p.key) facts.record(player, p.key, correct, ms);
      if(!p.key) return;
      if(!correct){
        missed.add(p.key); confirmed[p.key] = 0;
        if(!review.some(r => r.p.key === p.key)) review.push({ p, wait: 2 });
      } else if(missed.has(p.key)){
        confirmed[p.key]++;
        if(confirmed[p.key] === 1) review.push({ p, wait: 5 });   // one more spaced check
      }
    }
    return { next, result, missed };
  }
};

/* ---------------- Screens ---------------- */
function show(id){ document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === id)); window.scrollTo(0, 0); }
MG.show = show;

const AVATARS = ['🚀','🦊','🐯','🐼','🦖','🐙','🦉','🤖','👾','🐸','🦁','🐲','⚽','🛸','🐬','🦄'];
const COLORS = ['#5FD3FF','#FFC94D','#FF8A6B','#6EE7A0','#B794FF','#FF7EB6'];

function renderPlayers(){
  const list = $('playerList'); list.innerHTML = '';
  store.players.forEach(p => {
    const b = document.createElement('button'); b.className = 'pcard';
    b.innerHTML = `<div class="av" style="background:${esc(p.color)}">${esc(p.avatar)}</div><div class="pn">${esc(p.name)}</div>`;
    b.addEventListener('click', () => choosePlayer(p.id));
    list.appendChild(b);
  });
  const add = document.createElement('button'); add.className = 'pcard add';
  add.innerHTML = `<div class="av">＋</div><div class="pn">New player</div>`;
  add.addEventListener('click', () => openEditor(null));
  list.appendChild(add);
  // moving to a new computer: bring a player in from a profile or save file
  const load = document.createElement('button'); load.className = 'pcard add';
  load.innerHTML = `<div class="av">📂</div><div class="pn">Load a player</div>`;
  load.title = 'Load a player profile or save file from another computer';
  load.addEventListener('click', () => (FS_OK && !store.players.length) ? openSaveFile() : $('loadFile').click());
  list.appendChild(load);
  if(fileState === 'needs-permission' && fileHandle){
    const rc = document.createElement('button'); rc.className = 'pcard add';
    rc.innerHTML = `<div class="av">💾</div><div class="pn">Reconnect save</div>`;
    rc.title = 'Tap to keep saving to ' + fileHandle.name;
    rc.addEventListener('click', reconnectFile);
    list.appendChild(rc);
  }
}
function choosePlayer(id){
  P = store.players.find(p => p.id === id); if(!P) return;
  store.lastPlayer = id; MG.save(); ac();
  renderHome(); show('home');
}
function toPlayers(){ MG.hush(); P = null; renderPlayers(); show('players'); }
MG.toPlayers = toPlayers;

/* player editor */
let editing = null;
function openEditor(id){
  const p = id ? store.players.find(x => x.id === id) : null;
  editing = { id, name: p ? p.name : '', avatar: p ? p.avatar : AVATARS[0], color: p ? p.color : COLORS[0] };
  $('edName').value = editing.name;
  $('edTitle').textContent = p ? 'Edit player' : 'New player';
  $('edDelete').style.display = p ? '' : 'none';
  $('edDelete').dataset.armed = ''; $('edDelete').textContent = 'Delete player';
  renderEditor(); $('editor').classList.add('on');
  setTimeout(() => $('edName').focus(), 50);
}
function renderEditor(){
  $('edAvatars').innerHTML = AVATARS.map(a => `<button data-a="${a}" class="${a === editing.avatar ? 'on' : ''}">${a}</button>`).join('');
  $('edColors').innerHTML = COLORS.map(c => `<button data-c="${c}" style="background:${c}" class="${c === editing.color ? 'on' : ''}" aria-label="color"></button>`).join('');
}
function saveEditor(){
  const name = $('edName').value.trim() || 'Player';
  if(editing.id){
    const p = store.players.find(x => x.id === editing.id);
    Object.assign(p, { name, avatar: editing.avatar, color: editing.color });
  } else {
    const p = normalizePlayer({ id: 'p' + Date.now().toString(36), name, avatar: editing.avatar, color: editing.color, created: Date.now() });
    store.players.push(p);
  }
  MG.save(); $('editor').classList.remove('on');
  if(P) renderHome(); else renderPlayers();
}

/* ---------------- Home ---------------- */
function renderHome(){
  if(!P) return;
  $('whoAv').textContent = P.avatar; $('whoAv').style.background = P.color; $('whoName').textContent = P.name; $('homeTitle').textContent = `Hi, ${P.name}! Pick a game`;
  $('starCount').textContent = Object.values(P.games).reduce((n, g) => n + (g.stars || 0), 0);
  const wrap = $('gameCards'); wrap.innerHTML = '';
  MG.games.forEach(g => {
    const b = document.createElement('button'); b.className = 'gcard';
    let pr = ''; try{ pr = g.progress ? g.progress(P) : ''; }catch(e){}
    b.innerHTML = `<div class="pic">${g.icon}</div><div class="nm">${esc(g.name)}</div><div class="sk">${esc(g.skill)}</div>${pr ? `<div class="pr">${esc(pr)}</div>` : ''}`;
    b.addEventListener('click', () => startGame(g.id));
    wrap.appendChild(b);
  });
  const soon = document.createElement('div'); soon.className = 'gcard soon';
  soon.innerHTML = `<div class="pic">🧩</div><div class="nm">More games soon</div><div class="sk">New math games will show up here</div>`;
  wrap.appendChild(soon);
}

/* ---------------- Running a game ----------------
   ctx passed to game.start():
     root      element the game draws into (fills the screen)
     player    the current player object (read/write; call ctx.save() after changes)
     data      this game's saved data for this player (MG.gameData)
     save()    persist everything
     exit()    go back to the hub
     log(entry) add a session to the player's history {level, right, miss, ...}       */
let running = null;
function startGame(id){
  const g = MG.games.find(x => x.id === id); if(!g) return;
  ac();
  const root = $('gameRoot'); root.innerHTML = '';
  show('gameScreen');
  const ctx = {
    root, player: P, data: MG.gameData(P, g.id, g.defaults), save: MG.save,
    exit(){ if(running && running.stop) running.stop(); running = null; MG.hush(); root.innerHTML = ''; renderHome(); show('home'); },
    log(entry){ P.history.unshift(Object.assign({ d: Date.now(), g: g.id }, entry)); if(P.history.length > 300) P.history.length = 300; MG.save(); }
  };
  running = g.start(ctx) || {};
  MG.running = running;            // handy for testing from the console
}

/* ---------------- Grown-ups panel ---------------- */
function holdToOpen(btn, fn){
  let timer = null;
  const stop = () => { clearTimeout(timer); btn.classList.remove('holding'); };
  btn.addEventListener('pointerdown', e => { e.preventDefault(); btn.classList.add('holding'); timer = setTimeout(() => { stop(); fn(); }, 1300); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, stop));
  btn.addEventListener('keydown', e => { if(e.key === 'Enter') fn(); });
}
const STRENGTH_NAMES = ['Not seen yet', 'Needs practice', 'Learning', 'Knows it', 'Knows it fast'];
function factLabel(key){
  const m = /^([mad])(\d+)[x+/](\d+)$/.exec(key); if(!m) return key;
  return m[1] === 'm' ? `${m[2]} × ${m[3]}` : m[1] === 'a' ? `${m[2]} + ${m[3]}` : `${m[2]} ÷ ${m[3]}`;
}
MG.factLabel = factLabel;
function renderPanel(){
  $('gpName').textContent = P.name;
  $('profileBtn').textContent = `Download ${P.name}'s profile`;
  renderSaveBox();
  // multiplication grid 1..9 x 1..9
  let h = '<div class="hd">×</div>';
  for(let b = 1; b <= 9; b++) h += `<div class="hd">${b}</div>`;
  for(let a = 1; a <= 9; a++){
    h += `<div class="hd">${a}</div>`;
    for(let b = 1; b <= 9; b++){
      const key = `m${Math.min(a, b)}x${Math.max(a, b)}`, st = P.facts[key], s = facts.strength(st);
      const tip = `${a} × ${b} = ${a * b} · ${STRENGTH_NAMES[s]}${st ? ` · right ${st.right}, missed ${st.miss}` : ''}`;
      h += `<div class="s${s}" title="${tip}">${a * b}</div>`;
    }
  }
  $('factGrid').innerHTML = h;
  $('factLegend').innerHTML = STRENGTH_NAMES.map((n, i) => `<span><i class="s${i}" style="background:${['#EEF2FA','#FFD1C4','#FFE9A8','#C9F0D6','#6FD39A'][i]}"></i>${n}</span>`).join('');
  const tricky = facts.tricky(P, null, 16);
  $('trickyList').innerHTML = tricky.length ? tricky.map(k => `<span>${esc(factLabel(k))}</span>`).join('') : '<p class="muted">No tricky facts yet. Facts that get missed show up here.</p>';
  const others = Object.entries(P.facts).filter(([k]) => !k.startsWith('m'));
  const add = others.filter(([k]) => k[0] === 'a'), div = others.filter(([k]) => k[0] === 'd');
  const sum = arr => { const s = arr.map(([, st]) => facts.strength(st)); return arr.length ? `${s.filter(x => x >= 3).length} of ${arr.length} known` : 'not started'; };
  $('otherFacts').textContent = `Addition: ${sum(add)}. Division: ${sum(div)}.`;
  // game sections
  let gh = '';
  MG.games.forEach(g => { if(g.panel) try{ gh += g.panel(P, MG.gameData(P, g.id, g.defaults)) || ''; }catch(e){} });
  $('gamePanels').innerHTML = gh;
  if(!P.history.length) $('histTable').innerHTML = '<tr><td class="muted">No games played yet.</td></tr>';
  else {
    let r = '<tr><th>When</th><th>Game</th><th>Level</th><th>Right</th><th>Missed</th><th>Result</th></tr>';
    P.history.slice(0, 15).forEach(x => {
      const d = new Date(x.d), gname = (MG.games.find(g => g.id === x.g) || {}).name || x.g;
      r += `<tr><td>${d.toLocaleDateString(undefined, {month: 'short', day: 'numeric'})} ${d.toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'})}</td><td>${esc(gname)}</td><td>${esc(x.levelName || x.level || '')}</td><td>${x.right ?? ''}</td><td>${x.miss ?? ''}</td><td>${esc(x.result || '')}</td></tr>`;
    });
    $('histTable').innerHTML = r;
  }
  $('setSound').checked = !!P.settings.sound;
  $('setVoice').checked = !!P.settings.voice;
  const rb = $('resetBtn'); rb.dataset.armed = ''; rb.textContent = "Reset this player's progress";
  const db = $('deletePlayerBtn'); db.dataset.armed = ''; db.textContent = 'Delete this player';
}
function openPanel(){ if(!P) return; renderPanel(); $('panel').classList.add('on'); }
MG.openPanel = openPanel;

/* =====================================================================
   PORTABLE PROFILES
   Progress always lives in this browser (localStorage). To carry it to
   another computer there are two ways:
   1. A save file (Chrome and Edge): the game keeps a .json file up to
      date by itself. Put it in a OneDrive / Google Drive / Dropbox folder
      and every computer that opens that file shares the same players.
   2. Profile files (any browser): download one player's profile (or all
      players) and load it on the other computer.
   Loading never wipes anything: players are matched by id and the copy
   that was played most recently wins. Players only on one side are kept.
   ===================================================================== */
const FS_OK = typeof window.showSaveFilePicker === 'function' && typeof window.showOpenFilePicker === 'function';
const FILE_TYPES = [{ description: 'Math Games save file', accept: { 'application/json': ['.json'] } }];
let fileHandle = null, fileState = 'none', fileTimer = null, fileErr = '';   // none | connected | needs-permission | error

function idb(){
  return new Promise((res, rej) => {
    const rq = indexedDB.open('mathgames', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('meta');
    rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error);
  });
}
async function metaGet(k){ const db = await idb(); return new Promise((res, rej) => { const rq = db.transaction('meta').objectStore('meta').get(k); rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error); }); }
async function metaPut(k, v){ const db = await idb(); return new Promise((res, rej) => { const tx = db.transaction('meta', 'readwrite'); v === undefined ? tx.objectStore('meta').delete(k) : tx.objectStore('meta').put(v, k); tx.oncomplete = res; tx.onerror = () => rej(tx.error); }); }

/* merge players from a save file, a backup, or a single-player profile */
function mergeIncoming(data){
  let incoming;
  if(data && data.kind === 'mathgames-player' && data.player) incoming = [data.player];
  else if(data && Array.isArray(data.players)) incoming = data.players;
  else throw new Error('this is not a Math Games file');
  store.deleted = Object.assign({}, data.deleted || {}, store.deleted || {});
  const out = { added: [], newer: [], same: [] };
  incoming.forEach(raw => {
    const q = normalizePlayer(JSON.parse(JSON.stringify(raw)));
    if(!q.id) return;
    const del = store.deleted[q.id];
    if(del && del >= (q.updated || 0)) return;          // deleted here after that copy was saved
    const i = store.players.findIndex(p => p.id === q.id);
    if(i < 0){ store.players.push(q); out.added.push(q.name); }
    else if((q.updated || 0) > (store.players[i].updated || 0)){ store.players[i] = q; out.newer.push(q.name); if(P && P.id === q.id) P = q; }
    else out.same.push(q.name);
  });
  store.players = store.players.filter(p => !(store.deleted[p.id] >= (p.updated || 0)));
  persistLocal();
  return out;
}
function mergeSummary(m){
  const parts = [];
  if(m.added.length) parts.push(`added ${m.added.join(', ')}`);
  if(m.newer.length) parts.push(`updated ${m.newer.join(', ')} with newer progress`);
  if(m.same.length) parts.push(`${m.same.join(', ')} already up to date here`);
  return parts.length ? parts.join('; ') + '.' : 'No players in that file.';
}
function afterMerge(){
  if(P){ const again = store.players.find(p => p.id === P.id); if(again){ P = again; renderHome(); } else toPlayers(); }
  else renderPlayers();
  if($('panel').classList.contains('on') && P) renderPanel();
  renderSaveBox();
}

/* ---- save file ---- */
function scheduleFileWrite(){
  if(fileState !== 'connected') return;
  clearTimeout(fileTimer); fileTimer = setTimeout(writeFile, 800);
}
async function writeFile(){
  if(!fileHandle || fileState !== 'connected') return;
  try{
    const w = await fileHandle.createWritable();
    await w.write(JSON.stringify(store, null, 1)); await w.close();
    store.fileSavedAt = Date.now(); renderSaveBox();
  }catch(e){ fileState = 'needs-permission'; fileErr = e.message; renderSaveBox(); }
}
async function syncWithFile(){
  try{
    const f = await fileHandle.getFile(), text = await f.text();
    let msg = '';
    if(text.trim()){ msg = mergeSummary(mergeIncoming(JSON.parse(text))); }
    fileState = 'connected'; await writeFile(); afterMerge();
    return msg;
  }catch(e){ fileState = 'error'; fileErr = e.message; renderSaveBox(); return ''; }
}
async function useHandle(h, isNew){
  fileHandle = h; await metaPut('saveFile', h).catch(() => {});
  fileState = 'connected';
  if(isNew){ await writeFile(); saveMsg(`Saving to ${h.name}. Open this same file on another computer to bring the players there.`); }
  else saveMsg(`Using ${h.name}: ` + (await syncWithFile() || 'connected.'));
  renderSaveBox(); renderPlayers();
}
async function createSaveFile(){
  try{ await useHandle(await window.showSaveFilePicker({ suggestedName: 'mathgames-save.json', types: FILE_TYPES }), true); }
  catch(e){ if(e.name !== 'AbortError') saveMsg('Could not create the file: ' + e.message, true); }
}
async function openSaveFile(){
  try{
    const [h] = await window.showOpenFilePicker({ types: FILE_TYPES });
    // a single player's profile file is loaded, not used as the save file
    const text = await (await h.getFile()).text();
    let data = null; try{ data = JSON.parse(text); }catch(e){}
    if(data && data.kind === 'mathgames-player'){ const m = mergeIncoming(data); scheduleFileWrite(); saveMsg('Loaded: ' + mergeSummary(m)); afterMerge(); return; }
    if(await h.requestPermission({ mode: 'readwrite' }) !== 'granted') throw new Error('permission to save was not given');
    await useHandle(h, false);
  }catch(e){ if(e.name !== 'AbortError') saveMsg('Could not use that file: ' + e.message, true); }
}
async function reconnectFile(){
  if(!fileHandle) return;
  try{
    if(await fileHandle.requestPermission({ mode: 'readwrite' }) !== 'granted') return;
    fileState = 'connected'; await syncWithFile(); renderPlayers();
  }catch(e){ fileState = 'error'; fileErr = e.message; renderSaveBox(); }
}
async function forgetFile(){ fileHandle = null; fileState = 'none'; await metaPut('saveFile', undefined).catch(() => {}); renderSaveBox(); renderPlayers(); saveMsg('This computer stopped using the save file. Progress is still saved in this browser.'); }
async function initSaveFile(){
  if(!FS_OK) return;
  try{
    const h = await metaGet('saveFile'); if(!h) return;
    fileHandle = h;
    const perm = await h.queryPermission({ mode: 'readwrite' });
    if(perm === 'granted'){ fileState = 'connected'; await syncWithFile(); }
    else fileState = 'needs-permission';
  }catch(e){ fileState = 'error'; fileErr = e.message; }
  renderSaveBox(); if(!P) renderPlayers();
}
// coming back to the game (e.g. after playing on another computer that shares the file): pick up changes
window.addEventListener('focus', () => { if(fileState === 'connected' && !document.querySelector('#gameScreen.on')) syncWithFile(); });

/* ---- profile files ---- */
function download(name, data){
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const safeName = s => String(s).replace(/[^A-Za-z0-9_-]+/g, '') || 'player';
function downloadProfile(){ if(P) download(`${safeName(P.name)}.mathgames-player.json`, { kind: 'mathgames-player', version: 1, exported: Date.now(), player: P }); }
function downloadBackup(){ download(`mathgames-backup-${new Date().toISOString().slice(0, 10)}.json`, store); }
function loadProfileFile(file){
  const r = new FileReader();
  r.onload = () => {
    try{ const m = mergeIncoming(JSON.parse(r.result)); scheduleFileWrite(); saveMsg('Loaded: ' + mergeSummary(m)); afterMerge(); }
    catch(e){ saveMsg('That file could not be loaded: ' + e.message, true); }
  };
  r.readAsText(file);
}

/* ---- the "Saving and moving" box (grown-ups panel) ---- */
function saveMsg(text, bad){ const m = $('backupMsg'); if(m){ m.textContent = text; m.style.color = bad ? '#8A2E1A' : '#2E6B3A'; } if(!P || !$('panel').classList.contains('on')) toast(text, bad); }
function toast(text, bad){
  const t = $('toast'); t.textContent = text; t.className = 'toast on' + (bad ? ' bad' : '');
  clearTimeout(toast.timer); toast.timer = setTimeout(() => t.className = 'toast', 6000);
}
function renderSaveBox(){
  const box = $('fileBox'); if(!box) return;
  if(!FS_OK){ box.innerHTML = `<p class="muted">Automatic save files work in Chrome and Edge. In this browser, use the profile download below to move players.</p>`; return; }
  const when = store.fileSavedAt ? new Date(store.fileSavedAt).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '';
  let status, btns;
  if(fileState === 'connected'){ status = `✅ Saving automatically to <b>${esc(fileHandle.name)}</b>${when ? `, last saved ${when}` : ''}.`; btns = `<button class="btn" data-file="forget">Stop using this file</button>`; }
  else if(fileState === 'needs-permission'){ status = `⏸ Save file <b>${esc(fileHandle.name)}</b> needs a tap to reconnect.`; btns = `<button class="btn primary" data-file="reconnect">Reconnect</button><button class="btn" data-file="forget">Stop using it</button>`; }
  else if(fileState === 'error'){ status = `⚠️ The save file could not be read (${esc(fileErr)}).`; btns = `<button class="btn" data-file="open">Choose the save file again…</button><button class="btn" data-file="forget">Stop using it</button>`; }
  else { status = 'No save file yet. Progress is only in this browser.'; btns = `<button class="btn primary" data-file="create">Create a save file…</button><button class="btn" data-file="open">Use an existing save file…</button>`; }
  box.innerHTML = `<p>${status}</p><div class="btnRow">${btns}</div>`;
}

/* ---------------- Wire up ---------------- */
document.addEventListener('DOMContentLoaded', () => {
  $('edAvatars').addEventListener('click', e => { const b = e.target.closest('button'); if(b){ editing.avatar = b.dataset.a; renderEditor(); } });
  $('edColors').addEventListener('click', e => { const b = e.target.closest('button'); if(b){ editing.color = b.dataset.c; renderEditor(); } });
  $('edSave').addEventListener('click', saveEditor);
  $('edName').addEventListener('keydown', e => { if(e.key === 'Enter') saveEditor(); });
  $('edCancel').addEventListener('click', () => $('editor').classList.remove('on'));
  // deleting a player: tap once to arm, tap again to confirm
  function deletePlayer(id){
    store.deleted = store.deleted || {}; store.deleted[id] = Date.now();
    store.players = store.players.filter(p => p.id !== id); P = null; MG.save();
    $('editor').classList.remove('on'); $('panel').classList.remove('on'); toPlayers();
  }
  $('edDelete').addEventListener('click', e => {
    const b = e.currentTarget;
    if(!b.dataset.armed){ b.dataset.armed = '1'; b.textContent = 'Tap again to delete this player and all their progress'; return; }
    deletePlayer(editing.id);
  });
  $('deletePlayerBtn').addEventListener('click', e => {
    const b = e.currentTarget;
    if(!b.dataset.armed){ b.dataset.armed = '1'; b.textContent = `Tap again to delete ${P.name} and all their progress`; return; }
    deletePlayer(P.id);
  });
  $('whoBtn').addEventListener('click', toPlayers);
  holdToOpen($('holdBtn'), openPanel);
  // the grown-ups panel closes from either Close button, the Escape key, or a tap outside it
  const closePanel = () => { $('panel').classList.remove('on'); try{ renderHome(); }catch(e){ console.error(e); } };
  // one listener on the whole panel (capture phase), so nothing inside can swallow the Close click
  $('panel').addEventListener('click', e => {
    if(e.target === e.currentTarget || e.target.closest('[data-close-panel]')){ e.preventDefault(); e.stopPropagation(); closePanel(); }
  }, true);
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && $('panel').classList.contains('on') && !$('editor').classList.contains('on')) closePanel(); });
  $('editPlayer').addEventListener('click', () => openEditor(P.id));
  $('setSound').addEventListener('change', e => { P.settings.sound = e.target.checked; MG.save(); });
  $('setVoice').addEventListener('change', e => { P.settings.voice = e.target.checked; MG.save(); if(!e.target.checked) MG.hush(); });
  $('profileBtn').addEventListener('click', downloadProfile);
  $('backupBtn').addEventListener('click', downloadBackup);
  $('loadBtn').addEventListener('click', () => $('loadFile').click());
  $('loadFile').addEventListener('change', e => { if(e.target.files[0]) loadProfileFile(e.target.files[0]); e.target.value = ''; });
  $('fileBox').addEventListener('click', e => {
    const b = e.target.closest('[data-file]'); if(!b) return;
    ({ create: createSaveFile, open: openSaveFile, reconnect: reconnectFile, forget: forgetFile })[b.dataset.file]();
  });
  $('resetBtn').addEventListener('click', e => {
    const b = e.currentTarget;
    if(!b.dataset.armed){ b.dataset.armed = '1'; b.textContent = 'Tap again to erase all levels, stars and fact history'; return; }
    P.facts = {}; P.games = {}; P.history = []; MG.save(); renderPanel(); renderHome();
  });
  $('gamePanels').addEventListener('click', e => {
    const b = e.target.closest('[data-game-action]'); if(!b) return;
    const g = MG.games.find(x => x.id === b.dataset.game);
    if(g && g.panelAction){ g.panelAction(b.dataset.gameAction, P, MG.gameData(P, g.id, g.defaults), b.dataset.arg); MG.save(); renderPanel(); }
  });

  renderPlayers();
  // one player: go straight to their home screen
  if(store.players.length === 1) choosePlayer(store.players[0].id);
  initSaveFile();
});
})();
