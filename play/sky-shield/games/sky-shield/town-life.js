/* =====================================================================
   Sky Shield: life in the towns.
   People (and the odd dog) walk around the town, stop to look up at the
   sky, cheer when a rock is blasted, and run for cover when one hits the
   shield. Clouds drift across daytime skies, and the volcano smokes.
   Everything is drawn with simple shapes, so no image files are needed.
   ===================================================================== */
(function(){
'use strict';
const SKINS = ['#F6D3B3', '#E8B48F', '#C98B5E', '#9A6440', '#6B4429', '#F1C7A0'];
const HAIR = ['#2B1D14', '#5A3A22', '#9A6A3A', '#E2B65C', '#1A1A1A', '#B5552B', '#D9D9D9'];
const SHIRTS = ['#E74C3C', '#3498DB', '#F1C40F', '#2ECC71', '#9B59B6', '#E67E22', '#1ABC9C', '#FF7EB6', '#FFFFFF'];
const PANTS = ['#2C3E50', '#34495E', '#7F5539', '#3D5A80', '#4A4E69', '#6D597A'];
const SPACE = { moon: 1, mars: 1, station: 1, crystal: 1, core: 1 };
const COLD = { snow: 1, aurora: 1 };
const CLOUDY = { farm: 1, creek: 1, desert: 0.4, harbor: 1, snow: 1, windmill: 1, range: 1 };
const pick = a => a[Math.floor(Math.random() * a.length)];

class TownLife{
  constructor(level, w, h, groundY, s){
    this.level = level; this.w = w; this.h = h; this.gy = groundY; this.s = s;
    this.space = !!SPACE[level.scene]; this.cold = !!COLD[level.scene];
    const n = Math.max(5, Math.min(14, Math.round(w / 95)));
    this.people = [];
    for(let i = 0; i < n; i++) this.people.push(this.makePerson(i < 2 && !this.space ? 'dog' : Math.random() < 0.35 ? 'kid' : 'adult'));
    this.clouds = [];
    const cloudy = level.variant === 'night' ? 0 : (CLOUDY[level.scene] || 0);
    const nc = Math.round(cloudy * Math.max(3, w / 260));
    for(let i = 0; i < nc; i++) this.clouds.push(this.makeCloud(Math.random() * w));
    this.smoke = [];
  }
  makePerson(kind){
    const band = this.h - this.gy;
    return {
      kind, x: this.w * (0.04 + Math.random() * 0.92), y: this.gy + band * (0.12 + Math.random() * 0.45),
      dir: Math.random() < 0.5 ? -1 : 1, speed: (kind === 'dog' ? 38 : kind === 'kid' ? 30 : 22) * (0.7 + Math.random() * 0.6) * this.s,
      H: (kind === 'adult' ? 30 : kind === 'kid' ? 22 : 14) * this.s * (0.9 + Math.random() * 0.2),
      skin: pick(SKINS), hair: pick(HAIR), shirt: pick(SHIRTS), pants: pick(PANTS), hat: this.cold || Math.random() < 0.2,
      dogCol: pick(['#C8A27A', '#6B4A2E', '#EDE3D1', '#2B2B2B']),
      phase: Math.random() * 6, mode: 'walk', t: 1 + Math.random() * 4
    };
  }
  makeCloud(x){
    return { x, y: this.h * (0.06 + Math.random() * 0.3), k: (0.6 + Math.random() * 0.8) * this.s, v: (6 + Math.random() * 10) * this.s,
      puffs: Array.from({ length: 5 }, (_, i) => [(i - 2) * 22 + Math.random() * 10, Math.random() * -14 + (Math.abs(i - 2) * 6), 18 + Math.random() * 12 - Math.abs(i - 2) * 4]) };
  }

  /* events from the game */
  cheer(x){
    this.people.forEach(p => { if(p.mode !== 'run' && Math.random() < 0.75){ p.mode = 'cheer'; p.t = 0.9 + Math.random() * 0.6; } });
  }
  scare(x){
    this.people.forEach(p => { p.mode = 'run'; p.t = 1.4 + Math.random() * 0.8; p.dir = p.x < x ? -1 : 1; });
  }

  update(dt, time){
    const W = this.w;
    for(const p of this.people){
      p.t -= dt;
      if(p.mode === 'walk' || p.mode === 'run'){
        const sp = p.speed * (p.mode === 'run' ? 3.2 : 1);
        p.x += p.dir * sp * dt; p.phase += dt * sp / (p.H * 0.35);
        if(p.x < W * 0.03){ p.x = W * 0.03; p.dir = 1; }
        if(p.x > W * 0.97){ p.x = W * 0.97; p.dir = -1; }
      }
      if(p.t <= 0){
        if(p.mode === 'walk' && Math.random() < 0.5){ p.mode = 'look'; p.t = 1 + Math.random() * 2.5; }
        else { p.mode = 'walk'; p.t = 2 + Math.random() * 5; if(Math.random() < 0.35) p.dir *= -1; }
      }
    }
    for(const c of this.clouds){ c.x += c.v * dt; if(c.x - 90 * c.k > W) Object.assign(c, this.makeCloud(-90 * c.k)); }
    if(this.level.scene === 'volcano'){
      if(Math.random() < dt * 3) this.smoke.push({ x: W * 0.75 + (Math.random() - 0.5) * 10, y: this.gy - this.h * 0.36, r: 6, t: 0, vx: 6 + Math.random() * 6 });
      this.smoke = this.smoke.filter(m => (m.t += dt) < 6);
      this.smoke.forEach(m => { m.y -= 12 * dt; m.x += m.vx * dt; m.r += 5 * dt; });
    }
  }

  drawSky(c){
    const tint = this.level.variant === 'sunset' ? '255,220,210' : this.level.variant === 'dawn' ? '240,225,255' : '255,255,255';
    for(const cl of this.clouds){
      c.fillStyle = `rgba(${tint},.82)`;
      c.beginPath();
      for(const [dx, dy, r] of cl.puffs){ c.moveTo(cl.x + dx * cl.k + r * cl.k, cl.y + dy * cl.k); c.arc(cl.x + dx * cl.k, cl.y + dy * cl.k, r * cl.k, 0, Math.PI * 2); }
      c.fill();
    }
    for(const m of this.smoke){ c.fillStyle = `rgba(90,80,90,${0.35 * (1 - m.t / 6)})`; c.beginPath(); c.arc(m.x, m.y, m.r, 0, 7); c.fill(); }
  }
  drawPeople(c, time){
    const list = this.people.slice().sort((a, b) => a.y - b.y);
    for(const p of list) p.kind === 'dog' ? this.drawDog(c, p, time) : this.drawPerson(c, p, time);
  }
  drawPerson(c, p, time){
    const H = p.H, moving = p.mode === 'walk' || p.mode === 'run';
    let y = p.y;
    if(p.mode === 'cheer') y -= Math.abs(Math.sin(time * 11 + p.phase)) * H * 0.3;
    if(moving) y -= Math.abs(Math.sin(p.phase)) * H * 0.04;
    const x = p.x, hipY = y - H * 0.42, shY = y - H * 0.74, headR = H * (p.kind === 'kid' ? 0.15 : 0.13), headY = y - H * 0.88;
    const swing = moving ? Math.sin(p.phase) * 0.55 : 0;
    // shadow
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x, p.y + 1, H * 0.22, H * 0.06, 0, 0, 7); c.fill();
    c.lineCap = 'round';
    // legs
    c.strokeStyle = this.space ? '#E8ECF2' : p.pants; c.lineWidth = H * 0.11;
    [swing, -swing].forEach(a => { c.beginPath(); c.moveTo(x, hipY); c.lineTo(x + Math.sin(a) * H * 0.42, y - Math.cos(a) * H * 0.02); c.stroke(); });
    // arms
    c.strokeStyle = this.space ? '#E8ECF2' : p.shirt; c.lineWidth = H * 0.085;
    const armL = H * 0.32;
    let arms;
    if(p.mode === 'cheer' || p.mode === 'run') arms = [[-0.5, -1], [0.5, -1]].map(([dx, dy]) => [dx + Math.sin(time * 14 + p.phase) * 0.15, dy]);
    else if(p.mode === 'look') arms = [[-0.25, 0.95], [0.6, -0.8]];          // pointing at the sky
    else arms = [[Math.sin(-swing) * 0.6, 0.95], [Math.sin(swing) * 0.6, 0.95]];
    arms.forEach(([dx, dy]) => { c.beginPath(); c.moveTo(x, shY); c.lineTo(x + dx * armL * p.dir, shY + dy * armL); c.stroke(); });
    // body
    c.fillStyle = this.space ? '#F4F6FA' : this.cold ? p.shirt : p.shirt;
    const bw = H * (this.cold || this.space ? 0.34 : 0.28);
    c.beginPath(); (c.roundRect ? c.roundRect(x - bw / 2, shY - H * 0.05, bw, hipY - shY + H * 0.08, bw * 0.35) : c.rect(x - bw / 2, shY - H * 0.05, bw, hipY - shY + H * 0.08)); c.fill();
    if(this.space){ c.fillStyle = '#9AA5B8'; c.fillRect(x - bw / 2 - H * 0.06 * p.dir, shY, H * 0.08, H * 0.22); c.fillStyle = p.shirt; c.fillRect(x - bw * 0.25, shY + H * 0.06, bw * 0.5, H * 0.05); }
    // head
    if(this.space){
      c.fillStyle = '#F4F6FA'; c.beginPath(); c.arc(x, headY, headR * 1.45, 0, 7); c.fill();
      c.fillStyle = '#2B4A86'; c.beginPath(); c.ellipse(x + headR * 0.3 * p.dir, headY, headR * 0.9, headR * 0.75, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(x + headR * 0.55 * p.dir, headY - headR * 0.3, headR * 0.22, 0, 7); c.fill();
      return;
    }
    c.fillStyle = p.skin; c.beginPath(); c.arc(x, headY, headR, 0, 7); c.fill();
    if(p.hat){
      c.fillStyle = this.cold ? p.pants : p.shirt; c.beginPath(); c.arc(x, headY - headR * 0.15, headR * 1.05, Math.PI, 0); c.fill();
      if(this.cold){ c.fillStyle = '#FFF'; c.beginPath(); c.arc(x, headY - headR * 1.2, headR * 0.35, 0, 7); c.fill(); }
      else c.fillRect(x - headR * 0.2 + headR * 0.6 * p.dir, headY - headR * 0.3, headR * 1.1 * p.dir, headR * 0.25);
    } else {
      c.fillStyle = p.hair; c.beginPath(); c.arc(x, headY - headR * 0.1, headR * 1.02, Math.PI * 0.95, Math.PI * 2.05); c.fill();
      if(p.kind === 'kid' && p.shirt === '#FF7EB6'){ c.beginPath(); c.arc(x - headR * p.dir, headY + headR * 0.2, headR * 0.45, 0, 7); c.fill(); }
    }
    // face: an eye, and a smile when cheering
    c.fillStyle = '#1B2540'; c.beginPath(); c.arc(x + headR * 0.45 * p.dir, headY - headR * 0.05, Math.max(1, headR * 0.13), 0, 7); c.fill();
    if(p.mode === 'cheer'){ c.strokeStyle = '#1B2540'; c.lineWidth = Math.max(1, headR * 0.12); c.beginPath(); c.arc(x + headR * 0.35 * p.dir, headY + headR * 0.25, headR * 0.3, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke(); }
    if(p.mode === 'run'){ c.fillStyle = '#1B2540'; c.beginPath(); c.arc(x + headR * 0.4 * p.dir, headY + headR * 0.4, headR * 0.16, 0, 7); c.fill(); }
  }
  drawDog(c, p, time){
    const H = p.H, x = p.x, moving = p.mode === 'walk' || p.mode === 'run';
    let y = p.y; if(p.mode === 'cheer') y -= Math.abs(Math.sin(time * 12 + p.phase)) * H * 0.5;
    const swing = moving ? Math.sin(p.phase * 1.4) * 0.6 : 0, d = p.dir;
    c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x, p.y + 1, H * 0.8, H * 0.15, 0, 0, 7); c.fill();
    c.strokeStyle = p.dogCol; c.lineWidth = H * 0.16; c.lineCap = 'round';
    [[-0.45, swing], [-0.3, -swing], [0.35, -swing], [0.5, swing]].forEach(([fx, a]) => { c.beginPath(); c.moveTo(x + fx * H * d, y - H * 0.45); c.lineTo(x + fx * H * d + Math.sin(a) * H * 0.25, y); c.stroke(); });
    c.fillStyle = p.dogCol; c.beginPath(); c.ellipse(x, y - H * 0.55, H * 0.65, H * 0.24, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(x + H * 0.7 * d, y - H * 0.85, H * 0.24, 0, 7); c.fill();
    c.beginPath(); c.ellipse(x + H * 0.92 * d, y - H * 0.78, H * 0.16, H * 0.1, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + H * 0.6 * d, y - H * 0.95, H * 0.08, H * 0.16, 0.4 * d, 0, 7); c.fill();
    c.fillStyle = '#1B2540'; c.beginPath(); c.arc(x + H * 0.76 * d, y - H * 0.9, H * 0.05, 0, 7); c.fill();
    c.beginPath(); c.arc(x + H * 1.06 * d, y - H * 0.8, H * 0.05, 0, 7); c.fill();
    // wagging tail
    c.strokeStyle = p.dogCol; c.lineWidth = H * 0.12; const wag = Math.sin(time * (p.mode === 'cheer' ? 25 : 9) + p.phase) * 0.6;
    c.beginPath(); c.moveTo(x - H * 0.6 * d, y - H * 0.6); c.lineTo(x - H * 0.6 * d - Math.cos(wag) * H * 0.35 * d, y - H * 0.6 - Math.abs(Math.sin(wag + 1)) * H * 0.35); c.stroke();
  }
}
window.SkyShieldTownLife = TownLife;
})();
