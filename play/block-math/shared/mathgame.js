/* MathGame shared library: curriculum, fact picking, and progress sync with the hub.
   Include in each game with: <script src="../shared/mathgame.js"></script>
   Owned by the hub thread. Do not fork; ask the hub thread for changes. */
(function () {
  'use strict';
  var VERSION = 3;
  // A level counts as passed only when this share of its facts were right on the FIRST try (v3, 2026-12-10).
  var PASS = 0.8;

  // ---- Curriculum: Math-U-See Alpha order. One path of fact families; each family has an
  // addition level and a subtraction level (kept separate), then a mixed review of everything so far.
  // Families: 0, 1, 2, 9, 8, doubles, making 10, making 9, extras, then 7, 6, 5, 3, 4.
  var FAMILIES = [
    { key: '0', name: 'Zeros', n: 0, block: 0 }, { key: '1', name: 'Ones', n: 1, block: 1 },
    { key: '2', name: 'Twos', n: 2, block: 2 }, { key: '9', name: 'Nines', n: 9, block: 9 },
    { key: '8', name: 'Eights', n: 8, block: 8 },
    { key: 'dbl', name: 'Doubles', n: null, block: 6, addName: 'Doubles', subName: 'Take away half' },
    { key: 'm10', name: 'Making 10', n: null, block: 10, addName: 'Make 10', subName: 'Take from 10' },
    { key: 'm9', name: 'Making 9', n: null, block: 9, addName: 'Make 9', subName: 'Take from 9' },
    { key: 'x', name: 'Extra facts', n: null, block: 7, addName: 'Extra facts', subName: 'Extra take-aways' },
    { key: '7', name: 'Sevens', n: 7, block: 7 }, { key: '6', name: 'Sixes', n: 6, block: 6 },
    { key: '5', name: 'Fives', n: 5, block: 5 }, { key: '3', name: 'Threes', n: 3, block: 3 },
    { key: '4', name: 'Fours', n: 4, block: 4 }];
  // Short labels for the non-number families are an example fact from the family.
  var SHORT = { dbl: ['4+4', '8\u22124'], m10: ['7+3', '10\u22123'], m9: ['6+3', '9\u22123'], x: ['3+5', '8\u22125'] };
  var LEVELS = [];
  FAMILIES.forEach(function (F, i) {
    F.index = i;
    var num = F.n !== null;
    LEVELS.push({ id: 'add' + F.key, kind: 'add', fam: i, family: F, n: F.n, block: F.block,
      label: num ? '+' + F.n : SHORT[F.key][0], name: num ? 'Plus ' + F.n : F.addName });
    LEVELS.push({ id: 'sub' + F.key, kind: 'sub', fam: i, family: F, n: F.n, block: F.block,
      label: num ? '\u2212' + F.n : SHORT[F.key][1], name: num ? 'Minus ' + F.n : F.subName });
    if (i >= 1) LEVELS.push({ id: 'rev' + F.key, kind: 'rev', fam: i, family: F, n: F.n, block: F.block,
      label: 'Mix', name: 'Review through ' + F.name });
  });
  var BY_ID = {};
  LEVELS.forEach(function (l, i) { l.index = i; BY_ID[l.id] = l; });

  function fact(a, op, b) {
    var ans = op === '+' ? a + b : a - b;
    return { a: a, b: b, op: op, ans: ans, key: a + op + b };
  }
  function famFacts(F, kind, add) {
    var a, N = F.n;
    if (N !== null) {
      if (kind === 'add') for (a = 0; a <= 9; a++) { add(fact(a, '+', N)); add(fact(N, '+', a)); }
      else for (a = 0; a <= 9; a++) add(fact(a + N, '-', N));
    } else if (F.key === 'dbl') {
      for (a = 0; a <= 9; a++) add(kind === 'add' ? fact(a, '+', a) : fact(a + a, '-', a));
    } else if (F.key === 'm10' || F.key === 'm9') {
      var T = F.key === 'm10' ? 10 : 9;
      for (a = 0; a <= T; a++) add(kind === 'add' ? fact(a, '+', T - a) : fact(T, '-', a));
    } else if (F.key === 'x') {
      if (kind === 'add') [[3, 5], [5, 3], [4, 7], [7, 4], [5, 7], [7, 5]].forEach(function (p) { add(fact(p[0], '+', p[1])); });
      else [[7, 4], [7, 3], [8, 5], [8, 3], [11, 4], [11, 7], [12, 5], [12, 7]].forEach(function (p) { add(fact(p[0], '-', p[1])); });
    }
  }
  // All facts in a level: {a, b, op, ans, key}. Answers 0..18; addends 0..10.
  function facts(levelId) {
    var L = BY_ID[levelId]; if (!L) return [];
    var out = [], seen = {};
    function add(f) { if (!seen[f.key]) { seen[f.key] = 1; out.push(f); } }
    if (L.kind === 'rev') for (var k = 0; k <= L.fam; k++) { famFacts(FAMILIES[k], 'add', add); famFacts(FAMILIES[k], 'sub', add); }
    else famFacts(L.family, L.kind, add);
    return out;
  }

  // ---- State
  var ctx = null, gameId = null, embedded = false, LS = 'mg-standalone-v2';
  function blank() { return { profile: { id: 'local', name: 'Player', buddy: 1 }, shared: false, levels: {}, mastery: {}, games: {} }; }
  function lsLoad() { try { return JSON.parse(localStorage.getItem(LS)) || blank(); } catch (e) { return blank(); } }
  function lsSave() { if (embedded) return; try { localStorage.setItem(LS, JSON.stringify(ctx._raw)); } catch (e) {} }
  function post(msg) { msg.v = VERSION; msg.game = gameId; try { window.parent.postMessage(msg, '*'); } catch (e) {} }

  function mastered(key) { var m = ctx._raw.mastery[key]; return !!(m && m.s >= 3); }
  // shared=true: a level beaten in any game counts everywhere. shared=false (current setting, set by the hub):
  // each game keeps its own path per child.
  function starsFor(levelId) {
    if (ctx._raw.shared) { var l = ctx._raw.levels[levelId]; return l ? l.stars : 0; }
    var g = ctx._raw.games[gameId]; return (g && g.stars && g.stars[levelId]) || 0;
  }
  function isDone(levelId) { return starsFor(levelId) > 0; }
  function isUnlocked(levelId) { var L = BY_ID[levelId]; return !!L && (L.index === 0 || isDone(LEVELS[L.index - 1].id)); }
  function nextLevel() { for (var i = 0; i < LEVELS.length; i++) if (!isDone(LEVELS[i].id)) return LEVELS[i]; return LEVELS[LEVELS.length - 1]; }

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // A round of `count` facts from a level, favoring facts not yet mastered. Never the same fact twice in a row.
  function pickRound(levelId, count) {
    var pool = facts(levelId); if (!pool.length) return [];
    count = count || 10;
    var weighted = [];
    pool.forEach(function (f) { var w = mastered(f.key) ? 1 : 3; for (var i = 0; i < w; i++) weighted.push(f); });
    var out = [];
    var bag = shuffle(weighted.slice());
    while (out.length < count) {
      if (!bag.length) bag = shuffle(weighted.slice());
      var f = bag.pop();
      if (out.length && out[out.length - 1].key === f.key && pool.length > 1) continue;
      if (out.filter(function (x) { return x.key === f.key; }).length >= 2 && pool.length >= count / 2) continue;
      out.push(f);
    }
    return out;
  }

  // ---- Level attempts. beginLevel(id) starts a fresh attempt; every answer() records the first try at each
  // distinct fact in it (a fact that comes back later in the round, or twice, only counts its first try).
  var attempt = null;
  function beginLevel(levelId) { attempt = { id: levelId, first: {} }; return attempt; }
  function score() {
    var keys = attempt ? Object.keys(attempt.first) : [], right = 0;
    keys.forEach(function (k) { if (attempt.first[k]) right++; });
    var total = keys.length, need = Math.ceil(total * PASS - 1e-9), misses = total - right;
    return { right: right, total: total, need: need, misses: misses };
  }
  function answer(key, correct, ms) {
    if (attempt && !(key in attempt.first)) attempt.first[key] = !!correct;
    var m = ctx._raw.mastery[key] || { r: 0, w: 0, s: 0 };
    m = { r: m.r + (correct ? 1 : 0), w: m.w + (correct ? 0 : 1), s: correct ? m.s + 1 : 0, t: Date.now() };
    ctx._raw.mastery[key] = m;
    post({ type: 'mathgame:answer', key: key, correct: !!correct, ms: ms || 0 });
    lsSave();
  }
  // completeLevel(id) -> {passed, stars, right, total, need, misses, firstPass, nextId}. Call when a round ends.
  // Passed = at least PASS of the distinct facts right on the first try; stars then come from first-try misses
  // (0 -> 3, 1 -> 2, more -> 1). Not passed -> nothing is saved and the next level stays locked; the game should
  // offer a replay. The stars argument from v2 games is ignored.
  function completeLevel(levelId) {
    var sc = (attempt && attempt.id === levelId) ? score() : { right: 0, total: 0, need: 1, misses: 0 };
    attempt = null;
    var passed = sc.total > 0 && sc.right >= sc.need;
    var stars = passed ? (sc.misses === 0 ? 3 : sc.misses === 1 ? 2 : 1) : 0;
    var L = BY_ID[levelId], nextL = L && LEVELS[L.index + 1];
    var res = { passed: passed, stars: stars, right: sc.right, total: sc.total, need: sc.need, misses: sc.misses,
      firstPass: passed && !isDone(levelId), nextId: nextL ? nextL.id : null };
    if (!passed) { post({ type: 'mathgame:tried', level: levelId, right: sc.right, total: sc.total }); return res; }
    var cur = ctx._raw.levels[levelId] || { stars: 0 };
    ctx._raw.levels[levelId] = { stars: Math.max(cur.stars, stars), by: gameId, t: Date.now() };
    var g = ctx._raw.games[gameId] || (ctx._raw.games[gameId] = {});
    g.stars = g.stars || {}; g.stars[levelId] = Math.max(g.stars[levelId] || 0, stars);
    post({ type: 'mathgame:level', level: levelId, stars: stars });
    lsSave();
    return res;
  }
  function saveState(obj) {
    var g = ctx._raw.games[gameId] || (ctx._raw.games[gameId] = {});
    g.state = obj;
    post({ type: 'mathgame:state', state: obj });
    lsSave();
  }
  function home() { if (embedded) post({ type: 'mathgame:home' }); }

  function build(raw) {
    raw.levels = raw.levels || {}; raw.mastery = raw.mastery || {}; raw.games = raw.games || {};
    var g = raw.games[gameId] || {};
    ctx = {
      embedded: embedded,
      profile: raw.profile,            // {id, name, buddy (1-10 block color)}
      gameState: g.state || null,      // whatever this game saved last time with saveState
      gameStars: g.stars || {},        // stars earned in THIS game, by level id
      _raw: raw
    };
    return ctx;
  }

  // ready(gameId) -> Promise<ctx>. Waits up to 1.5 s for the hub; otherwise runs standalone on localStorage.
  function ready(id) {
    gameId = id;
    return new Promise(function (resolve) {
      var done = false;
      function finish(raw) { if (done) return; done = true; resolve(build(raw)); }
      if (window.parent === window) { finish(lsLoad()); return; }
      window.addEventListener('message', function (e) {
        var d = e.data;
        if (d && d.type === 'mathgame:init' && d.data) { embedded = true; finish(d.data); }
      });
      post({ type: 'mathgame:ready' });
      setTimeout(function () { finish(lsLoad()); }, 1500);
    });
  }

  // Speech voice: the same American English voice and pitch as Mathstorm and Memory Garden.
  // Preferred, in order: Natural (Edge), Google US (Chrome), Samantha (Apple), Aria, Jenny.
  var VOICE = null;
  function pickVoice() {
    try {
      var vs = speechSynthesis.getVoices(); if (!vs.length) return;
      var us = function (v) { return /^en[-_]US/i.test(v.lang); };
      var named = [/natural/i, /google us/i, /samantha/i, /aria/i, /jenny/i];
      VOICE = null;
      for (var i = 0; i < named.length && !VOICE; i++) VOICE = vs.find(function (v) { return us(v) && named[i].test(v.name); }) || null;
      VOICE = VOICE || vs.find(us) || vs.find(function (v) { return /^en/i.test(v.lang) && !/^en[-_]GB/i.test(v.lang); }) || null;
    } catch (e) {}
  }
  if ('speechSynthesis' in window) { pickVoice(); try { speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) {} }
  // Spoken feedback: every correct answer starts with praise, every miss with "Good try, but".
  var PRAISE = ['Good job!', 'Great job!', 'You got it!', 'Nice work!', 'Way to go!'], lastPraise = -1;
  function praise() { var i; do { i = Math.floor(Math.random() * PRAISE.length); } while (i === lastPraise && PRAISE.length > 1); lastPraise = i; return PRAISE[i]; }
  // Resolves once speech has finished (or after cap ms), so a new question never cuts off praise.
  function afterSpeech(cap) {
    return new Promise(function (res) {
      var t0 = Date.now();
      (function chk() {
        var busy = false; try { busy = speechSynthesis.speaking || speechSynthesis.pending; } catch (e) {}
        if (!busy || Date.now() - t0 > (cap || 4000)) return res();
        setTimeout(chk, 100);
      })();
    });
  }
  function voice(u) { if (!VOICE) pickVoice(); if (VOICE) u.voice = VOICE; u.lang = 'en-US'; u.pitch = 1.05; return u; }

  window.MathGame = {
    VERSION: VERSION, LEVELS: LEVELS, level: function (id) { return BY_ID[id] || null; },
    facts: facts, pickRound: pickRound, ready: ready,
    answer: answer, completeLevel: completeLevel, beginLevel: beginLevel, PASS: PASS,
    attempt: function () { return attempt ? score() : null; }, saveState: saveState, home: home,
    isUnlocked: isUnlocked, isDone: isDone, nextLevel: nextLevel, mastered: mastered,
    FAMILIES: FAMILIES, shared: function () { return !!(ctx && ctx._raw.shared); },
    levelStars: function (id) { return ctx ? starsFor(id) : 0; },
    voice: voice, praise: praise, afterSpeech: afterSpeech, OOPS: 'Good try, but'
  };
})();
