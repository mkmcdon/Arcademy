/* =====================================================================
   Mathstorm: the scenery for every town.
   Scenes are built as SVG from licensed art (see CREDITS.md): tinted hill,
   mountain, cloud and ground layers, plus houses, trees, domes and rockets.
   sceneFor(level) returns what the stage needs: sky colors, the art, the
   ambient life (birds, fireflies, cars, satellites) and the weather.
   Nine towns have hand-tuned scenes (APPROVED); the rest are built from
   the painter for their kind of place, recolored for the time of day.
   ===================================================================== */
(function(){
'use strict';
const { BGA, BGD } = window.SkyShieldAssets;
let _seed = 11; const R = () => ((_seed = (_seed * 16807) % 2147483647) / 2147483647); const reseed = n => { _seed = n; };
const OL = '#14112B';
const sw = 'stroke="#14112B" stroke-width="3.5" stroke-linejoin="round"';
const skyGrad = (stops) => `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${stops.map((c, i) => `<stop offset="${(i / (stops.length - 1)).toFixed(2)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const starField = (n, maxY, op = 1) => { let s = ''; for(let i = 0; i < n; i++){ const x = R() * 1280, y = R() * maxY, r = R() < .15 ? 1.6 : .6 + R() * .8; s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#fff" opacity="${op}" class="tw" style="animation-delay:${(-R()*4).toFixed(2)}s;animation-duration:${(2+R()*3).toFixed(2)}s"/>`; } return s; };
const hex2 = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255);
const tintDef = (c, lift = .5) => { const id = 'tn' + c.slice(1) + Math.round(lift * 100), a = hex2(c), b = a.map(v => v + (1 - v) * lift);
  const rows = a.map((v, i) => { const sl = (b[i] - v) / .14; return `${(sl * .2126).toFixed(3)} ${(sl * .7152).toFixed(3)} ${(sl * .0722).toFixed(3)} 0 ${(v - sl * .86).toFixed(3)}`; }).join(' ');
  return [id, `<filter id="${id}" color-interpolation-filters="sRGB" x="0" y="0" width="1" height="1"><feColorMatrix type="matrix" values="${rows} 0 0 0 1 0"/></filter>`]; };
const layer = (key, y, h, color, op = 1, x = 0, w = 1280, lift = .5) => { const [id, def] = color ? tintDef(color, lift) : ['', '']; return `${def}<image href="${BGA[key]}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" ${id ? `filter="url(#${id})"` : ''} opacity="${op}"/>`; };
const img = (key, x, y, h, cls = '', extra = '') => { const w = h * BGD[key][0] / BGD[key][1]; return `<image href="${BGA[key]}" x="${(x - w / 2).toFixed(1)}" y="${(y - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h}" ${cls ? `class="${cls}"` : ''} ${extra}/>`; };
const groundPath = (fill) => layer('groundLayer1', 588, 260, fill, 1, -10, 1300, .35);
const cloud = (x, y, s, dur) => `<g class="drift" style="animation-duration:${dur}s;animation-delay:${(-R() * dur).toFixed(1)}s">${img('cloud' + (1 + Math.round(x) % 4), x + 80, y + 30, 92 * s)}</g>`;
const scraper = (x, w, h, c, lit, top = 0, base = 606) => { const y = base - h; let o = `<g><path d="M${x} ${base + 6} L${x} ${y + 5} Q${x} ${y} ${x + 5} ${y} L${x + w - 5} ${y} Q${x + w} ${y} ${x + w} ${y + 5} L${x + w} ${base + 6}Z" fill="${c}"/><rect x="${x + w * .72}" y="${y}" width="${w * .28}" height="${h + 6}" fill="#000" opacity=".16"/><rect x="${x}" y="${y}" width="${w}" height="5" fill="#fff" opacity=".1"/>`;
  if(top === 1) o += `<rect x="${x + w * .2}" y="${y - 16}" width="${w * .6}" height="18" rx="3" fill="${c}"/><rect x="${x + w / 2 - 1.5}" y="${y - 52}" width="3" height="38" fill="${c}"/><circle cx="${x + w / 2}" cy="${y - 54}" r="3.5" fill="#FF5A5F" class="beacon"/>`;
  if(top === 2) o += `<path d="M${x + 6} ${y + 1} L${x + w / 2} ${y - 34} L${x + w - 6} ${y + 1}Z" fill="${c}"/>`;
  if(top === 3) o += `<rect x="${x + 8}" y="${y - 10}" width="${w * .3}" height="12" rx="2" fill="${c}"/><rect x="${x + w * .6}" y="${y - 20}" width="${w * .22}" height="22" rx="2" fill="${c}"/>`;
  if(lit){ const cw = 9, ch = 12, cols = Math.max(2, Math.floor((w - 16) / 17)), gap = (w - 16 - cols * cw) / (cols - 1); for(let yy = y + 16; yy < base - 22; yy += 21) for(let k = 0; k < cols; k++){ const on = R() < .58; o += `<rect x="${(x + 8 + k * (cw + gap)).toFixed(1)}" y="${yy}" width="${cw}" height="${ch}" rx="1.5" fill="${on ? lit[Math.floor(R() * lit.length)] : '#0E0A26'}" opacity="${on ? .92 : .5}" ${on && R() < .12 ? 'class="win"' : ''}/>`; } }
  return o + '</g>'; };
const sign = (x, y, w, txt, c, cls = 'neonSign') => `<g class="${cls}"><rect x="${x - w / 2}" y="${y - 17}" width="${w}" height="34" rx="9" fill="#160F38" stroke="${c}" stroke-width="3"/><text x="${x}" y="${y + 7}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="19" fill="${c}">${txt}</text></g>`;
const crater = (x, y, rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * .22}" fill="#000" opacity=".13"/><ellipse cx="${x}" cy="${y + rx * .06}" rx="${rx * .8}" ry="${rx * .14}" fill="#000" opacity=".1"/>`;
const panel = (x, y, key = 'solarB', h = 26) => img('stMast2', x, y, h * 1.5) + img(key, x, y - h * 1.15, h);
const house = (x, y) => img(['house1', 'houseAlt2', 'houseAlt1', 'house2'][Math.round(x / 10) % 4], x, y + 12, 104);
const tree = (x, y) => img(Math.round(x / 10) % 2 ? 'tree' : 'treeLong', x, y + 10, 98, 'sway', `style="animation-delay:${(-x / 300).toFixed(2)}s"`);
const pine = (x, y, s = 1, snow = false) => img(snow ? (Math.round(x / 10) % 3 ? 'treePineSnow' : 'treeSnow') : 'treePine', x, y + 8, 104 * s, 'sway', `style="animation-delay:${(-x / 260).toFixed(2)}s"`);
const bush = (x, y, k = 1, h = 26) => img('bush' + k, x, y + 6, h);
const boat = (x, y, sail, d) => `<g transform="translate(${x} ${y})"><g class="bob" style="animation-delay:${d}s" ${sw}><path d="M-30 -6 L30 -6 L20 8 L-20 8Z" fill="#E7D3C0"/><path d="M-2 -6 L-2 -60" stroke-width="3.5"/><path d="M2 -58 L28 -12 L2 -12Z" fill="${sail}"/><path d="M-6 -50 L-24 -12 L-6 -12Z" fill="#FFFFFF"/></g></g>`;
const gull = (x, y, s, dur) => `<g class="fly" style="animation-duration:${dur}s;animation-delay:${(-R() * dur).toFixed(1)}s"><g transform="translate(${x} ${y}) scale(${s})"><path class="flap" d="M-14 0 Q-7 -8 0 0 Q7 -8 14 0" fill="none" stroke="${OL}" stroke-width="3" stroke-linecap="round"/></g></g>`;
const cactus = (x, y, s = 1) => img('cactus' + (1 + Math.round(x / 10) % 3), x, y + 6, 70 * s);
const palm = (x, y, s = 1) => img('treePalm', x, y + 8, 128 * s, 'sway', `style="animation-delay:${(-x / 200).toFixed(1)}s"`);

/* ---------- the nine hand-tuned towns ---------- */
const APPROVED = {
  'maplewood': { sky: ['#3FA9EE', '#8FD3FA', '#E6F6FF'], hex: '#FFFFFF', hexOp: .5, dusk: false, life: { clouds: '#FFFFFF', birds: 1, pollen: 1 },
    art: () => `<g class="spinSlow" style="transform-origin:1060px 150px"><g opacity=".35">${Array.from({ length: 12 }, (_, i) => `<path d="M1060 150 L${1060 + Math.cos(i * .5236) * 130} ${150 + Math.sin(i * .5236) * 130}" stroke="#FFF6C8" stroke-width="10" stroke-linecap="round"/>`).join('')}</g></g><circle cx="1060" cy="150" r="54" fill="#FFE58A"/>
    ${layer('cloudLayerB1', 250, 360, null, .7)}${cloud(140, 150, .9, 70)}${cloud(620, 90, .7, 90)}${cloud(900, 230, .6, 80)}
    ${layer('hillsLarge', 392, 280, '#9BD68C')}${layer('hills', 470, 220, '#77C56E')}
    ${groundPath('#52B65F')}${house(150, 604)}${tree(232, 598)}${bush(290, 606, 1)}${img('fence', 356, 612, 34)}${img('fence', 400, 612, 34)}${img('fence', 444, 612, 34)}${tree(520, 600)}${bush(770, 606, 2)}${house(860, 606)}${tree(948, 598)}${bush(1010, 608, 3)}${tree(1090, 600)}${house(1180, 608)}` },
  'harbor-bay': { sky: ['#5DB8F2', '#A8DEFA', '#F4FBFF'], hex: '#FFFFFF', hexOp: .45, dusk: false, life: { clouds: '#FFFFFF', birds: 1, sparkle: [540, 600] },
    art: () => `<circle cx="180" cy="140" r="46" fill="#FFE58A"/>${layer('cloudLayer1', 230, 340, null, .7)}${cloud(700, 120, .8, 80)}${cloud(1000, 70, .6, 95)}${gull(300, 260, 1, 26)}${gull(380, 300, .8, 30)}${gull(900, 240, .9, 34)}
    ${layer('hillsLarge', 400, 200, '#8FCB86')}
    <rect x="-20" y="540" width="1320" height="80" fill="#2E9EC9"/>
    <g class="waves"><path d="${(() => { let d = 'M-80 556'; for(let x = -80; x < 1400; x += 40) d += ` q10 -6 20 0 q10 6 20 0`; return d; })()}" fill="none" stroke="#BDEBFF" stroke-width="3" opacity=".8"/><path d="${(() => { let d = 'M-60 578'; for(let x = -60; x < 1400; x += 50) d += ` q12 -6 25 0 q12 6 25 0`; return d; })()}" fill="none" stroke="#BDEBFF" stroke-width="3" opacity=".5"/></g>
    ${boat(260, 560, '#FF4F8B', 0)}${boat(1000, 566, '#FFD23F', -1.3)}${boat(780, 552, '#47E6FF', -.6)}
    ${groundPath('#EAD9AE')}<g transform="translate(1196 0)">${img('towerAlt', 0, 612, 150)}<g class="beam" style="transform-origin:0 476px"><path d="M0 476 L-260 436 L-260 506Z" fill="#FFF6C8" opacity=".25"/></g></g>
    ${house(150, 610)}${img('treePalm', 232, 612, 96, 'sway')}${house(310, 606)}${bush(400, 610, 1)}${house(900, 606)}${bush(985, 610, 2)}${house(1060, 610)}` },
  'honeybrook': { sky: ['#0A0F2E', '#2A2365', '#8A3F78', '#F08A5D'], hex: '#47E6FF', hexOp: .2, dusk: true, life: { clouds: '#E9A3B8', cloudOp: .35, fireflies: 1, shooting: 1, plane: 1 },
    art: () => `${starField(70, 420)}${img('moon', 1110, 220, 96)}
    ${layer('cloudLayerB1', 300, 320, '#5A3F7A', .45, 0, 1280, .25)}${layer('hillsLarge', 400, 260, '#2C4660', 1, 0, 1280, .22)}${layer('hills', 470, 220, '#2A5560', 1, 0, 1280, .22)}
    ${groundPath('#2F6B52')}<filter id="duskF" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".5 0 0 0 .03  0 .48 0 0 .04  0 0 .7 0 .14  0 0 0 1 0"/></filter><g filter="url(#duskF)">${house(170, 606)}${tree(250, 596)}${house(340, 610)}${tree(430, 600)}${bush(500, 608, 1)}${bush(800, 608, 2)}${house(890, 606)}${tree(980, 598)}${house(1070, 610)}${tree(1200, 600)}</g>` },
  'pinecrest': { sky: ['#7FB2E5', '#BFDDF7', '#F2F8FF'], hex: '#2E9EC9', hexOp: .3, dusk: false, life: { clouds: '#F4F8FD' },
    art: () => `${layer('cloudLayer1', 200, 340, null, .8)}${cloud(300, 120, .8, 90)}${cloud(880, 80, .7, 110)}
    ${layer('mountains', 250, 380, '#A9BEDD', 1, -60, 1500)}${layer('mountains', 340, 300, '#C6D6EC', 1, -420, 1900)}${layer('hillsLarge', 450, 220, '#E3EDF8', 1, 0, 1280, .7)}
    ${pine(60, 566, .9, true)}${pine(118, 572, 1.1, true)}${pine(1230, 566, 1, true)}${pine(640, 560, .7, true)}${pine(700, 566, .85, true)}
    ${groundPath('#F4F8FD')}${house(190, 606)}${pine(280, 604, .8, true)}${pine(322, 610, 1, true)}${house(420, 610)}${house(870, 606)}${pine(960, 604, 1, true)}${house(1090, 610)}${pine(1180, 606, .9, true)}
    <g transform="translate(520 640)"><circle r="13" fill="#FFFFFF"/><circle cy="-20" r="9" fill="#FFFFFF"/><circle cx="-3" cy="-22" r="1.3" fill="#3C3E41"/><circle cx="4" cy="-22" r="1.3" fill="#3C3E41"/><path d="M0 -20 L12 -18 L0 -16Z" fill="#FF8A1F"/><path d="M-12 -2 L-24 -12 M12 -2 L24 -12" stroke="#8A5A3C" stroke-width="3" stroke-linecap="round"/></g>` },
  'copper-canyon': { sky: ['#5B4BA8', '#E0708A', '#FFB26B', '#FFE3A8'], hex: '#FFFFFF', hexOp: .35, dusk: false, life: { clouds: '#FFD3A8', cloudOp: .55, birds: 1, vultures: 1, heat: 1 },
    art: () => `<circle cx="640" cy="470" r="120" fill="#FFD36B" opacity=".35"/><circle cx="640" cy="470" r="80" fill="#FFC14D"/>
    ${layer('cloudLayerB1', 260, 300, '#F2A07A', .5, 0, 1280, .4)}${layer('mountains', 300, 330, '#B9523A', 1, -700, 1800, .3)}${layer('mountains', 360, 280, '#C96A45', 1, 250, 1700, .3)}${layer('hills', 480, 200, '#DC8E58', 1, 0, 1280, .3)}
    ${groundPath('#E8B97A')}${cactus(120, 618)}${cactus(470, 622, .8)}${cactus(1160, 616, 1.1)}${cactus(760, 620, .7)}${house(250, 606)}${house(380, 610)}${house(900, 606)}${house(1040, 610)}
    <g class="roll"><g transform="translate(0 640)"><g class="spinT"><circle r="12" fill="none" stroke="#A9774A" stroke-width="3"/><path d="M-10 -4 L10 4 M-6 8 L6 -8 M-11 3 L9 -6" stroke="#A9774A" stroke-width="2.5"/></g></g></g>` },
  'neon-heights': { sky: ['#120A3A', '#3A1D6E', '#C0428A', '#FF9A6B'], hex: '#FF4F8B', hexOp: .25, dusk: true, life: { clouds: '#7A4A9A', cloudOp: .35, cars: 1, plane: 1, shooting: 1 },
    art: () => `${starField(60, 320, .7)}<g class="search" style="transform-origin:300px 600px"><path d="M300 600 L250 60 L330 60Z" fill="#47E6FF" opacity=".1"/></g><g class="search2" style="transform-origin:1000px 600px"><path d="M1000 600 L950 60 L1030 60Z" fill="#FF8FB8" opacity=".1"/></g>
    ${img('moon', 180, 190, 84)}${layer('cloudLayerB1', 250, 300, '#8A3F8E', .35, 0, 1280, .3)}
    <g opacity=".75">${scraper(-10, 80, 330, '#4A2A78', null, 3)}${scraper(100, 60, 400, '#4A2A78', null, 1)}${scraper(180, 90, 290, '#51307F', null, 0)}${scraper(300, 70, 360, '#4A2A78', null, 2)}${scraper(400, 100, 250, '#51307F', null, 3)}${scraper(520, 60, 310, '#4A2A78', null, 0)}${scraper(600, 90, 380, '#51307F', null, 1)}${scraper(720, 70, 270, '#4A2A78', null, 3)}${scraper(810, 80, 420, '#4A2A78', null, 2)}${scraper(910, 100, 300, '#51307F', null, 0)}${scraper(1030, 70, 370, '#4A2A78', null, 1)}${scraper(1120, 90, 280, '#51307F', null, 3)}${scraper(1220, 80, 340, '#4A2A78', null, 0)}</g>
    <g transform="translate(860 140)"><g class="blimp"><ellipse rx="80" ry="24" fill="#EDE6F6"/><ellipse rx="80" ry="24" fill="#7B4DFF" opacity=".25" transform="translate(0 6) scale(1 .7)"/><path d="M-78 0 L-98 -16 L-98 16Z" fill="#B9A6F2"/><rect x="-22" y="20" width="44" height="12" rx="5" fill="#7B4DFF"/><text x="0" y="7" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="18" fill="#E0357A">× FACTS</text></g></g>
    ${scraper(30, 96, 250, '#2B1F58', ['#FFD36B', '#47E6FF'], 3)}${scraper(138, 72, 180, '#34276A', ['#FFD36B'], 0)}${scraper(222, 112, 300, '#261B50', ['#FF8FB8', '#FFD36B'], 1)}${scraper(346, 84, 205, '#30245F', ['#47E6FF', '#FFD36B'], 2)}${scraper(446, 70, 150, '#2B1F58', ['#FFD36B'], 0)}
    ${scraper(770, 74, 160, '#30245F', ['#FFD36B'], 3)}${scraper(852, 100, 235, '#2B1F58', ['#FFD36B', '#FF8FB8'], 0)}${scraper(962, 84, 330, '#261B50', ['#47E6FF', '#FFD36B'], 1)}${scraper(1056, 118, 205, '#34276A', ['#FFD36B'], 3)}${scraper(1184, 90, 275, '#30245F', ['#FF8FB8', '#FFD36B'], 2)}
    ${sign(278, 342, 88, 'PIZZA', '#FF7FB0')}${sign(1004, 316, 60, '7 ×', '#47E6FF', 'neonSign2')}${sign(900, 400, 78, 'ARCADE', '#FFD36B')}
    <path d="M-20 606 L1300 606 L1300 820 L-20 820Z" fill="#2A2347"/><rect x="-20" y="604" width="1320" height="12" fill="#5A4E86"/><path d="M0 640 L1280 640" stroke="#FFD36B" stroke-width="3" stroke-dasharray="30 26" opacity=".5"/>
    <filter id="nightF" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values=".62 0 0 0 .14  0 .5 0 0 .08  0 0 .7 0 .26  0 0 0 1 0"/></filter><g filter="url(#nightF)">${img('cityHouse2', 120, 612, 92)}${img('cityHouse1', 420, 612, 96)}${img('cityHouse4', 600, 610, 62)}${img('cityHouse1', 800, 612, 92)}${img('cityHouse2', 1130, 612, 96)}${bush(250, 608, 1)}${bush(1020, 608, 2)}</g>
    <g fill="#FFD36B" opacity=".9"><rect x="98" y="560" width="8" height="12" class="win"/><rect x="412" y="570" width="7" height="10"/><rect x="424" y="570" width="7" height="10"/><rect x="792" y="548" width="7" height="10"/><rect x="1150" y="560" width="8" height="12" class="win"/></g>` },
  'cinder-isle': { sky: ['#5E8FD0', '#A9C9E8', '#F2D9B8'], hex: '#FFFFFF', hexOp: .35, dusk: false, life: { clouds: '#E8E2EA', birds: 1, sparkle: [560, 620] },
    art: () => `${layer('cloudLayer1', 240, 340, null, .6)}${cloud(160, 120, .7, 100)}
    ${layer('mountains', 215, 400, '#5E4A58', 1, 8, 1700, .25)}
    <path d="M640 215 L700 262 Q676 276 662 258 Q646 286 630 262 Q612 278 580 262Z" fill="#FF5A2A" class="lava"/><path d="M640 262 C630 320 652 372 624 430 C612 470 632 500 618 560" fill="none" stroke="#FF8A1F" stroke-width="8" stroke-linecap="round" class="lava"/>
    <rect x="-20" y="560" width="1320" height="60" fill="#2E9EC9"/>
    <g class="waves"><path d="${(() => { let d = 'M-80 576'; for(let x = -80; x < 1400; x += 40) d += ` q10 -6 20 0 q10 6 20 0`; return d; })()}" fill="none" stroke="#BDEBFF" stroke-width="3" opacity=".8"/><path d="${(() => { let d = 'M-60 596'; for(let x = -60; x < 1400; x += 50) d += ` q12 -6 25 0 q12 6 25 0`; return d; })()}" fill="none" stroke="#BDEBFF" stroke-width="3" opacity=".5"/></g>
    ${groundPath('#4FAE62')}${palm(110, 612)}${palm(330, 606, .9)}${palm(1000, 604, 1.05)}${palm(1210, 612, .85)}${house(210, 610)}${bush(420, 610, 3)}${house(890, 606)}${house(1110, 610)}` },
  'moonbeam-base': { sky: ['#02030A', '#090E24', '#16204A'], hex: '#47E6FF', hexOp: .2, dusk: true, life: { shooting: 1, sats: 1, dust: 1 },
    art: () => `${starField(150, 560)}${img('planetEarth', 1060, 245, 150)}
    ${layer('mountains', 410, 210, '#3C4058', 1, -300, 1800, .2)}${layer('hills', 470, 170, '#5E6278', 1, 0, 1280, .25)}${layer('hillsLarge', 500, 170, '#7E8296', 1, 0, 1280, .25)}
    ${groundPath('#A9ADBB')}${crater(300, 664, 46)}${crater(900, 676, 62)}${crater(560, 704, 30)}${crater(1150, 694, 36)}${crater(90, 700, 28)}
    ${img('rocket3', 1196, 610, 210)}${img('stAntenna', 60, 612, 190)}
    ${img('stDome', 200, 614, 104)}${img('stHab2', 356, 614, 66)}${panel(446, 612, 'solarB', 34)}
    <g transform="translate(520 612)"><rect x="-1.5" y="-72" width="3" height="72" fill="#C9CEDB"/><path d="M1.5 -72 L42 -66 L42 -46 L1.5 -52Z" fill="#FF4F8B" class="flag"/></g>
    ${img('stHab1', 790, 614, 62)}${img('stDome', 930, 614, 112)}${panel(1066, 612, 'solarY', 34)}
    ` },
  'f-comet-station': { sky: ['#03061A', '#0C1640', '#2A1E66'], hex: '#B794FF', hexOp: .3, dusk: true, life: { shooting: 1, sats: 1, ships: 1, dust: 1 },
    art: () => `<defs><radialGradient id="neb" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#B794FF" stop-opacity=".45"/><stop offset="1" stop-color="#B794FF" stop-opacity="0"/></radialGradient><radialGradient id="neb2" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FF4F8B" stop-opacity=".35"/><stop offset="1" stop-color="#FF4F8B" stop-opacity="0"/></radialGradient>
     <linearGradient id="tail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#BFEFFF" stop-opacity="0"/><stop offset="1" stop-color="#BFEFFF" stop-opacity=".75"/></linearGradient></defs>
    <ellipse cx="300" cy="200" rx="380" ry="160" fill="url(#neb)" class="nebula"/><ellipse cx="900" cy="300" rx="320" ry="140" fill="url(#neb2)" class="nebula" style="animation-delay:-4s"/>${starField(170, 560)}
    <g transform="translate(330 150) rotate(18)"><path d="M-260 0 Q-80 -16 0 -7 L0 7 Q-80 16 -260 0Z" fill="url(#tail)"/><circle r="9" fill="#EAFBFF" filter="url(#glow)"/></g>
    <g transform="translate(1040 170)"><g class="planet"><path d="M-104 0 A104 24 0 0 1 104 0" transform="rotate(-14)" fill="none" stroke="#FFD36B" stroke-width="9" opacity=".7"/>${img('planetPurple', 0, 62, 124)}<path d="M-104 0 A104 24 0 0 0 104 0" transform="rotate(-14)" fill="none" stroke="#FFD36B" stroke-width="9"/></g></g>
    ${img('planetIce', 560, 150, 44)}<g transform="translate(150 350)"><g class="bob" style="animation-duration:9s">${img('stCross', 0, 75, 150)}</g></g><g transform="translate(760 315)"><g class="bob" style="animation-duration:7s;animation-delay:-3s">${img('satYellow', 0, 15, 30)}</g></g>
    ${layer('mountains', 420, 200, '#2E3C7A', 1, -500, 1900, .25)}${layer('hills', 480, 160, '#4658A0', 1, 0, 1280, .25)}${layer('hillsLarge', 505, 165, '#6B80C4', 1, 0, 1280, .3)}
    ${groundPath('#A4B8E6')}${crater(340, 668, 40)}${crater(940, 690, 54)}${crater(620, 706, 28)}
    ${img('rocket1', 70, 610, 205)}${img('stHab1', 176, 614, 60)}${img('stDome', 312, 614, 100)}${panel(440, 612, 'solarY', 34)}${img('stSpire', 510, 612, 96)}
    ${img('stSpire', 780, 612, 84)}${panel(850, 612, 'solarB', 34)}${img('stDome', 990, 614, 112)}${img('stHab2', 1126, 614, 64)}${img('rocket4', 1222, 610, 190)}
    <g><circle cx="510" cy="516" r="4" fill="#FF5A5F" class="beacon"/><circle cx="780" cy="528" r="4" fill="#FF5A5F" class="beacon"/></g>` }
};

const SCENE_CSS = `
.tw{animation:tw 3s ease-in-out infinite alternate}@keyframes tw{from{opacity:.2}to{opacity:1}}
.sway{animation:sway 4s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 100%}@keyframes sway{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
.blades{animation:spin 9s linear infinite;transform-origin:0 0}@keyframes spin{to{transform:rotate(360deg)}}
.spinSlow{animation:spin 60s linear infinite}
.glow{animation:gl 3s ease-in-out infinite alternate}@keyframes gl{from{opacity:.08}to{opacity:.22}}
.hexA{animation:hexA 6s ease-in-out infinite}@keyframes hexA{0%,100%{opacity:.75}50%{opacity:1}}
.drift{animation:drift 80s linear infinite}@keyframes drift{from{transform:translateX(-300px)}to{transform:translateX(1400px)}}
.graze .head{animation:graze 5s ease-in-out infinite;transform-origin:20px -30px}.graze{}@keyframes graze{0%,60%,100%{transform:none}70%,90%{transform:rotate(28deg) translateY(6px)}}
.waves{animation:wave 3s linear infinite}@keyframes wave{to{transform:translateX(40px)}}
.bob{animation:bob 3s ease-in-out infinite alternate}@keyframes bob{from{transform:translateY(-2px) rotate(-3deg)}to{transform:translateY(3px) rotate(3deg)}}
.fly{animation:fly 30s linear infinite}@keyframes fly{from{transform:translateX(-500px)}to{transform:translateX(1500px)}}
.flap{animation:flap .5s ease-in-out infinite alternate}@keyframes flap{to{d:path("M-14 -2 Q-7 4 0 0 Q7 4 14 -2")}}
.beam{animation:beam 6s linear infinite}@keyframes beam{0%{transform:scaleX(1)}50%{transform:scaleX(-1)}100%{transform:scaleX(1)}}
.roll{animation:roll 14s linear infinite}@keyframes roll{from{transform:translateX(-60px)}to{transform:translateX(1340px)}}
.spinT{animation:spin 1.2s linear infinite}
.search{animation:search 7s ease-in-out infinite alternate}@keyframes search{from{transform:rotate(-24deg)}to{transform:rotate(24deg)}}
.search2{animation:search 9s ease-in-out infinite alternate-reverse}
.blink{animation:blinkW 5s steps(1) infinite}@keyframes blinkW{0%,70%{opacity:1}71%,100%{opacity:.15}}
.neonSign{animation:neon 4s steps(1) infinite}@keyframes neon{0%,40%,44%,100%{opacity:1}42%{opacity:.3}}
.neonSign2{animation:neonP 1.6s ease-in-out infinite alternate}@keyframes neonP{from{filter:drop-shadow(0 0 2px #47E6FF)}to{filter:drop-shadow(0 0 10px #47E6FF)}}
.blimp{animation:blimp 8s ease-in-out infinite alternate}@keyframes blimp{from{transform:translate(-30px,-4px)}to{transform:translate(30px,6px)}}
.lava{animation:lava 1.8s ease-in-out infinite alternate}@keyframes lava{from{filter:brightness(1)}to{filter:brightness(1.5) drop-shadow(0 0 8px #FF8A1F)}}
.flag{animation:flagW 2s ease-in-out infinite alternate;transform-origin:0 -70px}@keyframes flagW{to{transform:skewY(-6deg) scaleX(.92)}}
.dish{animation:search 6s ease-in-out infinite alternate}
.planet{animation:bob 10s ease-in-out infinite alternate}
.nebula{animation:neb 10s ease-in-out infinite alternate}@keyframes neb{to{opacity:.6;transform:scale(1.06)}}
.beacon{animation:blinkW 1.4s steps(1) infinite}
.win{animation:gl2 4s ease-in-out infinite alternate}@keyframes gl2{from{opacity:.85}to{opacity:1}}
.shimmer{animation:shim 3.5s ease-in-out infinite alternate}@keyframes shim{from{filter:brightness(.92)}to{filter:brightness(1.25)}}
.aur{animation:aur 9s ease-in-out infinite alternate;transform-origin:640px 200px}@keyframes aur{from{transform:translateX(-30px) scaleY(.9);opacity:.6}to{transform:translateX(30px) scaleY(1.1);opacity:1}}
.glow2{animation:gl3 3s ease-in-out infinite alternate}@keyframes gl3{from{opacity:.6}to{opacity:1}}
.heart{animation:heart 2.4s ease-in-out infinite alternate}@keyframes heart{from{transform:scale(.97)}to{transform:scale(1.04)}}
`;

/* ---------- extra pieces for towns the first nine did not cover ---------- */
let FN = 0;
const waves = (y, c = '#BDEBFF') => `<g class="waves"><path d="${(() => { let d = `M-80 ${y}`; for(let x = -80; x < 1400; x += 40) d += ' q10 -6 20 0 q10 6 20 0'; return d; })()}" fill="none" stroke="${c}" stroke-width="3" opacity=".8"/><path d="${(() => { let d = `M-60 ${y + 22}`; for(let x = -60; x < 1400; x += 50) d += ' q12 -6 25 0 q12 6 25 0'; return d; })()}" fill="none" stroke="${c}" stroke-width="3" opacity=".5"/></g>`;
const sun = (x, y, r = 54) => `<g class="spinSlow" style="transform-origin:${x}px ${y}px"><g opacity=".35">${Array.from({ length: 12 }, (_, i) => `<path d="M${x} ${y} L${(x + Math.cos(i * .5236) * r * 2.4).toFixed(1)} ${(y + Math.sin(i * .5236) * r * 2.4).toFixed(1)}" stroke="#FFF6C8" stroke-width="10" stroke-linecap="round"/>`).join('')}</g></g><circle cx="${x}" cy="${y}" r="${r}" fill="#FFE58A"/>`;
const lowSun = (x, y, r = 80) => `<circle cx="${x}" cy="${y}" r="${r * 1.5}" fill="#FFD36B" opacity=".35"/><circle cx="${x}" cy="${y}" r="${r}" fill="#FFC14D"/>`;
const windmill = (x, y, s = 1, body = '#F4ECE2', cap = '#D9576B') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 6 L-13 -96 Q0 -104 13 -96 L22 6Z" fill="${body}"/><path d="M4 -100 L13 -96 L22 6 L8 6Z" fill="#000" opacity=".1"/><path d="M-16 -96 Q0 -128 16 -96Z" fill="${cap}"/><rect x="-7" y="-22" width="14" height="28" rx="7" fill="#7A5A44"/><rect x="-5" y="-66" width="10" height="13" rx="5" fill="#8FD0F2"/>
  <g transform="translate(0 -100)"><g class="blades">${[0, 90, 180, 270].map(a => `<g transform="rotate(${a + 20})"><rect x="-2.5" y="-70" width="5" height="70" rx="2.5" fill="#8A6A52"/><path d="M3 -68 L21 -64 L21 -20 L3 -16Z" fill="#FFF8EA"/><path d="M3 -51 L21 -49 M3 -34 L21 -34" stroke="#D9C8B0" stroke-width="2"/></g>`).join('')}<circle r="6" fill="#8A6A52"/></g></g></g>`;
const lantern = (x, y, c = '#FFD36B') => `<g transform="translate(${x} ${y})"><rect x="-1.5" y="-64" width="3" height="64" rx="1.5" fill="#5A4636"/><path d="M0 -64 Q12 -70 14 -58" fill="none" stroke="#5A4636" stroke-width="3" stroke-linecap="round"/><circle cx="14" cy="-48" r="22" fill="${c}" opacity=".18" class="glow"/><rect x="7" y="-58" width="14" height="18" rx="5" fill="${c}" class="win"/><rect x="9" y="-61" width="10" height="4" rx="2" fill="#C2452F"/></g>`;
const crystal = (x, y, h, c1, c2, lean = 0) => { const w = h * .34; return `<g transform="translate(${x} ${y}) rotate(${lean})"><path d="M${-w / 2} 0 L${-w / 2} ${-h * .72} L0 ${-h} L${w / 2} ${-h * .72} L${w / 2} 0Z" fill="${c1}"/><path d="M0 0 L0 ${-h} L${w / 2} ${-h * .72} L${w / 2} 0Z" fill="${c2}"/><path d="M${-w * .28} ${-h * .1} L${-w * .28} ${-h * .66}" stroke="#fff" stroke-width="${Math.max(2, w * .09).toFixed(1)}" stroke-linecap="round" opacity=".55"/></g>`; };
const crystals = (x, y, s, c1, c2) => `<g class="shimmer" style="animation-delay:${(-x / 240).toFixed(1)}s">${crystal(x - 22 * s, y, 52 * s, c1, c2, -16)}${crystal(x + 24 * s, y, 62 * s, c1, c2, 14)}${crystal(x, y, 96 * s, c1, c2, 0)}</g>`;
const aurora = (c1 = '#5FF2C0', c2 = '#8E7BFF') => `<defs><linearGradient id="aurA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}" stop-opacity="0"/><stop offset=".45" stop-color="${c1}" stop-opacity=".55"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/></linearGradient></defs>
  <g class="aur"><path d="M-40 150 C200 60 380 220 640 130 C900 40 1080 200 1320 110 L1320 330 C1080 400 900 260 640 340 C380 420 200 280 -40 360Z" fill="url(#aurA)"/></g><g class="aur" style="animation-delay:-5s"><path d="M-40 60 C260 10 420 130 700 60 C960 0 1120 110 1320 50 L1320 210 C1120 260 960 170 700 220 C420 280 260 180 -40 220Z" fill="url(#aurA)" opacity=".6"/></g>`;
const river = (y, c) => `<path d="M-20 ${y} C200 ${y - 14} 420 ${y + 10} 640 ${y} C860 ${y - 10} 1080 ${y + 12} 1300 ${y} L1300 ${y + 60} L-20 ${y + 60}Z" fill="${c}"/>${waves(y + 18)}`;
const bridge = (x, y) => `<g transform="translate(${x} ${y})"><path d="M-70 8 Q0 -34 70 8 L70 20 Q0 -18 -70 20Z" fill="#B98A5E"/><path d="M-70 -6 Q0 -48 70 -6" fill="none" stroke="#8A6A52" stroke-width="4" stroke-linecap="round"/>${[-50, -25, 0, 25, 50].map(i => `<path d="M${i} ${-6 - (1 - i * i / 4900) * 21} L${i} ${8 - (1 - i * i / 4900) * 21}" stroke="#8A6A52" stroke-width="3.5" stroke-linecap="round"/>`).join('')}</g>`;
const target = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-14 0 L0 -40 L14 0" fill="none" stroke="#8A6A52" stroke-width="5" stroke-linecap="round"/><circle cy="-50" r="30" fill="#fff"/><circle cy="-50" r="21" fill="#E8463A"/><circle cy="-50" r="12" fill="#fff"/><circle cy="-50" r="5" fill="#E8463A"/></g>`;
const halo = (x, y, r, c, o = .5) => { const id = 'halo' + (FN++); return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})" class="glow2"/>`; };
const flag = (x, y, c = '#FF4F8B') => `<g transform="translate(${x} ${y})"><rect x="-1.5" y="-72" width="3" height="72" fill="#C9CEDB"/><path d="M1.5 -72 L42 -66 L42 -46 L1.5 -52Z" fill="${c}" class="flag"/></g>`;
const ringPlanet = (x, y, key, h, ring = '#FFD36B') => `<g transform="translate(${x} ${y})"><g class="planet"><path d="M${-h * .84} 0 A${h * .84} ${h * .19} 0 0 1 ${h * .84} 0" transform="rotate(-14)" fill="none" stroke="${ring}" stroke-width="9" opacity=".7"/>${img(key, 0, h / 2, h)}<path d="M${-h * .84} 0 A${h * .84} ${h * .19} 0 0 0 ${h * .84} 0" transform="rotate(-14)" fill="none" stroke="${ring}" stroke-width="9"/></g></g>`;
const nebula = (c1, c2) => `<defs><radialGradient id="neb" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${c1}" stop-opacity=".45"/><stop offset="1" stop-color="${c1}" stop-opacity="0"/></radialGradient><radialGradient id="neb2" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${c2}" stop-opacity=".35"/><stop offset="1" stop-color="${c2}" stop-opacity="0"/></radialGradient></defs><ellipse cx="300" cy="200" rx="380" ry="160" fill="url(#neb)" class="nebula"/><ellipse cx="900" cy="300" rx="320" ry="140" fill="url(#neb2)" class="nebula" style="animation-delay:-4s"/>`;

/* ---------- time of day: recolors a daytime scene ---------- */
const mixc = (a, b, k) => '#' + hex2(a).map((v, i) => Math.round((v + (hex2(b)[i] - v) * k) * 255).toString(16).padStart(2, '0')).join('');
const mulc = (a, m) => '#' + hex2(a).map((v, i) => Math.round(Math.min(1, v * m[i]) * 255).toString(16).padStart(2, '0')).join('');
const TIMES = {
  day:    { sky: null, c: x => x, f: null },
  sunset: { sky: ['#5B4BA8', '#E0708A', '#FFB26B', '#FFE3A8'], c: x => mixc(mulc(x, [1, .8, .74]), '#FF9A6A', .14), f: '.96 0 0 0 .04  0 .8 0 0 .02  0 0 .72 0 .06  0 0 0 1 0' },
  dawn:   { sky: ['#4A4FA0', '#B87AB8', '#FFB59A', '#FFE6C2'], c: x => mixc(mulc(x, [.92, .82, .96]), '#F2A6C8', .16), f: '.92 0 0 0 .06  0 .8 0 0 .04  0 0 .9 0 .1  0 0 0 1 0' },
  dusk:   { sky: ['#0A0F2E', '#2A2365', '#8A3F78', '#F08A5D'], c: x => mixc(mulc(x, [.4, .5, .62]), '#1E2A66', .2), f: '.5 0 0 0 .03  0 .48 0 0 .04  0 0 .7 0 .14  0 0 0 1 0', dark: true },
  night:  { sky: ['#060A22', '#111A48', '#27306E', '#4A4A8A'], c: x => mixc(mulc(x, [.36, .44, .66]), '#1A2460', .22), f: '.46 0 0 0 .03  0 .46 0 0 .05  0 0 .7 0 .16  0 0 0 1 0', dark: true }
};
/* wraps houses, trees and other full-color art so it takes on the time of day */
const propsIn = (t, s) => { if(!t.f) return s; const id = 'tod' + (FN++); return `<filter id="${id}" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="${t.f}"/></filter><g filter="url(#${id})">${s}</g>`; };
const lightsOn = pts => `<g fill="#FFD36B">${pts.map(([x, y]) => `<rect x="${x - 4}" y="${y - 6}" width="8" height="11" rx="2" class="win"/>`).join('')}</g>`;
const heaven = (t, o = {}) => t.dark ? `${starField(o.stars || 70, 420)}${o.moon === false ? '' : img('moon', o.moonX || 1110, 220, 96)}` : (t === TIMES.sunset || t === TIMES.dawn) ? lowSun(o.sunX || 640, 470) : sun(o.sunX || 1060, 150);

/* ---------- one painter per kind of place; c() recolors for the time of day, P() wraps full-color props ---------- */
const PLACES = {
  farm: (c, P, t) => `${heaven(t)}${layer('cloudLayerB1', 250, 360, t.dark ? c('#C9B6E0') : null, t.dark ? .4 : .7)}${t.dark ? '' : cloud(140, 150, .9, 70) + cloud(620, 90, .7, 90)}
    ${layer('hillsLarge', 392, 280, c('#9BD68C'))}${layer('hills', 470, 220, c('#77C56E'))}${groundPath(c('#52B65F'))}
    ${P(`${house(150, 604)}${tree(232, 598)}${bush(290, 606, 1)}${img('fence', 356, 612, 34)}${img('fence', 400, 612, 34)}${img('fence', 444, 612, 34)}${tree(520, 600)}${bush(770, 606, 2)}${house(860, 606)}${tree(948, 598)}${bush(1010, 608, 3)}${tree(1090, 600)}${house(1180, 608)}`)}`,
  creek: (c, P, t) => `${heaven(t, { sunX: t.f ? 900 : 200 })}${layer('cloudLayer1', 240, 340, t.dark ? c('#C9B6E0') : null, t.dark ? .35 : .65)}${t.dark ? '' : cloud(420, 110, .8, 85) + cloud(980, 180, .6, 75)}
    ${layer('mountains', 330, 300, c('#8FB7D8'), .9, -200, 1700, .4)}${layer('hillsLarge', 400, 260, c('#86CC8E'))}${layer('hills', 462, 200, c('#64BD72'))}
    ${river(552, c('#3FA9DC'))}${groundPath(c('#5CBB62'))}
    ${P(`${tree(90, 598)}${house(200, 606)}${bush(290, 608, 2)}${tree(380, 600)}${tree(450, 604)}${bridge(820, 600)}${bush(960, 608, 1)}${house(1060, 606)}${tree(1150, 598)}${tree(1230, 604)}`)}`,
  desert: (c, P, t) => `${t.dark ? heaven(t) : t.f ? lowSun(640, 470) : sun(200, 140, 50)}${layer('cloudLayerB1', 260, 300, c('#F6D9B0'), .5, 0, 1280, .4)}
    ${layer('mountains', 300, 330, c('#D98A5A'), 1, -700, 1800, .3)}${layer('mountains', 360, 280, c('#E3A06A'), 1, 250, 1700, .3)}${layer('hills', 480, 200, c('#ECC088'), 1, 0, 1280, .3)}${groundPath(c('#F2D49A'))}
    ${P(`${cactus(120, 618)}${cactus(470, 622, .8)}${cactus(1160, 616, 1.1)}${cactus(760, 620, .7)}${house(250, 606)}${house(380, 610)}${house(900, 606)}${house(1040, 610)}`)}
    <g class="roll"><g transform="translate(0 640)"><g class="spinT"><circle r="12" fill="none" stroke="#A9774A" stroke-width="3"/><path d="M-10 -4 L10 4 M-6 8 L6 -8 M-11 3 L9 -6" stroke="#A9774A" stroke-width="2.5"/></g></g></g>`,
  harbor: (c, P, t) => `${heaven(t, { sunX: t.f ? 640 : 180, moonX: 200 })}${layer('cloudLayer1', 230, 340, t.dark ? c('#C9B6E0') : null, t.dark ? .35 : .7)}${t.dark ? '' : cloud(700, 120, .8, 80) + cloud(1000, 70, .6, 95) + gull(300, 260, 1, 26) + gull(900, 240, .9, 34)}
    ${layer('hillsLarge', 400, 200, c('#8FCB86'))}<rect x="-20" y="540" width="1320" height="80" fill="${c('#2E9EC9')}"/>${waves(556)}
    ${boat(260, 560, '#FF4F8B', 0)}${boat(1000, 566, '#FFD23F', -1.3)}${boat(780, 552, '#47E6FF', -.6)}
    ${groundPath(c('#EAD9AE'))}<g transform="translate(1196 0)">${P(img('towerAlt', 0, 612, 150))}<g class="beam" style="transform-origin:0 476px"><path d="M0 476 L-260 436 L-260 506Z" fill="#FFF6C8" opacity="${t.dark ? .45 : .25}"/></g></g>
    ${P(`${house(150, 610)}${img('treePalm', 232, 612, 96, 'sway')}${house(310, 606)}${bush(400, 610, 1)}${house(900, 606)}${bush(985, 610, 2)}${house(1060, 610)}`)}`,
  snow: (c, P, t) => `${heaven(t, { sunX: 220 })}${layer('cloudLayerB1', 240, 320, t.dark ? c('#C9B6E0') : null, t.dark ? .35 : .6)}
    ${layer('mountains', 250, 380, c('#9DB6DA'), 1, -300, 1900, .55)}${layer('mountains', 330, 300, c('#C3D6EE'), 1, 200, 1600, .6)}${layer('hillsLarge', 440, 230, c('#E3EDF8'), 1, 0, 1280, .6)}${groundPath(c('#F4F8FD'))}
    ${P(`${house(190, 606)}${pine(280, 604, .8, true)}${pine(322, 610, 1, true)}${house(420, 610)}${house(870, 606)}${pine(960, 604, 1, true)}${house(1090, 610)}${pine(1180, 606, .9, true)}`)}
    <g transform="translate(520 640)"><circle r="13" fill="#FFFFFF"/><circle cy="-20" r="9" fill="#FFFFFF"/><circle cx="-3" cy="-22" r="1.3" fill="#3C3E41"/><circle cx="4" cy="-22" r="1.3" fill="#3C3E41"/><path d="M0 -20 L12 -18 L0 -16Z" fill="#FF8A1F"/><path d="M-12 -2 L-24 -12 M12 -2 L24 -12" stroke="#8A5A3C" stroke-width="3" stroke-linecap="round"/></g>`,
  forest: (c, P, t) => `${heaven(t, { sunX: t.f ? 640 : 1040 })}${layer('cloudLayer1', 220, 320, t.dark ? c('#C9B6E0') : null, .5)}
    ${layer('mountains', 300, 320, c('#7FAE9A'), .9, -100, 1600, .4)}${layer('hillsLarge', 396, 270, c('#5FA878'))}
    ${P(`<g opacity=".8">${[60, 150, 250, 340, 440, 540, 660, 760, 850, 950, 1050, 1140, 1230].map((x, i) => pine(x, 556 + (i % 3) * 6, .9 + (i % 2) * .25)).join('')}</g>`)}
    ${layer('hills', 478, 200, c('#4E9A62'))}${groundPath(c('#3F8F55'))}
    ${P(`${pine(70, 606, 1.25)}${house(190, 608)}${pine(290, 604, 1.1)}${tree(370, 600)}${pine(450, 610, 1.3)}${bush(520, 610, 3)}${bush(780, 610, 1)}${pine(850, 606, 1.2)}${house(960, 608)}${tree(1050, 600)}${pine(1130, 606, 1.35)}${pine(1220, 610, 1.05)}`)}
    ${lantern(330, 622)}${lantern(560, 626, '#FF9A6B')}${lantern(760, 626)}${lantern(1090, 622, '#FF9A6B')}`,
  city: (c, P, t) => `${heaven(t, { sunX: t.f ? 640 : 180, moonX: 180 })}${layer('cloudLayerB1', 250, 300, t.dark ? c('#C9B6E0') : null, t.dark ? .35 : .65)}${t.dark ? '' : cloud(500, 110, .8, 90) + cloud(1000, 190, .6, 70)}
    <g opacity=".7">${[[-10, 80, 330, 3], [100, 60, 400, 1], [180, 90, 290, 0], [300, 70, 360, 2], [400, 100, 250, 3], [520, 60, 310, 0], [600, 90, 380, 1], [720, 70, 270, 3], [810, 80, 420, 2], [910, 100, 300, 0], [1030, 70, 370, 1], [1120, 90, 280, 3], [1220, 80, 340, 0]].map(([x, w, h, k], i) => scraper(x, w, h, c(i % 2 ? '#A9C4E6' : '#B8CFEC'), null, k)).join('')}</g>
    ${[[30, 96, 250, '#5F86C8', 3], [138, 72, 180, '#7A9AD6', 0], [222, 112, 300, '#4F78BE', 1], [346, 84, 205, '#6C90D0', 2], [446, 70, 150, '#5F86C8', 0], [770, 74, 160, '#6C90D0', 3], [852, 100, 235, '#5F86C8', 0], [962, 84, 330, '#4F78BE', 1], [1056, 118, 205, '#7A9AD6', 3], [1184, 90, 275, '#6C90D0', 2]].map(([x, w, h, col, k]) => scraper(x, w, h, c(col), t.dark ? ['#FFD36B', '#FFF1C2'] : ['#CFE8FF', '#EAF6FF', '#FFE9A8'], k)).join('')}
    <path d="M-20 606 L1300 606 L1300 820 L-20 820Z" fill="${c('#59607A')}"/><rect x="-20" y="604" width="1320" height="12" fill="${c('#B9C0D6')}"/><path d="M0 640 L1280 640" stroke="#FFE08A" stroke-width="3" stroke-dasharray="30 26" opacity=".6"/>
    ${P(`${img('cityHouse2', 120, 612, 92)}${tree(250, 600)}${img('cityHouse1', 420, 612, 96)}${img('cityHouse4', 600, 610, 62)}${img('cityHouse1', 800, 612, 92)}${tree(1020, 600)}${img('cityHouse2', 1130, 612, 96)}`)}`,
  aurora: (c, P, t) => `${starField(t.dark ? 110 : 40, 400, t.dark ? 1 : .5)}${aurora()}${t.dark ? img('moon', 180, 200, 80) : ''}
    ${layer('mountains', 240, 400, c('#7D8FC4'), 1, -400, 1900, .5)}${layer('mountains', 330, 300, c('#A9B9E0'), 1, 300, 1500, .55)}${layer('hillsLarge', 440, 220, c('#D3DEF2'), 1, 0, 1280, .6)}
    <ellipse cx="640" cy="580" rx="520" ry="34" fill="${c('#8FD6E8')}"/><ellipse cx="640" cy="576" rx="430" ry="22" fill="#fff" opacity=".18"/>
    ${groundPath(c('#EEF3FB'))}
    ${P(`${pine(80, 606, 1.1, true)}${house(190, 608)}${pine(290, 604, .9, true)}${pine(360, 610, 1.15, true)}${img('stDome', 470, 614, 60)}${pine(820, 606, 1, true)}${house(930, 608)}${pine(1030, 604, 1.2, true)}${img('stAntenna', 1130, 612, 150)}${pine(1220, 608, .95, true)}`)}`,
  volcano: (c, P, t) => `${t.dark ? starField(60, 300) : layer('cloudLayer1', 240, 340, null, .6) + cloud(160, 120, .7, 100)}
    ${layer('mountains', 215, 400, c('#5E4A58'), 1, 8, 1700, .25)}
    <path d="M640 215 L700 262 Q676 276 662 258 Q646 286 630 262 Q612 278 580 262Z" fill="#FF5A2A" class="lava"/><path d="M640 262 C630 320 652 372 624 430 C612 470 632 500 618 560" fill="none" stroke="#FF8A1F" stroke-width="8" stroke-linecap="round" class="lava"/>${t.dark ? halo(640, 240, 190, '#FF6A2A', .45) : ''}
    <rect x="-20" y="560" width="1320" height="60" fill="${c('#2E9EC9')}"/>${waves(576)}
    ${groundPath(c('#4FAE62'))}${P(`${palm(110, 612)}${palm(330, 606, .9)}${palm(1000, 604, 1.05)}${palm(1210, 612, .85)}${house(210, 610)}${bush(420, 610, 3)}${house(890, 606)}${house(1110, 610)}`)}`,
  windmill: (c, P, t) => `${heaven(t, { sunX: t.f ? 640 : 200 })}${layer('cloudLayerB1', 250, 360, t.dark ? c('#C9B6E0') : null, .65)}${cloud(520, 100, .8, 75)}${cloud(980, 200, .6, 90)}
    ${layer('hillsLarge', 392, 280, c(t.f ? '#E6D27A' : '#B5DC86'))}${P(windmill(1010, 486, .7) + windmill(330, 470, .55))}${layer('hills', 470, 220, c(t.f ? '#DCC25E' : '#8FCB6A'))}${groundPath(c(t.f ? '#C9B048' : '#62B95C'))}
    ${P(`${windmill(170, 612, 1.15)}${house(300, 608)}${tree(390, 600)}${bush(460, 608, 2)}${img('fence', 520, 612, 34)}${img('fence', 780, 612, 34)}${house(880, 606)}${windmill(1010, 612, 1.3, '#F4ECE2', '#3E8CF0')}${tree(1110, 598)}${house(1200, 608)}`)}`,
  moon: (c, P, t, n) => `${starField(150, 560)}${img(['planetEarth', 'planetEarth', 'planetIce', 'planetEarth'][n], [1060, 220, 640, 1060][n], 245, [150, 120, 90, 150][n])}
    ${layer('mountains', 410, 210, c('#3C4058'), 1, -300, 1800, .2)}${layer('hills', 470, 170, c('#5E6278'), 1, 0, 1280, .25)}${layer('hillsLarge', 500, 170, c('#7E8296'), 1, 0, 1280, .25)}
    ${groundPath(c('#A9ADBB'))}${crater(300, 664, 46)}${crater(900, 676, 62)}${crater(560, 704, 30)}${crater(1150, 694, 36)}${crater(90, 700, 28)}
    ${n % 2 ? `${img('rocket2', 90, 610, 190)}${img('stDome', 250, 614, 110)}${panel(390, 612, 'solarY', 34)}${img('stHab1', 470, 614, 60)}${flag(790, 612, '#47E6FF')}${img('stHab2', 890, 614, 66)}${img('stDome', 1030, 614, 96)}${img('stAntenna', 1200, 612, 190)}`
      : `${img('rocket3', 1196, 610, 210)}${img('stAntenna', 60, 612, 190)}${img('stDome', 200, 614, 104)}${img('stHab2', 356, 614, 66)}${panel(446, 612, 'solarB', 34)}${flag(520, 612)}${img('stHab1', 790, 614, 62)}${img('stDome', 930, 614, 112)}${panel(1066, 612, 'solarY', 34)}`}`,
  mars: (c, P, t, n) => `${t.dark ? starField(120, 460) : starField(30, 300, .5)}${t.dark ? img('planetIce', 220, 190, 60) + img('planetEarth', 1080, 150, 34) : lowSun([1040, 640, 0, 220][n], [170, 470, 0, 180][n], 44)}
    ${layer('cloudLayerB1', 270, 300, c('#F2B58A'), .45, 0, 1280, .35)}${layer('mountains', 290, 340, c('#A8452F'), 1, -500, 1900, .28)}${layer('mountains', 370, 270, c('#BF5A3A'), 1, 300, 1600, .3)}${layer('hills', 478, 200, c('#D07548'), 1, 0, 1280, .3)}
    ${groundPath(c('#E08E5A'))}${crater(330, 668, 44)}${crater(960, 690, 56)}${crater(640, 708, 26)}
    ${P(n % 2 ? `${img('stDome', 180, 614, 112)}${img('stHab1', 330, 614, 60)}${panel(430, 612, 'solarB', 34)}${img('stSpire', 500, 612, 90)}${panel(800, 612, 'solarY', 34)}${img('stHab2', 900, 614, 66)}${img('stDome', 1040, 614, 100)}${img('rocket4', 1210, 610, 200)}`
      : `${img('rocket1', 80, 610, 200)}${img('stHab2', 200, 614, 66)}${img('stDome', 340, 614, 104)}${panel(470, 612, 'solarY', 34)}${flag(520, 612, '#FFD23F')}${img('stSpire', 790, 612, 84)}${img('stDome', 930, 614, 116)}${img('stHab1', 1070, 614, 60)}${panel(1170, 612, 'solarB', 34)}`)}`,
  station: (c, P, t, n) => `${nebula(['#B794FF', '#FF8FB8', '#47E6FF', '#FFB547'][n], ['#FF4F8B', '#FFB547', '#7B5CE6', '#FF5A7A'][n])}${starField(170, 560)}
    ${n === 0 ? `<defs><linearGradient id="tail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#BFEFFF" stop-opacity="0"/><stop offset="1" stop-color="#BFEFFF" stop-opacity=".75"/></linearGradient></defs><g transform="translate(330 150) rotate(18)"><path d="M-260 0 Q-80 -16 0 -7 L0 7 Q-80 16 -260 0Z" fill="url(#tail)"/><circle r="9" fill="#EAFBFF" filter="url(#glow)"/></g>` : ''}
    ${ringPlanet([1040, 240, 1000, 300][n], [170, 180, 200, 170][n], ['planetPurple', 'planetRed', 'planetIce', 'planetRed'][n], [124, 150, 130, 110][n], ['#FFD36B', '#FFE7A8', '#B794FF', '#FF8FB8'][n])}
    ${img(['planetIce', 'planetEarth', 'planetRed', 'planetPurple'][n], [560, 820, 420, 900][n], 150, 44)}<g transform="translate(${[150, 1080, 180, 1040][n]} 350)"><g class="bob" style="animation-duration:9s">${img(n % 2 ? 'stSat' : 'stCross', 0, 75, 150)}</g></g><g transform="translate(${[760, 520, 700, 600][n]} 315)"><g class="bob" style="animation-duration:7s;animation-delay:-3s">${img(n % 2 ? 'satBlue' : 'satYellow', 0, 15, 30)}</g></g>
    ${layer('mountains', 420, 200, c('#2E3C7A'), 1, -500, 1900, .25)}${layer('hills', 480, 160, c('#4658A0'), 1, 0, 1280, .25)}${layer('hillsLarge', 505, 165, c('#6B80C4'), 1, 0, 1280, .3)}
    ${groundPath(c('#A4B8E6'))}${crater(340, 668, 40)}${crater(940, 690, 54)}${crater(620, 706, 28)}
    ${n % 2 ? `${img('stAntenna', 70, 612, 190)}${img('stDome', 220, 614, 110)}${img('stHab2', 370, 614, 64)}${panel(470, 612, 'solarB', 34)}${img('stSpire', 790, 612, 92)}${img('stHab1', 880, 614, 60)}${panel(980, 612, 'solarY', 34)}${img('stDome', 1090, 614, 96)}${img('rocket2', 1216, 610, 180)}`
      : `${img('rocket1', 70, 610, 205)}${img('stHab1', 176, 614, 60)}${img('stDome', 312, 614, 100)}${panel(440, 612, 'solarY', 34)}${img('stSpire', 510, 612, 96)}${img('stSpire', 780, 612, 84)}${panel(850, 612, 'solarB', 34)}${img('stDome', 990, 614, 112)}${img('stHab2', 1126, 614, 64)}${img('rocket4', 1222, 610, 190)}`}
    <g><circle cx="${n % 2 ? 790 : 510}" cy="${n % 2 ? 520 : 516}" r="4" fill="#FF5A5F" class="beacon"/></g>`,
  crystal: (c, P, t, n) => { const A = [['#6FE3FF', '#2FA8E0'], ['#C39BFF', '#7B5CE6'], ['#7BF0C0', '#2FB58A'], ['#FF9AC8', '#E0508F']], k = i => A[(n + i) % 4];
    return `${nebula(k(0)[0], k(1)[0])}${starField(140, 520)}${img(['planetIce', 'planetPurple', 'planetIce', 'planetRed'][n], [1060, 200, 240, 1040][n], [230, 240, 220, 230][n], [130, 150, 170, 110][n])}
    ${layer('mountains', 400, 220, c(['#2B3A72', '#1F2C5E', '#2A3F6E', '#4A2E6E'][n]), 1, -400, 1900, .25)}
    <g opacity=".75">${crystals(150, 560, 1.5, k(1)[0], k(1)[1])}${crystals(480, 566, 1.1, k(0)[0], k(0)[1])}${crystals(830, 560, 1.4, k(1)[0], k(1)[1])}${crystals(1140, 566, 1.7, k(0)[0], k(0)[1])}</g>
    ${layer('hills', 486, 170, c(['#3E548F', '#34467E', '#3A5A8A', '#6A4690'][n]), 1, 0, 1280, .25)}${layer('hillsLarge', 510, 165, c(['#5F78B8', '#5468A8', '#5C86B4', '#9066B8'][n]), 1, 0, 1280, .3)}
    ${groundPath(c(['#9CB4E2', '#C9DCF2', '#A6D0DC', '#C8A6E0'][n]))}
    ${crystals(110, 618, .9, k(0)[0], k(0)[1])}${img('stHab1', 220, 614, 58)}${img('stDome', 350, 614, 100)}${crystals(470, 620, .6, k(1)[0], k(1)[1])}${crystals(800, 620, .7, k(0)[0], k(0)[1])}${panel(880, 612, 'solarB', 34)}${img('stDome', 1000, 614, 108)}${img('stHab2', 1130, 614, 62)}${crystals(1226, 618, 1, k(1)[0], k(1)[1])}`; },
  core: (c, P, t) => `${nebula('#FF5A3C', '#B794FF')}${starField(180, 560)}
    ${halo(640, 210, 280, '#FF6A2A', .5)}<g transform="translate(640 210)"><g class="heart">${img('planetRed', 0, 120, 240)}<path d="M-60 -70 L-20 -20 L-50 30 L10 60 M40 -90 L20 -30 L70 10" fill="none" stroke="#FFD36B" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" class="lava"/></g></g>
    ${layer('mountains', 400, 220, c('#4A2A3E'), 1, -400, 1900, .25)}${layer('hills', 486, 170, c('#6A3A4A'), 1, 0, 1280, .25)}${layer('hillsLarge', 510, 165, c('#8A4E58'), 1, 0, 1280, .3)}
    ${groundPath(c('#B87868'))}${crater(320, 668, 46)}${crater(950, 688, 58)}${crater(640, 708, 28)}
    ${img('rocket3', 84, 610, 205)}${img('stHab2', 210, 614, 64)}${img('stDome', 350, 614, 104)}${panel(476, 612, 'solarY', 34)}${img('stSpire', 790, 612, 90)}${img('stDome', 930, 614, 116)}${img('stHab1', 1076, 614, 60)}${img('rocket1', 1212, 610, 195)}`,
  range: (c, P, t) => `${sun(1060, 150)}${layer('cloudLayerB1', 250, 360, null, .7)}${cloud(240, 130, .8, 80)}${cloud(760, 80, .7, 95)}
    ${layer('hillsLarge', 392, 280, c('#A9DC9A'))}${layer('hills', 470, 220, c('#84CC7A'))}${groundPath(c('#5CBB62'))}
    ${target(360, 560, .7)}${target(930, 566, .8)}${tree(90, 598)}${img('fence', 180, 612, 34)}${img('fence', 224, 612, 34)}${target(300, 614, 1.1)}${bush(420, 608, 2)}${img('towerAlt', 500, 612, 130)}${bush(790, 608, 1)}${target(880, 614, 1.2)}${flag(980, 612, '#FFD23F')}${target(1080, 614, 1)}${tree(1190, 598)}`
};
const SPACE = { moon: 1, mars: 1, station: 1, crystal: 1, core: 1 };
const SKIES = {
  farm: ['#3FA9EE', '#8FD3FA', '#E6F6FF'], creek: ['#4AAEEA', '#9AD8F7', '#EAF8FF'], desert: ['#3F9BE6', '#9AD3F5', '#FBEBC8'], harbor: ['#5DB8F2', '#A8DEFA', '#F4FBFF'],
  snow: ['#6FA8E0', '#B9D9F4', '#F2F8FF'], forest: ['#3D9FD8', '#8FD0E8', '#DDF3E6'], city: ['#4AA6EC', '#9FD4F8', '#EAF6FF'], aurora: ['#0C1440', '#1E2C6E', '#3F5A9A', '#8FB6D8'],
  volcano: ['#5E8FD0', '#A9C9E8', '#F2D9B8'], windmill: ['#3FA9EE', '#8FD3FA', '#E6F6FF'], range: ['#3FA9EE', '#8FD3FA', '#E6F6FF'],
  moon: [['#02030A', '#090E24', '#16204A'], ['#0A0612', '#1C1030', '#3A1E4A'], ['#010208', '#060A1C', '#101838'], ['#02030A', '#090E24', '#16204A']],
  mars: [['#E79A6A', '#F4BE8E', '#FBE0B8'], ['#7A3A6A', '#D9685A', '#FFB26B'], ['#0A0714', '#2A1630', '#6A3040'], ['#C97A5A', '#F0A878', '#FBD8A8']],
  station: [['#03061A', '#0C1640', '#2A1E66'], ['#0A0618', '#2A1240', '#5A2A5E'], ['#02040F', '#081030', '#14285A'], ['#0A0612', '#301432', '#6A3038']],
  crystal: [['#030818', '#0A1C44', '#1E3A72'], ['#07051C', '#1A1248', '#3A2A7A'], ['#02101A', '#083040', '#145A66'], ['#0C0618', '#30144A', '#6A3078']],
  core: ['#0A0308', '#2A0C18', '#5A1E24', '#A8482E']
};
const VN = { day: 0, sunset: 1, night: 2, dawn: 3 };
/* everything the stage needs to draw one town */
function sceneFor(level){
  reseed(11 + (level.id || '').length * 7); FN = 0;
  const key = PLACES[level.scene] ? level.scene : 'farm', space = !!SPACE[key], n = VN[level.variant] || 0;
  const fixed = APPROVED[level.id];
  let tod = level.variant || 'day'; if(space || key === 'range') tod = 'day';
  const t = TIMES[tod], dark = space ? key !== 'mars' || n === 2 : !!t.dark || key === 'aurora';
  const S = fixed ? Object.assign({}, fixed) : {
    sky: space ? (Array.isArray(SKIES[key][0]) ? SKIES[key][n] : SKIES[key]) : key === 'aurora' ? (t.dark ? ['#050A2A', '#101E5A', '#2A3F86', '#5A7AB0'] : tod === 'dawn' ? ['#2A2F7A', '#6A5AA8', '#C98AB8', '#FFD0B8'] : SKIES.aurora) : (t.sky || SKIES[key]),
    art: () => PLACES[key](t.c, s => propsIn(t, s), t, n) };
  S.dusk = fixed ? !!fixed.dusk : dark;
  S.hex = fixed ? fixed.hex : dark ? '#47E6FF' : '#FFFFFF'; S.hexOp = fixed ? fixed.hexOp : dark ? .22 : .45;
  S.people = space ? 'astro' : 'folk'; S.lowG = space;
  S.ambient = key === 'snow' || key === 'aurora' ? 'snow' : key === 'desert' || key === 'mars' ? 'dust' : key === 'volcano' ? 'volcano' : 'none';
  const cl = t.dark ? '#7A6AA8' : tod === 'sunset' ? '#FFD3A8' : tod === 'dawn' ? '#F6C6D6' : '#FFFFFF';
  S.life = space ? { shooting: 1, sats: 1, dust: 1, ships: key === 'station' || key === 'core' ? 1 : 0 }
    : Object.assign({ clouds: key === 'aurora' ? null : cl, cloudOp: t.dark ? .3 : tod === 'day' ? .85 : .55 },
        t.dark || key === 'aurora' ? { shooting: 1, fireflies: key === 'farm' || key === 'creek' || key === 'forest' || key === 'windmill' ? 1 : 0, plane: key === 'city' ? 1 : 0 } : { birds: key === 'snow' ? 0 : 1 },
        key === 'city' ? { cars: 1 } : {}, key === 'harbor' ? { sparkle: [540, 600] } : {}, key === 'volcano' ? { sparkle: [560, 620] } : {}, key === 'creek' ? { sparkle: [556, 600] } : {},
        (key === 'farm' || key === 'windmill' || key === 'range' || key === 'creek') && tod === 'day' ? { pollen: 1 } : {}, key === 'desert' && !t.dark ? { vultures: 1, heat: 1 } : {});
  if(fixed && fixed.life) S.life = fixed.life;
  return S;
}
window.SkyShieldScenes = { sceneFor, skyGrad, SCENE_CSS };
})();
