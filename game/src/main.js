// main.js — The Saltglass Angler: state, casting, bite timing, the reel
// fight, economy, screens and input. Art lives in art.js, data in data.js,
// sound in audio.js. Vanilla JS, no libraries, no network.
//
// Core loop (design notes): read the water (spot + time + weather) -> choose
// bait -> charge the cast for distance -> tell nibble from bite -> win the
// tension fight -> sell, upgrade, unlock deeper water. Seven days to earn
// 800 coins and relight the lighthouse.

import { SPECIES, SPOTS, BAITS, RODS, REELS, TIMES, WEATHERS, RARITY_NAMES, RARITY_COLORS, GOAL_COINS, GOAL_DAYS, CASTS_PER_DAY } from './data.js';
import { drawScene, drawFish, roundRect, W, H, WATER_Y } from './art.js';
import { ensureAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const c = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seedParam = params.get('seed');
let seed = (seedParam ? parseInt(seedParam, 10) : Date.now()) >>> 0;
function rng() { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let z = Math.imul(seed ^ (seed >>> 15), 1 | seed); z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z; return ((z ^ (z >>> 14)) >>> 0) / 4294967296; }
const rand = (a, b) => a + rng() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const S = {
  phase: 'title', overlay: null, t: 0, shot: params.get('shot'),
  day: 1, castsLeft: CASTS_PER_DAY, castsUsed: 0, timeIdx: 0,
  spot: 0, bait: 0, rod: 0, reel: 0,
  coins: 30, totalEarned: 0, basket: [], dayEarned: 0, dayCaught: 0,
  journal: {}, // id -> {count, best}
  weather: WEATHERS[0], charge: 0, chargeDir: 1, holding: false,
  bobber: null, castAnim: null, zone: 1,
  biteIn: 0, nibbleIn: 0, nibbling: 0, biteWindow: 0, biteTotal: 1,
  fish: null, dist: 0, distMax: 100, tension: 0, danger: 0, slack: 0,
  surge: 'calm', surgeIn: 2, hookQuality: '',
  caughtFish: null, msg: '', msgT: 0, shake: 0, buttons: [],
  particles: [], ripples: [], floaters: [], rodTip: { x: 406, y: 240 },
  lighthouseLit: false, won: false, reelTickIn: 0, stats: { casts: 0, caught: 0, escaped: 0, perfect: 0 },
};
Object.defineProperty(S, 'spotDef', { get() { return SPOTS[this.spot]; } });
window.__game = S;

function say(msg, dur = 2.6) { S.msg = msg; S.msgT = dur; document.getElementById('status').textContent = msg; }
function burst(x, y, n, color, speed = 160, grav = 320) {
  for (let i = 0; i < n; i++) {
    const a = rand(-Math.PI, 0), v = rand(speed * 0.3, speed);
    S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.4, 0.95), max: 0.95, color, r: rand(2, 4.6), grav });
  }
}
function floater(x, y, text, color = '#fff', size = 26) { S.floaters.push({ x, y, text, color, size, life: 1.6 }); }
function ripple(x, y, big = false) { S.ripples.push({ x, y, r: big ? 14 : 7, life: 1 }); }

function newDay() {
  S.castsLeft = CASTS_PER_DAY; S.castsUsed = 0; S.timeIdx = 0;
  S.dayEarned = 0; S.dayCaught = 0;
  S.weather = WEATHERS[Math.floor(rng() * WEATHERS.length)];
  S.phase = 'idle'; S.overlay = null; S.bobber = null; S.fish = null; sfx.gull();
  say(`Day ${S.day} — ${S.weather.name}. ${S.weather.note}`, 4);
}
function basketValue() { return S.basket.reduce((s, f) => s + f.value, 0); }
function sellBasket() {
  const v = basketValue();
  if (v > 0) { S.coins += v; S.totalEarned += v; S.dayEarned += v; S.basket = []; sfx.coin(); }
  return v;
}

// ---------- species selection ----------
function pickSpecies() {
  const bait = BAITS[S.bait];
  const pool = SPECIES.filter(sp => sp.spots.includes(S.spot));
  const weights = pool.map(sp => {
    // Dampened exponents (2026-12-13 rebalance): bait/weather/zone shift the
    // odds without compounding into certainty — legendary stays under ~3%
    // even with the best bait in deep night water. Zone preference means
    // near/mid casts have their own quarry, so deep is not strictly dominant.
    let w = [100, 28, 2.8, 0.45, 0.06][sp.rarity];
    w *= Math.pow(bait.rare, sp.rarity * 0.55) * Math.pow(S.weather.rare, sp.rarity * 0.55);
    w *= Math.pow(1 + S.zone * 0.4, Math.max(0, sp.rarity - 1) * 0.7); // far casts favour rare fish
    const zd = Math.abs(sp.zone - S.zone);
    w *= zd === 0 ? 2.4 : zd === 1 ? 1 : 0.35;              // each species haunts its own depth
    if (!sp.times.includes(S.timeIdx)) w *= sp.rarity >= 3 ? 0.15 : 0.55; // off-hours: scarce, not impossible
    return w;
  });
  let total = weights.reduce((a, b) => a + b, 0), roll = rng() * total, sp = pool[0];
  for (let i = 0; i < pool.length; i++) { roll -= weights[i]; if (roll <= 0) { sp = pool[i]; break; } }
  const sizeRatio = Math.pow(rng(), 1.6);                    // big ones are rare
  const kg = (sp.kg[0] + (sp.kg[1] - sp.kg[0]) * sizeRatio) * bait.size;
  const value = Math.max(2, Math.round(sp.value * (0.65 + sizeRatio * 1.15) * (0.95 + S.zone * 0.05) * Math.sqrt(bait.size)));
  return { species: sp, kg: Math.round(kg * 100) / 100, value, sizeRatio };
}

// ---------- flow ----------
function startCharge() {
  if (S.phase !== 'idle' || S.overlay) return;
  const bait = BAITS[S.bait];
  if (S.coins < bait.cost) { say(`Not enough coins for ${bait.name}. Switching to Bread Crumb.`); S.bait = 0; sfx.denied(); return; }
  S.phase = 'charging'; S.charge = 0; S.chargeDir = 1;
}
function releaseCast() {
  if (S.phase !== 'charging') return;
  const bait = BAITS[S.bait];
  S.coins -= bait.cost;
  S.castsLeft--; S.castsUsed++; S.stats.casts++;
  S.timeIdx = Math.min(4, Math.floor((S.castsUsed - 1) / 2)); // 2 casts per phase, dawn..night
  const power = S.charge * RODS[S.rod].cast;
  S.zone = power < 38 ? 0 : power < 74 ? 1 : 2;
  const tx = clamp(450 + power * 5.6, 470, 1160);
  S.castAnim = { t: 0, dur: 0.72, x0: S.rodTip.x, y0: S.rodTip.y, x1: tx, y1: WATER_Y + 34 + S.zone * 42 };
  S.phase = 'casting'; sfx.cast();
}
function landBobber() {
  const a = S.castAnim;
  S.bobber = { x: a.x1, y: a.y1 };
  S.castAnim = null; S.phase = 'waiting';
  ripple(a.x1, a.y1, true); burst(a.x1, a.y1, 16, '#dff4f8', 130);
  sfx.plip(S.zone === 2);
  const bait = BAITS[S.bait];
  S.biteIn = rand(2.6, 6.2) / (bait.bite * S.weather.bite);
  S.nibbleIn = rand(0.9, 2.0); S.nibbling = 0;
  say(['A short cast, close to the reeds.', 'A clean cast to mid-water.', 'A long cast into the deep water!'][S.zone], 2);
}
function startBite() {
  S.phase = 'bite';
  S.biteTotal = S.biteWindow = RODS[S.rod].window;
  S.fish = pickSpecies();
  sfx.bite(); S.shake = Math.max(S.shake, 0.35);
  ripple(S.bobber.x, S.bobber.y, true); burst(S.bobber.x, S.bobber.y, 22, '#ffffff', 190);
}
function hookSet() {
  const frac = S.biteWindow / S.biteTotal;
  S.hookQuality = frac > 0.62 ? 'PERFECT HOOK!' : frac > 0.3 ? 'Hooked!' : 'Just barely hooked!';
  S.lastPerfect = frac > 0.62;
  if (S.lastPerfect) S.stats.perfect++;
  S.phase = 'fight';
  S.distMax = S.dist = 46 + S.zone * 20 + S.fish.species.fight * 14;
  S.tension = frac > 0.62 ? 18 : 34; S.danger = 0; S.slack = 0;
  S.surge = 'calm'; S.surgeIn = rand(1.4, 2.4);
  sfx.hook(frac > 0.62);
  floater(S.bobber.x, S.bobber.y - 90, S.hookQuality, frac > 0.62 ? '#f2c14e' : '#ffffff', 30);
  burst(S.bobber.x, S.bobber.y, 26, '#dff4f8', 220);
}
function loseFish(why) {
  S.stats.escaped++;
  say(why, 3.2); S.fish = null; S.bobber = null;
  endCast();
}
function landFish() {
  const f = S.fish, sp = f.species;
  const isNew = !S.journal[sp.id];
  S.journal[sp.id] = S.journal[sp.id] || { count: 0, best: 0 };
  S.journal[sp.id].count++;
  S.journal[sp.id].best = Math.max(S.journal[sp.id].best, f.kg);
  if (S.lastPerfect) { f.value = Math.round(f.value * 1.15); }
  S.basket.push(f); S.dayCaught++; S.stats.caught++;
  if (isNew) { S.coins += 15; S.totalEarned += 15; S.dayEarned += 15; }
  S.caughtFish = { ...f, isNew };
  S.phase = 'caught'; S.fish = null;
  sfx.splash(); sfx.catchFanfare(sp.rarity);
  burst(430, WATER_Y - 60, 34 + sp.rarity * 14, RARITY_COLORS[sp.rarity], 260);
  if (isNew) floater(640, 150, 'NEW SPECIES IN THE JOURNAL!', '#f2c14e', 30);
}
function endCast() {
  S.bobber = null; S.caughtFish = null;
  if (S.castsLeft <= 0) {
    const sold = sellBasket();
    S.phase = 'dayend'; sfx.dayEnd();
    if (!S.won && S.totalEarned >= GOAL_COINS && S.day <= GOAL_DAYS) { S.won = true; S.lighthouseLit = true; }
    say(`Day ${S.day} done. Sold the basket for ${sold} coins.`, 4);
  } else S.phase = 'idle';
}

// ---------- update ----------
function update(dt) {
  S.t += dt;
  if (S.msgT > 0) S.msgT -= dt;
  S.shake = Math.max(0, S.shake - dt * 1.6);
  for (const p of S.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; }
  S.particles = S.particles.filter(p => p.life > 0);
  for (const r of S.ripples) { r.r += dt * 46; r.life -= dt * 0.8; }
  S.ripples = S.ripples.filter(r => r.life > 0);
  for (const f of S.floaters) { f.y -= dt * 34; f.life -= dt; }
  S.floaters = S.floaters.filter(f => f.life > 0);
  if (S.shot) return; // staged screenshot scenes stay put

  if (S.phase === 'charging') {
    S.charge += S.chargeDir * dt * 105;
    if (S.charge >= 100) { S.charge = 100; S.chargeDir = -1; }
    if (S.charge <= 4 && S.chargeDir < 0) S.chargeDir = 1;
  } else if (S.phase === 'casting') {
    S.castAnim.t += dt;
    if (S.castAnim.t >= S.castAnim.dur) landBobber();
  } else if (S.phase === 'waiting') {
    S.biteIn -= dt; S.nibbleIn -= dt;
    if (S.nibbling > 0) S.nibbling -= dt;
    if (S.nibbleIn <= 0 && S.biteIn > 0.7) {
      S.nibbling = 0.45; S.nibbleIn = rand(1.1, 2.6);
      ripple(S.bobber.x, S.bobber.y); sfx.nibble();
    }
    if (S.biteIn <= 0) startBite();
  } else if (S.phase === 'bite') {
    S.biteWindow -= dt;
    if (S.biteWindow <= 0) loseFish('Too slow — it spat the hook and was gone.');
  } else if (S.phase === 'fight') updateFight(dt);
}

function updateFight(dt) {
  const sp = S.fish.species, rod = RODS[S.rod], reel = REELS[S.reel];
  S.surgeIn -= dt;
  // Four-state surge cycle: calm -> warn -> surge -> tired -> calm.
  if (S.surgeIn <= 0) {
    if (S.surge === 'calm') { S.surge = 'warn'; S.surgeIn = 0.65; }
    else if (S.surge === 'warn') { S.surge = 'surge'; S.surgeIn = rand(0.8, 1.3) * sp.fight; sfx.surge(); S.shake = Math.max(S.shake, 0.3); }
    else if (S.surge === 'surge') { S.surge = 'tired'; S.surgeIn = rand(1.0, 1.7); }
    else { S.surge = 'calm'; S.surgeIn = rand(1.2, 2.2) / sp.fight; }
  }
  const surgeMul = S.surge === 'surge' ? 2.1 : S.surge === 'tired' ? 0.45 : 1;
  if (S.holding) {
    S.dist -= dt * 13.5 * reel.speed * (S.surge === 'tired' ? 1.5 : 1);
    S.tension += dt * (17 + sp.fight * 13) * surgeMul / rod.tension;
    S.slack = Math.max(0, S.slack - dt * 2);
    S.reelTickIn -= dt;
    if (S.reelTickIn <= 0) { S.reelTickIn = 0.09; sfx.reelTick(); }
    if (rng() < dt * 9) ripple(fishPos().x, WATER_Y + 26);
  } else {
    S.tension -= dt * 30;
    S.dist += dt * (S.surge === 'surge' ? 7.5 * sp.fight : 1.6);
    if (S.tension < 14) S.slack += dt; else S.slack = Math.max(0, S.slack - dt);
  }
  if (S.surge === 'surge' && !S.holding) S.tension += dt * 6 * sp.fight / rod.tension;
  S.tension = clamp(S.tension, 0, 100);
  S.dist = clamp(S.dist, 0, S.distMax + 26);
  if (S.tension >= 99) { S.danger += dt; if (S.danger > 0.55) { sfx.snap(); S.shake = 0.7; return loseFish('The line snapped! Ease off when it surges.'); } }
  else S.danger = Math.max(0, S.danger - dt * 2);
  if (S.slack > 2.6) return loseFish('Too much slack — it shook the hook free.');
  if (S.dist >= S.distMax + 25) return loseFish('It ran for the deep and took the line with it.');
  if (S.dist <= 0) landFish();
}
function fishPos() {
  const frac = S.distMax ? S.dist / S.distMax : 0;
  const x = 400 + frac * (S.bobber ? S.bobber.x - 400 : 420);
  const leap = S.surge === 'surge' ? Math.abs(Math.sin(S.t * 5.2)) * 46 : Math.sin(S.t * 2.4) * 7;
  return { x, y: WATER_Y + 30 - leap, frac };
}

// ---------- drawing ----------
function text(str, x, y, size = 20, color = '#fff', align = 'left', weight = 'bold') {
  c.font = `${weight} ${size}px Georgia, serif`; c.textAlign = align; c.textBaseline = 'middle';
  c.fillStyle = 'rgba(8,26,36,.55)'; c.fillText(str, x + 2, y + 2);
  c.fillStyle = color; c.fillText(str, x, y);
}
function panel(x, y, w, h, fill = 'rgba(10,34,48,.88)') {
  c.fillStyle = fill; roundRect(c, x, y, w, h, 16); c.fill();
  c.strokeStyle = 'rgba(242,193,78,.65)'; c.lineWidth = 2; roundRect(c, x, y, w, h, 16); c.stroke();
}
function button(x, y, w, h, label, action, opts = {}) {
  const dis = opts.disabled;
  c.fillStyle = dis ? 'rgba(70,84,94,.85)' : opts.active ? '#c96a2e' : 'rgba(18,64,84,.92)';
  roundRect(c, x, y, w, h, 10); c.fill();
  c.strokeStyle = opts.active ? '#f2c14e' : 'rgba(255,255,255,.35)'; c.lineWidth = 2;
  roundRect(c, x, y, w, h, 10); c.stroke();
  text(label, x + w / 2, y + h / 2, opts.size || 18, dis ? '#9fb2ba' : '#fff', 'center');
  if (!dis) S.buttons.push({ x, y, w, h, action });
}
function drawLine() {
  const tip = S.rodTip;
  c.strokeStyle = S.phase === 'fight' && S.tension > 78 ? '#ff7a5c' : 'rgba(255,255,255,.9)';
  c.lineWidth = S.phase === 'fight' ? 2.6 : 1.8;
  c.beginPath(); c.moveTo(tip.x, tip.y);
  if (S.phase === 'casting' && S.castAnim) {
    const a = S.castAnim, k = a.t / a.dur;
    const x = a.x0 + (a.x1 - a.x0) * k, y = a.y0 + (a.y1 - a.y0) * k - Math.sin(k * Math.PI) * 150;
    c.quadraticCurveTo((tip.x + x) / 2, Math.min(tip.y, y) - 30, x, y);
    c.stroke(); drawBobber(x, y);
  } else if (S.bobber && ['waiting', 'bite'].includes(S.phase)) {
    const dip = S.phase === 'bite' ? 13 : S.nibbling > 0 ? 6 + Math.sin(S.t * 26) * 3 : Math.sin(S.t * 2.2) * 3;
    c.quadraticCurveTo((tip.x + S.bobber.x) / 2, Math.min(tip.y, S.bobber.y) + 46, S.bobber.x, S.bobber.y + dip);
    c.stroke(); drawBobber(S.bobber.x, S.bobber.y + dip);
    if (S.phase === 'bite') {
      const k = S.biteWindow / S.biteTotal;
      c.strokeStyle = '#f2c14e'; c.lineWidth = 5;
      c.beginPath(); c.arc(S.bobber.x, S.bobber.y - 58, 30, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); c.stroke();
      text('!', S.bobber.x, S.bobber.y - 58, 46, '#ffdf6b', 'center');
      text('STRIKE!', S.bobber.x, S.bobber.y - 112, 30, '#ffdf6b', 'center');
    } else if (S.nibbling > 0) text('...', S.bobber.x, S.bobber.y - 44, 30, 'rgba(255,255,255,.85)', 'center');
  } else if (S.phase === 'fight' && S.fish) {
    const fp = fishPos();
    const sag = 60 - S.tension * 0.55;
    c.quadraticCurveTo((tip.x + fp.x) / 2, Math.min(tip.y, fp.y) + Math.max(4, sag), fp.x, fp.y);
    c.stroke();
    const size = 90 + S.fish.sizeRatio * 90 + S.fish.species.rarity * 12;
    drawFish(c, S.fish.species, fp.x, fp.y, size, -1, S.t * (S.surge === 'surge' ? 16 : 8));
    if (S.surge === 'warn') text('IT IS ABOUT TO SURGE — EASE OFF!', 640, 128, 30, '#ffb35c', 'center');
    if (S.surge === 'surge') text('SURGE!', fp.x, fp.y - 84, 32, '#ff7a5c', 'center');
    if (S.surge === 'tired') text('It is tiring — reel now!', 640, 128, 27, '#9fe8a8', 'center');
  } else if (S.phase === 'caught' && S.caughtFish) {
    const f = S.caughtFish, swing = Math.sin(S.t * 2.6) * 0.16;
    const fx = 452 + Math.sin(S.t * 2.6) * 14, fy = WATER_Y - 118;
    c.quadraticCurveTo((tip.x + fx) / 2, tip.y + 40, fx, fy - 34);
    c.stroke();
    c.save(); c.translate(fx, fy); c.rotate(swing - 0.5);
    drawFish(c, f.species, 0, 0, 118 + f.sizeRatio * 84, 1, S.t * 13);
    c.restore();
  } else {
    const sway = Math.sin(S.t * 1.7) * 7;
    c.quadraticCurveTo(tip.x + 46, tip.y + 74, tip.x + 66 + sway, tip.y + 128);
    c.stroke(); drawBobber(tip.x + 66 + sway, tip.y + 132);
  }
}
function drawBobber(x, y) {
  c.fillStyle = '#e8e2d4'; c.beginPath(); c.arc(x, y, 9, 0, 7); c.fill();
  c.fillStyle = '#d93b2e'; c.beginPath(); c.arc(x, y, 9, Math.PI, 7); c.fill();
  c.fillRect(x - 1.6, y - 17, 3.2, 9);
}
function drawHUD() {
  c.fillStyle = 'rgba(8,30,44,.82)'; c.fillRect(0, 0, W, 54);
  c.fillStyle = 'rgba(242,193,78,.8)'; c.fillRect(0, 54, W, 2);
  text(`Day ${S.day}${S.day <= GOAL_DAYS ? ' / ' + GOAL_DAYS : ''} · ${TIMES[S.timeIdx]}`, 18, 27, 21);
  text(S.weather.name, 268, 27, 18, '#bfe0ea');
  text(`Coins ${S.coins}`, 470, 27, 21, '#f2c14e');
  text(`Basket ${S.basket.length} fish · ${basketValue()}c`, 620, 27, 19, '#bfe0ea');
  text(`Casts left ${S.castsLeft}`, 902, 27, 19);
  // goal progress
  text(`Lighthouse ${Math.min(S.totalEarned, GOAL_COINS)}/${GOAL_COINS}c`, 1052, 18, 15, '#f2c14e');
  c.fillStyle = 'rgba(255,255,255,.22)'; roundRect(c, 1052, 30, 208, 11, 5); c.fill();
  c.fillStyle = '#f2c14e'; roundRect(c, 1052, 30, 208 * clamp(S.totalEarned / GOAL_COINS, 0, 1), 11, 5); c.fill();
  if (S.msgT > 0 && S.msg) {
    const w = Math.min(900, 60 + S.msg.length * 10.5);
    panel(640 - w / 2, 66, w, 42, 'rgba(8,30,44,.78)');
    text(S.msg, 640, 87, 20, '#fff', 'center');
  }
}
function drawBottomBar() {
  if (S.phase === 'title') return;
  const barOff = !!S.overlay; // overlay open: bottom bar must not take clicks through it
  c.fillStyle = 'rgba(8,30,44,.82)'; c.fillRect(0, H - 64, W, 64);
  SPOTS.forEach((sp, i) => {
    const locked = S.day < sp.unlockDay;
    button(16 + i * 196, H - 54, 186, 44, locked ? `${sp.name} · Day ${sp.unlockDay}` : sp.name,
      () => { if (S.phase === 'idle') { S.spot = i; say(`${sp.name} — ${sp.note}`, 2.6); } },
      { active: S.spot === i, disabled: locked || S.phase !== 'idle' || barOff, size: 16 });
  });
  button(616, H - 54, 208, 44, `Bait: ${BAITS[S.bait].name}${BAITS[S.bait].cost ? ' ' + BAITS[S.bait].cost + 'c' : ''}`,
    () => { if (S.phase === 'idle') { S.bait = (S.bait + 1) % BAITS.length; say(`${BAITS[S.bait].name} — ${BAITS[S.bait].note}`, 2.4); } },
    { disabled: S.phase !== 'idle' || barOff, size: 16 });
  button(836, H - 54, 150, 44, 'Shop (S)', () => { if (S.phase === 'idle') S.overlay = S.overlay === 'shop' ? null : 'shop'; }, { disabled: S.phase !== 'idle' || barOff });
  button(998, H - 54, 170, 44, `Journal (J) ${Object.keys(S.journal).length}/12`, () => { if (S.phase === 'idle') S.overlay = S.overlay === 'journal' ? null : 'journal'; }, { disabled: S.phase !== 'idle' || barOff, size: 16 });
  const hints = {
    idle: 'Hold SPACE / mouse to charge the cast, release to throw. 1-3 waters · B bait',
    charging: 'Release in the gold zone for the deep water!',
    casting: '', waiting: 'Wait for the real bite — nibbles are lies. SPACE / click to strike.',
    bite: 'NOW! SPACE / click!', fight: 'HOLD to reel · RELEASE to ease the tension. Never reel through a surge.',
    caught: 'Click / ENTER to keep fishing.', dayend: 'Click / ENTER for the next day.',
  };
  if (hints[S.phase] && !S.overlay) text(hints[S.phase], 640, H - 82, 19, 'rgba(255,255,255,.94)', 'center');
}
function drawCharge() {
  if (S.phase !== 'charging') return;
  const x = 430, y = H - 150, w = 560;
  panel(x - 16, y - 34, w + 32, 66);
  text('CAST POWER', x, y - 14, 16, '#bfe0ea');
  c.fillStyle = 'rgba(255,255,255,.18)'; roundRect(c, x, y, w, 20, 8); c.fill();
  // Gold zone tracks the rod: a longer cast multiplier reaches deep water
  // at lower charge, and the bar must say so.
  const castMul = RODS[S.rod].cast;
  const deepAt = Math.min(1, 74 / (100 * castMul)), midAt = Math.min(1, 38 / (100 * castMul));
  c.fillStyle = 'rgba(242,193,78,.85)'; c.fillRect(x + w * deepAt, y, w * (1 - deepAt), 20);
  const grad = c.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#5aa7e8'); grad.addColorStop(0.7, '#7fc97f'); grad.addColorStop(1, '#f2c14e');
  c.fillStyle = grad; roundRect(c, x, y, w * S.charge / 100, 20, 8); c.fill();
  text('near', x + w * midAt / 2, y + 34, 14, '#bfe0ea', 'center');
  text('mid-water', x + w * (midAt + deepAt) / 2, y + 34, 14, '#bfe0ea', 'center');
  text('DEEP — rare fish', x + w * (deepAt + 1) / 2, y + 34, 14, '#f2c14e', 'center');
}
function drawFightMeters() {
  if (S.phase !== 'fight' || !S.fish) return;
  const x = 330, w = 620, y = H - 168;
  panel(x - 18, y - 58, w + 36, 118);
  text(`${S.fish.species.name} · ${S.fish.kg.toFixed(2)} kg`, x, y - 36, 20, RARITY_COLORS[S.fish.species.rarity]);
  text(`distance ${Math.max(0, Math.round(S.dist))} m`, x + w, y - 36, 18, '#bfe0ea', 'right');
  // distance bar
  c.fillStyle = 'rgba(255,255,255,.16)'; roundRect(c, x, y - 20, w, 14, 7); c.fill();
  c.fillStyle = '#5aa7e8'; roundRect(c, x, y - 20, w * clamp(1 - S.dist / (S.distMax + 26), 0, 1), 14, 7); c.fill();
  // tension bar
  text('LINE TENSION', x, y + 12, 15, '#bfe0ea');
  c.fillStyle = 'rgba(255,255,255,.16)'; roundRect(c, x, y + 24, w, 20, 8); c.fill();
  const tc = S.tension > 80 ? '#ff5c3d' : S.tension > 58 ? '#f2a03d' : '#7fc97f';
  c.fillStyle = tc; roundRect(c, x, y + 24, w * S.tension / 100, 20, 8); c.fill();
  c.fillStyle = 'rgba(255,60,40,.5)'; c.fillRect(x + w * 0.9, y + 24, w * 0.1, 20);
  if (S.danger > 0) text('THE LINE IS ABOUT TO SNAP!', 640, y + 58, 22, '#ff7a5c', 'center');
  else if (S.slack > 1.2) text('Too slack — it will shake free!', 640, y + 58, 20, '#ffb35c', 'center');
}
function drawCaughtCard() {
  if (S.phase !== 'caught' || !S.caughtFish) return;
  const f = S.caughtFish, sp = f.species;
  panel(760, 150, 430, 300);
  text('CAUGHT!', 975, 186, 34, '#f2c14e', 'center');
  drawFish(c, sp, 975, 268, 172, 1, S.t * 9);
  text(sp.name, 975, 336, 30, RARITY_COLORS[sp.rarity], 'center');
  text(`${RARITY_NAMES[sp.rarity]} · ${f.kg.toFixed(2)} kg · worth ${f.value} coins`, 975, 370, 19, '#fff', 'center');
  text(`"${sp.blurb}"`, 975, 400, 16, '#bfe0ea', 'center', 'italic');
  if (f.isNew) text('First of its kind! +15c discovery bonus', 975, 428, 17, '#f2c14e', 'center');
}
function drawShop() {
  panel(300, 78, 680, 556);
  text('Harbour Shop', 640, 114, 34, '#f2c14e', 'center');
  text(`Coins ${S.coins} · Basket ${S.basket.length} fish worth ${basketValue()}c`, 640, 146, 19, '#bfe0ea', 'center');
  text('Spending coins never dims the lighthouse — progress counts all you earn.', 640, 170, 15, '#9fe8a8', 'center', 'italic');
  button(470, 186, 340, 42, `Sell the whole basket (+${basketValue()}c)`, () => { const v = sellBasket(); say(v ? `Sold for ${v} coins.` : 'The basket is empty.'); }, { disabled: !S.basket.length });
  let y = 240;
  text('RODS', 340, y, 17, '#f2c14e'); y += 12;
  RODS.forEach((r, i) => {
    y += 36;
    const owned = i <= S.rod, next = i === S.rod + 1;
    text(`${r.name} — ${r.note}`, 340, y, 17, owned ? '#9fe8a8' : '#fff');
    if (next) button(830, y - 19, 118, 38, `${r.cost}c`, () => buy(() => { S.rod = i; }, r.cost, r.name), { disabled: S.coins < r.cost });
    else text(owned ? (i === S.rod ? 'in hand' : 'owned') : 'locked', 889, y, 16, '#9fb2ba', 'center');
  });
  y += 44; text('REELS', 340, y, 17, '#f2c14e'); y += 12;
  REELS.forEach((r, i) => {
    y += 36;
    const owned = i <= S.reel, next = i === S.reel + 1;
    text(`${r.name} — ${r.note}`, 340, y, 17, owned ? '#9fe8a8' : '#fff');
    if (next) button(830, y - 19, 118, 38, `${r.cost}c`, () => buy(() => { S.reel = i; }, r.cost, r.name), { disabled: S.coins < r.cost });
    else text(owned ? (i === S.reel ? 'fitted' : 'owned') : 'locked', 889, y, 16, '#9fb2ba', 'center');
  });
  button(560, 576, 160, 42, 'Close (S)', () => { S.overlay = null; });
}
function buy(apply, cost, name) {
  if (S.coins < cost) { sfx.denied(); return; }
  S.coins -= cost; apply(); sfx.buy(); say(`Bought the ${name}.`);
}
function drawJournal() {
  panel(190, 84, 900, 548);
  text(`Angler's Journal — ${Object.keys(S.journal).length} of 12 species`, 640, 120, 30, '#f2c14e', 'center');
  SPECIES.forEach((sp, i) => {
    const col = i % 4, row = (i / 4) | 0;
    const x = 250 + col * 215, y = 205 + row * 142;
    const rec = S.journal[sp.id];
    c.fillStyle = 'rgba(255,255,255,.07)'; roundRect(c, x - 96, y - 58, 192, 128, 12); c.fill();
    drawFish(c, sp, x, y - 16, 118, 1, S.t * 5 + i, rec ? 1 : 0.22);
    text(rec ? sp.name : '???', x, y + 28, 16, rec ? RARITY_COLORS[sp.rarity] : '#7d929c', 'center');
    if (rec) text(`${RARITY_NAMES[sp.rarity]} · x${rec.count} · best ${rec.best.toFixed(2)}kg`, x, y + 52, 13, '#bfe0ea', 'center', 'normal');
    else {
      // Locked entries still teach where and when to look.
      text(`${RARITY_NAMES[sp.rarity]} · ${SPOTS[sp.spots[0]].name}`, x, y + 48, 13, '#bfe0ea', 'center', 'normal');
      text(sp.times.map(t => TIMES[t]).join(' · '), x, y + 66, 12, '#8fb6c4', 'center', 'normal');
    }
  });
  button(560, 574, 160, 42, 'Close (J)', () => { S.overlay = null; });
}
function drawTitle() {
  c.fillStyle = 'rgba(6,24,38,.45)'; c.fillRect(0, 0, W, H);
  text('THE SALTGLASS ANGLER', 640, 150, 64, '#fff7e0', 'center');
  text('Seven days. Three waters. One dark lighthouse.', 640, 202, 25, '#f2c14e', 'center', 'italic');
  panel(340, 240, 600, 252);
  const lines = [
    'Hold SPACE or mouse to charge a cast — release for distance.',
    'Deep water hides rare fish. Nibbles are lies; strike the real bite.',
    'Hold to reel, release to ease. Never reel through a surge.',
    'Sell your basket, buy better gear, unlock deeper water.',
    `Earn ${GOAL_COINS} coins in ${GOAL_DAYS} days to relight the lighthouse.`,
  ];
  lines.forEach((l, i) => text(l, 640, 282 + i * 40, 20, '#eaf4f8', 'center', 'normal'));
  button(520, 524, 240, 56, 'Start fishing', () => { S.phase = 'idle'; newDay(); }, { size: 24 });
}
function drawDayEnd() {
  c.fillStyle = 'rgba(6,24,38,.5)'; c.fillRect(0, 0, W, H);
  panel(360, 150, 560, 400);
  if (S.won && S.day <= GOAL_DAYS) {
    text('THE LIGHTHOUSE BURNS AGAIN!', 640, 205, 34, '#f2c14e', 'center');
    text('Ships will find the harbour tonight because of your fish.', 640, 248, 19, '#eaf4f8', 'center', 'normal');
  } else text(`Day ${S.day} — the ledger`, 640, 205, 36, '#f2c14e', 'center');
  const rows = [
    ['Fish caught today', S.dayCaught], ['Earned today', S.dayEarned + ' coins'],
    ['Coins in pocket', S.coins], ['Earned all season', S.totalEarned + ' / ' + GOAL_COINS],
    ['Journal', Object.keys(S.journal).length + ' / 12 species'],
    ['Perfect hooks', S.stats.perfect], ['Fish that got away', S.stats.escaped],
  ];
  rows.forEach(([k, v], i) => { text(k, 440, 300 + i * 34, 20, '#bfe0ea'); text(String(v), 840, 300 + i * 34, 20, '#fff', 'right'); });
  if (S.day >= GOAL_DAYS && !S.won) text('The week is spent — but the water is still there. Keep fishing.', 640, 512, 17, '#ffb35c', 'center', 'italic');
  if (S.day >= GOAL_DAYS || S.won) {
    button(404, 566, 228, 50, `Begin Day ${S.day + 1}`, () => { S.day++; newDay(); }, { size: 21 });
    button(648, 566, 228, 50, 'New Game', () => resetGame(), { size: 21 });
  } else button(520, 566, 240, 50, `Begin Day ${S.day + 1}`, () => { S.day++; newDay(); }, { size: 22 });
}
function resetGame() {
  Object.assign(S, {
    day: 1, spot: 0, bait: 0, rod: 0, reel: 0, coins: 30, totalEarned: 0,
    basket: [], journal: {}, lighthouseLit: false, won: false, holding: false,
    stats: { casts: 0, caught: 0, escaped: 0, perfect: 0 },
  });
  newDay();
}
function draw() {
  S.buttons = [];
  c.save();
  if (S.shake > 0) c.translate(rand(-1, 1) * S.shake * 9, rand(-1, 1) * S.shake * 7);
  drawScene(c, S, S.t);
  for (const r of S.ripples) {
    c.strokeStyle = `rgba(255,255,255,${0.55 * r.life})`; c.lineWidth = 2.4;
    c.beginPath(); c.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, 7); c.stroke();
  }
  drawLine();
  for (const p of S.particles) {
    c.globalAlpha = clamp(p.life / p.max, 0, 1); c.fillStyle = p.color;
    c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  for (const f of S.floaters) text(f.text, f.x, f.y, f.size, f.color, 'center');
  c.restore();
  if (S.phase !== 'title') drawHUD();
  drawCharge(); drawFightMeters(); drawCaughtCard(); drawBottomBar();
  if (S.overlay === 'shop') drawShop();
  if (S.overlay === 'journal') drawJournal();
  if (S.phase === 'title') drawTitle();
  if (S.phase === 'dayend') drawDayEnd();
}

// ---------- input ----------
function press() {
  ensureAudio();
  if (S.phase === 'title') { S.phase = 'idle'; newDay(); return; }
  if (S.overlay) return;
  if (S.phase === 'idle') startCharge();
  else if (S.phase === 'waiting') {
    if (S.nibbling > 0) { S.biteIn += rand(1.2, 2.2); S.nibbling = 0; say('You struck at a nibble and scared it off. Wait for the real bite.', 2.6); sfx.plip(); }
    else say('Nothing yet. Patience...', 1.4);
  } else if (S.phase === 'bite') hookSet();
  else if (S.phase === 'caught') endCast();
  else if (S.phase === 'dayend') { S.day++; newDay(); }
}
function release() { if (S.phase === 'charging') releaseCast(); }
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
function hitButton(p) {
  return [...S.buttons].reverse().find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
}
canvas.addEventListener('mousedown', (e) => {
  ensureAudio();
  const b = hitButton(canvasPos(e));
  if (b) { b.action(); return; }
  S.holding = true; press();
});
addEventListener('mouseup', () => { S.holding = false; release(); });
canvas.addEventListener('touchstart', (e) => {
  e.preventDefault(); ensureAudio();
  const b = hitButton(canvasPos(e.touches[0]));
  if (b) { b.action(); return; }
  S.holding = true; press();
}, { passive: false });
addEventListener('touchend', () => { S.holding = false; release(); });
addEventListener('blur', () => {
  S.holding = false;
  if (S.phase === 'charging') { S.phase = 'idle'; S.charge = 0; } // cancel, don't cast blind
});
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  ensureAudio();
  if (e.code === 'Space') { e.preventDefault(); S.holding = true; press(); }
  else if (e.code === 'Enter') press();
  else if (e.code === 'KeyS' && S.phase === 'idle') S.overlay = S.overlay === 'shop' ? null : 'shop';
  else if (e.code === 'KeyJ' && S.phase === 'idle') S.overlay = S.overlay === 'journal' ? null : 'journal';
  else if (e.code === 'Escape') S.overlay = null;
  else if (e.code === 'KeyB' && S.phase === 'idle' && !S.overlay) { S.bait = (S.bait + 1) % BAITS.length; say(`${BAITS[S.bait].name} — ${BAITS[S.bait].note}`, 2.4); }
  else if (['Digit1', 'Digit2', 'Digit3'].includes(e.code) && S.phase === 'idle' && !S.overlay) {
    const i = +e.code.slice(-1) - 1;
    if (S.day >= SPOTS[i].unlockDay) { S.spot = i; say(`${SPOTS[i].name} — ${SPOTS[i].note}`, 2.6); }
    else say(`${SPOTS[i].name} opens on Day ${SPOTS[i].unlockDay}.`, 2.2);
  }
});
addEventListener('keyup', (e) => { if (e.code === 'Space') { S.holding = false; release(); } });

// ---------- staged screenshot scenes (?shot=...) ----------
function stageShot(name) {
  S.day = 3; S.coins = 214; S.totalEarned = 486; S.castsLeft = 6; S.castsUsed = 4;
  S.journal = { minnow: { count: 4, best: 0.28 }, perch: { count: 3, best: 0.81 }, dace: { count: 2, best: 0.6 }, mullet: { count: 2, best: 1.9 }, bream: { count: 1, best: 1.4 }, pike: { count: 1, best: 3.2 }, mackerel: { count: 2, best: 1.1 } };
  S.basket = [{ species: SPECIES[3], kg: 1.62, value: 19, sizeRatio: 0.6 }, { species: SPECIES[6], kg: 0.94, value: 22, sizeRatio: 0.5 }];
  if (name === 'fight') {
    S.spot = 1; S.timeIdx = 3; S.weather = WEATHERS[1]; S.phase = 'fight'; S.zone = 2;
    S.bobber = { x: 920, y: WATER_Y + 118 };
    S.fish = { species: SPECIES[5], kg: 3.84, value: 52, sizeRatio: 0.8 };
    S.distMax = 92; S.dist = 44; S.tension = 67; S.surge = 'surge'; S.holding = true;
    say('A Reed Pike, deep-hooked and furious!', 99);
  } else if (name === 'cast') {
    S.spot = 0; S.timeIdx = 0; S.weather = WEATHERS[0]; S.phase = 'waiting'; S.zone = 1;
    S.bobber = { x: 790, y: WATER_Y + 76 }; S.nibbling = 0.4;
    say('Dawn on the Reed Shallows. Something is tasting the bait...', 99);
  } else if (name === 'shop') {
    S.spot = 1; S.timeIdx = 2; S.phase = 'idle'; S.overlay = 'shop'; S.rod = 1; S.reel = 1;
  } else if (name === 'catch') {
    S.spot = 2; S.timeIdx = 4; S.weather = WEATHERS[3]; S.phase = 'caught'; S.zone = 2;
    S.caughtFish = { species: SPECIES[9], kg: 2.91, value: 118, sizeRatio: 0.8, isNew: true };
    S.journal.ember = undefined; delete S.journal.ember;
    S.journal.koi = { count: 1, best: 2.91 };
    say('Night water pays those who wait.', 99);
  }
  S.t = 12.4;
}
if (S.shot) stageShot(S.shot);

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05); last = now;
  update(dt); draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
