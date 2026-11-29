/* =====================================================================
   Sky Shield: the number pad (10-key) picture.
   A drawing of a keyboard's number pad with a see-through right hand on
   it. Each finger rests on its home key and reaches to the key it should
   press, so a child can see which finger to use without looking down.

     const pad = new SkyShieldTenKey({ onKey: k => ... });
     host.appendChild(pad.el);
     pad.setTarget('8');   // middle finger reaches up to 8 ('Enter', or null for home)
     pad.press('8', true); // flash a key (true = right key, false = wrong key)
     pad.update(dt);       // call every frame so the fingers glide

   Fingers: pointer 7 4 1, middle 8 5 2, ring 9 6 3, thumb 0, pinky Enter.
   Home keys are 4 5 6 (the 5 has a bump), thumb on 0, pinky on Enter.
   ===================================================================== */
(function(){
'use strict';
const K = 56, G = 6, M = 10;   // key size, gap between keys, margin
const NS = 'http://www.w3.org/2000/svg';
// key, label, column, row, width, height (in keys)
const KEYS = [
  ['NumLock', 'num', 0, 0], ['/', '/', 1, 0], ['*', '*', 2, 0], ['-', '−', 3, 0],
  ['7', '7', 0, 1], ['8', '8', 1, 1], ['9', '9', 2, 1], ['+', '+', 3, 1, 1, 2],
  ['4', '4', 0, 2], ['5', '5', 1, 2], ['6', '6', 2, 2],
  ['1', '1', 0, 3], ['2', '2', 1, 3], ['3', '3', 2, 3], ['Enter', 'Enter', 3, 3, 1, 2],
  ['0', '0', 0, 4, 2, 1], ['.', '.', 2, 4]
];
const FINGER_OF = { '7': 'index', '4': 'index', '1': 'index', NumLock: 'index',
  '8': 'middle', '5': 'middle', '2': 'middle', '/': 'middle',
  '9': 'ring', '6': 'ring', '3': 'ring', '*': 'ring', '.': 'ring',
  '-': 'pinky', '+': 'pinky', Enter: 'pinky', '0': 'thumb' };
const HOME = { index: '4', middle: '5', ring: '6', pinky: 'Enter', thumb: '0' };
const FINGER_NAMES = { index: 'Pointer finger', middle: 'Middle finger', ring: 'Ring finger', pinky: 'Pinky', thumb: 'Thumb' };
// where each finger joins the hand, and how thick it is (base, tip)
const BASE = { index: [56, 352, 22, 19], middle: [102, 346, 22, 19.5], ring: [158, 352, 21, 18.5], pinky: [210, 368, 18, 16], thumb: [66, 452, 27, 19] };
// Thumb, seen from above with the hand flat on the pad: its metacarpal runs out from the wrist (CMC
// joint) to a knuckle (MCP) well outside the palm, then the two phalanges (joined at the IP joint)
// bow outward and the tip curls in under the pointer finger. THUMB_MCP is that knuckle.
const THUMB_MCP = [2, 376], THUMB_PROX = 54, THUMB_DIST = 44;

const box = {};
KEYS.forEach(([k, , c, r, w = 1, h = 1]) => {
  const x = M + c * (K + G), y = M + r * (K + G), ww = w * K + (w - 1) * G, hh = h * K + (h - 1) * G;
  box[k] = { x, y, w: ww, h: hh, cx: x + ww / 2, cy: y + hh / 2 };
});
// fingertips sit a little below the key's middle, the way a real fingertip lands
const tipAt = k => ({ x: box[k].cx - (k === '0' ? 36 : 0), y: box[k].cy + (k === '0' ? 4 : 6) });

/* a rounded finger shape from base (x1,y1) to tip (x2,y2) */
function capsule(x1, y1, x2, y2, r1, r2){
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const f = n => n.toFixed(1);
  return `M${f(x1 + nx * r1)} ${f(y1 + ny * r1)} L${f(x2 + nx * r2)} ${f(y2 + ny * r2)} A${r2} ${r2} 0 0 0 ${f(x2 - nx * r2)} ${f(y2 - ny * r2)}`
    + ` L${f(x1 - nx * r1)} ${f(y1 - ny * r1)} A${r1} ${r1} 0 0 0 ${f(x1 + nx * r1)} ${f(y1 + ny * r1)}Z`;
}
function mk(tag, attrs, parent){
  const e = document.createElementNS(NS, tag);
  for(const a in attrs) e.setAttribute(a, attrs[a]);
  if(parent) parent.appendChild(e);
  return e;
}

class TenKey{
  constructor(opts = {}){
    this.onKey = opts.onKey || null;
    const el = this.el = document.createElement('div');
    el.className = 'tenKey';
    el.innerHTML = '<div class="tkTitle"></div><div class="tkCap"></div>';
    this.titleEl = el.querySelector('.tkTitle'); this.capEl = el.querySelector('.tkCap');
    const W = M * 2 + 4 * K + 3 * G;
    const svg = this.svg = mk('svg', { viewBox: `-30 0 ${W + 36} 466`, class: 'tkSvg', role: 'img', 'aria-label': 'Number pad with a hand showing which finger presses each key' });
    el.insertBefore(svg, this.capEl);
    // the keyboard case
    mk('rect', { x: 2, y: 2, width: W - 4, height: M * 2 + 5 * K + 4 * G - 4, rx: 14, class: 'tkCase' }, svg);
    this.keyEls = {};
    const keys = mk('g', {}, svg);
    KEYS.forEach(([k]) => {
      const b = box[k];
      this.keyEls[k] = mk('rect', { x: b.x, y: b.y, width: b.w, height: b.h, rx: 9, class: 'tkKey' + (/^\d$|Enter/.test(k) ? '' : ' tkDim'), 'data-k': k }, keys);
    });
    // the bump on 5
    mk('rect', { x: box['5'].cx - 7, y: box['5'].y + box['5'].h - 13, width: 14, height: 3.5, rx: 1.75, class: 'tkBump' }, keys);
    // the hand, drawn as one see-through group so overlapping parts don't get darker
    const hand = mk('g', { class: 'tkHand' }, svg);
    // first bones under the palm, so the palm's edge reads as the knuckle line
    const under = mk('g', {}, hand);
    mk('path', { d: 'M38 352 Q38 334 66 334 L214 340 Q244 344 242 380 L234 428 Q228 466 188 466 L84 466 Q44 462 40 420 Z', class: 'tkSkin' }, hand);
    // the skin web between the thumb and the pointer finger
    mk('path', { d: 'M8 352 Q26 336 52 336 L62 400 L40 440 Z', class: 'tkSkin tkWeb' }, hand);
    mk('path', { d: 'M10 356 Q28 338 54 338', class: 'tkEdge' }, hand);
    // the thumb tucks under the pointer finger: its bones go between the palm and the fingers
    const thumbG = mk('g', {}, hand);
    this.fingers = {};
    Object.keys(BASE).forEach(f => {
      const t = tipAt(HOME[f]);
      // each finger is made of bones (a knuckle piece and 3 phalanges, the thumb a metacarpal and 2); where they overlap, the outline shows as a joint crease.
      // The first bone of each finger and the thumb's metacarpal sit under the palm (its edge is the
      // knuckle line), so the thumb shows its knuckle (MCP) and its middle joint (IP).
      const segs = []; for(let i = 0; i < (f === 'thumb' ? 3 : 4); i++) segs.push(mk('path', { class: 'tkSkin' }, !i ? under : f === 'thumb' ? thumbG : hand));
      this.fingers[f] = { x: t.x, y: t.y, gx: t.x, gy: t.y, segs, nail: mk('ellipse', { class: 'tkNail' }, f === 'thumb' ? thumbG : hand), dirty: true };
    });
    // labels on top of the hand so they stay readable
    const labels = mk('g', { class: 'tkLabels' }, svg);
    KEYS.forEach(([k, label]) => {
      const b = box[k], t = mk('text', { x: b.cx, y: b.cy + (label.length > 2 ? 6 : 10), class: 'tkLbl' + (label.length > 2 ? ' small' : '') + (/^\d$|Enter/.test(k) ? '' : ' tkDim') }, labels);
      t.textContent = label;
    });
    svg.addEventListener('pointerdown', e => {
      const r = e.target.closest('[data-k]'); if(!r || !this.onKey) return;
      e.preventDefault(); this.onKey(r.dataset.k);
    });
    this.target = undefined;
    this.setTarget(null);
    this.update(1);
  }
  static fingerFor(k){ return FINGER_OF[k] || null; }
  static fingerName(k){ return FINGER_NAMES[FINGER_OF[k]] || ''; }
  setTitle(t){ this.titleEl.textContent = t || ''; this.titleEl.style.display = t ? '' : 'none'; }
  setCaption(html){ this.capEl.innerHTML = html || ''; }
  /* light up a key and send the right finger to it; every other finger goes home */
  setTarget(k, caption = true){
    if(k === this.target) return;
    this.target = k;
    const f = k ? FINGER_OF[k] : null;
    Object.keys(this.fingers).forEach(n => {
      const F = this.fingers[n], t = tipAt(n === f ? k : HOME[n]);
      F.gx = t.x; F.gy = t.y;
      F.segs.forEach(p => p.classList.toggle('tkActive', n === f));
      F.nail.classList.toggle('tkActive', n === f);
    });
    Object.keys(this.keyEls).forEach(x => this.keyEls[x].classList.toggle('tkTarget', x === k));
    if(caption) this.setCaption(k ? `${FINGER_NAMES[f]} <b>${k === 'Enter' ? 'Enter' : k}</b>` : '');
  }
  press(k, good){
    const e = this.keyEls[k]; if(!e) return;
    const cls = good === false ? 'tkWrong' : 'tkHit';
    e.classList.remove('tkHit', 'tkWrong'); void e.getBoundingClientRect(); e.classList.add(cls);
    clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove(cls), 220);
  }
  update(dt){
    const a = Math.min(1, dt * 14);
    for(const n in this.fingers){
      const F = this.fingers[n], dx = F.gx - F.x, dy = F.gy - F.y;
      if(Math.abs(dx) + Math.abs(dy) < 0.2 && !F.dirty) continue;
      F.x += dx * a; F.y += dy * a; F.dirty = false;
      const [bx, by, r1, r2] = BASE[n];
      let pts, rad;
      if(n === 'thumb'){
        // metacarpal from the wrist to the knuckle, then the two phalanges bend (outward) to reach the key
        const [mx, my] = THUMB_MCP, L1 = THUMB_PROX, L2 = THUMB_DIST;
        let ddx = F.x - mx, ddy = F.y - my, d = Math.hypot(ddx, ddy) || 1;
        const dd = Math.min(d, (L1 + L2) * 0.995);
        const ang = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd))));
        const base = Math.atan2(ddy, ddx), opts = [base - ang, base + ang].map(t => [mx + Math.cos(t) * L1, my + Math.sin(t) * L1]);
        const ip = opts[0][0] < opts[1][0] ? opts[0] : opts[1];   // bow outward, away from the hand
        pts = [[bx, by], [mx, my], ip, [F.x, F.y]]; rad = [r1, 23, 21, r2];
      } else {
        const at = t => [bx + (F.x - bx) * t, by + (F.y - by) * t];
        // a short knuckle piece under the palm, then the three phalanges with a crease between each
        const k = Math.min(0.3, 14 / (Math.hypot(F.x - bx, F.y - by) || 1));
        pts = [[bx, by], at(k), at(k + (1 - k) * 0.46), at(k + (1 - k) * 0.76), [F.x, F.y]];
        rad = [r1, r1, r1 * 0.94, r2 * 1.02, r2];
      }
      F.segs.forEach((p, i) => p.setAttribute('d', capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], rad[i], rad[i + 1])));
      const [px, py] = pts[pts.length - 2];
      // the fingernail, near the tip and turned along the finger
      const L = Math.hypot(F.x - px, F.y - py) || 1, ux = (F.x - px) / L, uy = (F.y - py) / L;
      const ang = Math.atan2(uy, ux) * 180 / Math.PI + 90;
      F.nail.setAttribute('cx', (F.x - ux * r2 * 0.15).toFixed(1)); F.nail.setAttribute('cy', (F.y - uy * r2 * 0.15).toFixed(1));
      F.nail.setAttribute('rx', (r2 * 0.62).toFixed(1)); F.nail.setAttribute('ry', (r2 * 0.78).toFixed(1));
      F.nail.setAttribute('transform', `rotate(${ang.toFixed(1)} ${(F.x - ux * r2 * 0.15).toFixed(1)} ${(F.y - uy * r2 * 0.15).toFixed(1)})`);
    }
  }
}
window.SkyShieldTenKey = TenKey;
})();
