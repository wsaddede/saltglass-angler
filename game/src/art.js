// art.js — all canvas artwork: sky, water, pier, angler, fish species.
// Flat vector shapes drawn in code; no image files, no emoji.

export const W = 1280, H = 720, WATER_Y = 430;

const SKIES = [
  ['#f7b267', '#fde8c8'], ['#8ec9e8', '#e8f4f8'], ['#6db9e8', '#dff2fb'],
  ['#e87a5d', '#f9d976'], ['#1d2a52', '#4a5a8c'],
];
const SUN_POS = [[300, 330], [640, 150], [900, 100], [1010, 320], [1040, 110]];

export function drawScene(c, S, t) {
  const spot = S.spotDef, time = S.timeIdx;
  const sky = c.createLinearGradient(0, 0, 0, WATER_Y);
  sky.addColorStop(0, SKIES[time][0]); sky.addColorStop(1, SKIES[time][1]);
  c.fillStyle = sky; c.fillRect(0, 0, W, WATER_Y);
  // sun / moon
  const [sx, sy] = SUN_POS[time];
  if (time === 4) {
    c.fillStyle = '#f4f1de'; c.beginPath(); c.arc(sx, sy, 34, 0, 7); c.fill();
    c.fillStyle = SKIES[4][0]; c.beginPath(); c.arc(sx + 16, sy - 8, 30, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 70; i++) { const x = (i * 173) % W, y = (i * 97) % 300; c.fillRect(x, y, 2, 2); }
  } else {
    const g = c.createRadialGradient(sx, sy, 8, sx, sy, 130);
    g.addColorStop(0, 'rgba(255,240,190,.95)'); g.addColorStop(0.25, 'rgba(255,214,120,.75)'); g.addColorStop(1, 'rgba(255,214,120,0)');
    c.fillStyle = g; c.beginPath(); c.arc(sx, sy, 130, 0, 7); c.fill();
    c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(sx, sy, 34, 0, 7); c.fill();
  }
  // clouds
  c.fillStyle = time === 4 ? 'rgba(40,52,92,.8)' : 'rgba(255,255,255,.82)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * (4 + i)) % (W + 260)) - 130, cy = 52 + (i * 47) % 150, s = 0.7 + (i % 3) * 0.35;
    cloud(c, cx, cy, s);
  }
  // far hills + lighthouse
  c.fillStyle = time === 4 ? '#26355e' : '#7a9a8c';
  c.beginPath(); c.moveTo(0, WATER_Y);
  c.quadraticCurveTo(220, 300, 470, WATER_Y); c.quadraticCurveTo(760, 330, 1010, WATER_Y);
  c.quadraticCurveTo(1160, 360, W, WATER_Y); c.closePath(); c.fill();
  drawLighthouse(c, 1128, WATER_Y, S, t);
  // water
  const wat = c.createLinearGradient(0, WATER_Y, 0, H);
  wat.addColorStop(0, spot.water[0]); wat.addColorStop(1, spot.water[1]);
  c.fillStyle = wat; c.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun glitter path
  c.fillStyle = time === 4 ? 'rgba(220,230,255,.16)' : 'rgba(255,230,160,.26)';
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + (i * 37) % (H - WATER_Y - 16);
    const spread = 30 + (y - WATER_Y) * 0.55;
    const x = sx + Math.sin(i * 12.9898) * spread + Math.sin(t * 1.7 + i) * 6;
    c.fillRect(x, y, 9 + (i % 4) * 5, 2);
  }
  // surface wave lines
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2;
  for (let r = 0; r < 5; r++) {
    c.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = WATER_Y + 4 + r * 26 + Math.sin(x * 0.02 + t * 1.6 + r * 1.7) * 2.6;
      x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    c.stroke();
  }
  // underwater silhouettes drifting
  for (let i = 0; i < 7; i++) {
    const dir = i % 2 ? 1 : -1;
    const x = ((i * 211 + t * (14 + i * 3) * dir) % (W + 240) + W + 240) % (W + 240) - 120;
    const y = WATER_Y + 70 + (i * 53) % 180 + Math.sin(t + i * 2) * 7;
    c.save(); c.globalAlpha = 0.16; c.translate(x, y); c.scale(dir, 1);
    fishBody(c, 'slim', 54 + (i % 3) * 22, '#06222e', '#06222e', '#06222e', t * 6 + i);
    c.restore();
  }
  // spot dressing
  if (S.spot === 0) drawReeds(c, t);
  if (S.spot === 1) drawLanterns(c, t, time);
  if (S.spot === 2) drawMoonpool(c, t);
  drawPier(c, S, t);
  if (S.weather && S.weather.name === 'Warm rain') drawRain(c, t);
}

function cloud(c, x, y, s) {
  c.beginPath();
  c.ellipse(x, y, 62 * s, 20 * s, 0, 0, 7);
  c.ellipse(x - 38 * s, y + 6 * s, 40 * s, 15 * s, 0, 0, 7);
  c.ellipse(x + 42 * s, y + 5 * s, 44 * s, 16 * s, 0, 0, 7);
  c.fill();
}
function drawLighthouse(c, x, baseY, S, t) {
  c.save(); c.translate(x, baseY);
  c.fillStyle = '#4a4238'; c.beginPath(); c.moveTo(-46, 0); c.lineTo(52, 0); c.lineTo(30, -26); c.lineTo(-28, -26); c.closePath(); c.fill();
  for (let i = 0; i < 5; i++) {
    c.fillStyle = i % 2 ? '#c94f3d' : '#f2ead8';
    const w0 = 30 - i * 2.4, w1 = 30 - (i + 1) * 2.4, y0 = -26 - i * 34;
    c.beginPath(); c.moveTo(-w0, y0); c.lineTo(w0, y0); c.lineTo(w1, y0 - 34); c.lineTo(-w1, y0 - 34); c.closePath(); c.fill();
  }
  c.fillStyle = '#2e2a24'; c.fillRect(-17, -218, 34, 24);
  const lit = S.lighthouseLit; // dark until the goal is met — that is the story
  c.fillStyle = lit ? '#ffe89a' : '#8c94a0'; c.fillRect(-11, -213, 22, 15);
  if (lit) {
    const a = Math.sin(t * 0.45) * 0.5 + 2.6;
    const g = c.createLinearGradient(0, -205, Math.cos(a) * 420, -205 + Math.sin(a) * 130);
    g.addColorStop(0, 'rgba(255,232,154,.5)'); g.addColorStop(1, 'rgba(255,232,154,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(0, -205);
    c.lineTo(Math.cos(a - 0.09) * 440, -205 + Math.sin(a - 0.09) * 150);
    c.lineTo(Math.cos(a + 0.09) * 440, -205 + Math.sin(a + 0.09) * 150);
    c.closePath(); c.fill();
  }
  c.fillStyle = '#2e2a24'; c.beginPath(); c.moveTo(-22, -218); c.lineTo(22, -218); c.lineTo(0, -240); c.closePath(); c.fill();
  c.restore();
}
function drawReeds(c, t) {
  c.strokeStyle = '#3f6b3a'; c.lineWidth = 4; c.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const x = 330 + (i * 37) % 900, h = 56 + (i * 29) % 70, sway = Math.sin(t * 1.3 + i) * 5;
    c.beginPath(); c.moveTo(x, WATER_Y + 16); c.quadraticCurveTo(x + sway * 0.4, WATER_Y - h * 0.6, x + sway, WATER_Y - h); c.stroke();
    if (i % 3 === 0) { c.fillStyle = '#7a4a28'; c.beginPath(); c.ellipse(x + sway, WATER_Y - h - 8, 5, 13, sway * 0.02, 0, 7); c.fill(); }
  }
  c.fillStyle = 'rgba(70,130,80,.85)';
  for (let i = 0; i < 9; i++) {
    const x = 420 + (i * 113) % 760, y = WATER_Y + 26 + (i * 31) % 60;
    c.beginPath(); c.ellipse(x, y, 30, 9, 0.1, 0, 7); c.fill();
  }
}
function drawLanterns(c, t, time) {
  for (let i = 0; i < 5; i++) {
    const x = 430 + i * 185, y = WATER_Y - 128 + Math.sin(t * 1.1 + i * 1.6) * 3;
    c.strokeStyle = 'rgba(40,32,24,.75)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - 92, WATER_Y - 168); c.quadraticCurveTo(x, WATER_Y - 138, x + 92, WATER_Y - 168); c.stroke();
    c.beginPath(); c.moveTo(x, WATER_Y - 153); c.lineTo(x, y - 16); c.stroke();
    const glow = time >= 3 ? 0.85 : 0.35;
    const g = c.createRadialGradient(x, y, 2, x, y, 52);
    g.addColorStop(0, `rgba(255,190,90,${glow})`); g.addColorStop(1, 'rgba(255,190,90,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, 52, 0, 7); c.fill();
    c.fillStyle = '#e8873a'; c.beginPath(); c.ellipse(x, y, 15, 19, 0, 0, 7); c.fill();
    c.fillStyle = '#ffd98a'; c.beginPath(); c.ellipse(x, y, 8, 13, 0, 0, 7); c.fill();
    c.fillStyle = '#7a3c18'; c.fillRect(x - 7, y - 22, 14, 5); c.fillRect(x - 7, y + 17, 14, 5);
  }
}
function drawMoonpool(c, t) {
  c.fillStyle = 'rgba(10,24,48,.55)';
  c.beginPath(); c.moveTo(980, WATER_Y); c.lineTo(1060, WATER_Y - 120); c.lineTo(1150, WATER_Y - 60); c.lineTo(1230, WATER_Y); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(330, WATER_Y); c.lineTo(400, WATER_Y - 70); c.lineTo(470, WATER_Y); c.closePath(); c.fill();
  c.fillStyle = 'rgba(190,240,255,.5)';
  for (let i = 0; i < 26; i++) {
    const x = 380 + (i * 67) % 820, y = WATER_Y + 40 + ((i * 89 + t * 22) % 220);
    c.beginPath(); c.arc(x, y, 2.2, 0, 7); c.fill();
  }
}
function drawRain(c, t) {
  c.strokeStyle = 'rgba(200,225,245,.55)'; c.lineWidth = 2;
  c.beginPath();
  for (let i = 0; i < 90; i++) {
    const x = (i * 149 + t * 260) % W, y = (i * 211 + t * 620) % H;
    c.moveTo(x, y); c.lineTo(x - 5, y + 16);
  }
  c.stroke();
}
export function drawPier(c, S, t) {
  // wooden pier from the left; angler stands at x=238
  c.fillStyle = '#6e4f30';
  for (let i = 0; i < 4; i++) c.fillRect(30 + i * 78, WATER_Y + 6, 16, 120);
  c.fillStyle = '#8a653c'; c.fillRect(0, WATER_Y - 14, 330, 20);
  c.fillStyle = '#75552f';
  for (let x = 6; x < 330; x += 42) c.fillRect(x, WATER_Y - 14, 3, 20);
  c.fillStyle = '#5d4226'; c.fillRect(0, WATER_Y + 2, 330, 5);
  // bucket + tackle box
  c.fillStyle = '#b0492f'; c.beginPath(); c.moveTo(120, WATER_Y - 14); c.lineTo(158, WATER_Y - 14); c.lineTo(152, WATER_Y - 48); c.lineTo(126, WATER_Y - 48); c.closePath(); c.fill();
  c.fillStyle = '#8c3822'; c.fillRect(120, WATER_Y - 52, 38, 6);
  c.fillStyle = '#2e6b6e'; roundRect(c, 66, WATER_Y - 44, 46, 30, 5); c.fill();
  c.fillStyle = '#f2c14e'; c.fillRect(84, WATER_Y - 50, 10, 8);
  drawAngler(c, S, t);
}
function drawAngler(c, S, t) {
  const x = 238, feet = WATER_Y - 14, bob = Math.sin(t * 1.8) * 1.6;
  const lean = S.phase === 'fight' ? -0.14 - S.tension * 0.0012 : S.phase === 'charging' ? 0.1 : 0;
  c.save(); c.translate(x, feet); c.rotate(lean);
  // legs + boots
  c.strokeStyle = '#33415e'; c.lineWidth = 13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-4, -52 + bob); c.lineTo(-13, -4); c.moveTo(6, -52 + bob); c.lineTo(17, -4); c.stroke();
  c.fillStyle = '#2b2118'; c.fillRect(-24, -8, 24, 8); c.fillRect(8, -8, 24, 8);
  // coat
  c.fillStyle = '#d96f32';
  c.beginPath(); c.moveTo(-19, -118 + bob); c.quadraticCurveTo(0, -130 + bob, 20, -118 + bob);
  c.lineTo(25, -48 + bob); c.quadraticCurveTo(0, -38 + bob, -24, -48 + bob); c.closePath(); c.fill();
  c.fillStyle = '#b8551f'; c.fillRect(-3, -124 + bob, 6, 76);
  // scarf
  c.fillStyle = '#f2c14e'; c.beginPath(); c.ellipse(1, -122 + bob, 17, 8, 0, 0, 7); c.fill();
  c.beginPath(); c.moveTo(-14, -120 + bob); c.quadraticCurveTo(-34, -104 + bob + Math.sin(t * 3) * 3, -30, -82 + bob); c.lineTo(-18, -86 + bob); c.closePath(); c.fill();
  // head + hat
  c.fillStyle = '#f0bd93'; c.beginPath(); c.arc(3, -140 + bob, 17, 0, 7); c.fill();
  c.fillStyle = '#20303e'; c.beginPath(); c.arc(10, -142 + bob, 2.6, 0, 7); c.fill();
  c.strokeStyle = '#a85f3a'; c.lineWidth = 2.4;
  c.beginPath(); c.arc(8, -133 + bob, 6, 0.15, 1.5); c.stroke();
  c.fillStyle = '#2e6b6e'; c.beginPath(); c.ellipse(1, -154 + bob, 27, 7, -0.06, 0, 7); c.fill();
  c.beginPath(); c.moveTo(-16, -154 + bob); c.quadraticCurveTo(0, -180 + bob, 18, -154 + bob); c.closePath(); c.fill();
  c.fillStyle = '#f2c14e'; c.fillRect(-16, -160 + bob, 34, 5);
  c.restore();
  // rod: drawn unrotated so the tip can anchor the line
  const hand = { x: x + 26, y: feet - 96 + bob };
  const bend = S.phase === 'fight' ? 26 + S.tension * 0.55 : S.phase === 'charging' ? -30 - S.charge * 0.35 : 8;
  const tip = { x: x + 168, y: feet - 196 + bend * 0.55 };
  S.rodTip = tip; S.handPos = hand;
  c.strokeStyle = '#f0bd93'; c.lineWidth = 11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x + 14, feet - 108 + bob); c.lineTo(hand.x, hand.y); c.stroke();
  c.strokeStyle = '#4a3421'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(x + 8, feet - 82 + bob);
  c.quadraticCurveTo(x + 96, feet - 168 + bend * 0.25, tip.x, tip.y); c.stroke();
  c.fillStyle = '#c9a227'; c.beginPath(); c.arc(hand.x + 4, hand.y + 10, 10, 0, 7); c.fill();
  c.fillStyle = '#6e5510'; c.beginPath(); c.arc(hand.x + 4, hand.y + 10, 4, 0, 7); c.fill();
}

// Fish body profiles. size = length in px, drawn facing +x, centred at 0,0.
export function fishBody(c, shape, size, body, belly, fin, wag = 0) {
  const L = size, sway = Math.sin(wag) * L * 0.05;
  const depth = { slim: 0.30, deep: 0.52, round: 0.40, long: 0.24, flat: 0.20, eel: 0.16 }[shape] || 0.34;
  const d = L * depth;
  // tail
  c.fillStyle = fin;
  c.beginPath();
  c.moveTo(-L * 0.38, 0);
  c.quadraticCurveTo(-L * 0.58, -d * 0.85 + sway, -L * 0.62, -d * 0.9 + sway);
  c.quadraticCurveTo(-L * 0.52, sway * 0.6, -L * 0.62, d * 0.9 + sway);
  c.quadraticCurveTo(-L * 0.58, d * 0.85 + sway, -L * 0.38, 0);
  c.fill();
  // body
  const g = c.createLinearGradient(0, -d, 0, d);
  g.addColorStop(0, body); g.addColorStop(0.62, body); g.addColorStop(1, belly);
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(L * 0.5, 0);
  c.quadraticCurveTo(L * 0.18, -d, -L * 0.34, -d * 0.42 + sway * 0.4);
  c.quadraticCurveTo(-L * 0.46, 0, -L * 0.34, d * 0.42 + sway * 0.4);
  c.quadraticCurveTo(L * 0.18, d, L * 0.5, 0);
  c.fill();
  // dorsal + pectoral fins
  c.fillStyle = fin;
  c.beginPath(); c.moveTo(-L * 0.08, -d * 0.82); c.quadraticCurveTo(L * 0.08, -d * 1.3, L * 0.2, -d * 0.7); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(L * 0.08, d * 0.35); c.quadraticCurveTo(-L * 0.06, d * 0.95, L * 0.16, d * 0.62); c.closePath(); c.fill();
  // gill curve + eye + mouth
  c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = Math.max(1.6, L * 0.02);
  c.beginPath(); c.arc(L * 0.2, 0, d * 0.72, -1.1, 1.1); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(L * 0.34, -d * 0.28, L * 0.038, 0, 7); c.fill();
  c.fillStyle = '#14202a'; c.beginPath(); c.arc(L * 0.352, -d * 0.28, L * 0.021, 0, 7); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.4)';
  c.beginPath(); c.arc(L * 0.47, d * 0.12, L * 0.05, 2.6, 4.4); c.stroke();
}
export function drawFish(c, species, x, y, size, dir = 1, wag = 0, alpha = 1) {
  c.save(); c.globalAlpha = alpha; c.translate(x, y); c.scale(dir, 1);
  fishBody(c, species.shape, size, species.hue[0], species.hue[1], species.hue[2], wag);
  // species marks
  c.fillStyle = 'rgba(255,255,255,.5)';
  if (species.id === 'perch') for (let i = 0; i < 4; i++) c.fillRect(-size * 0.25 + i * size * 0.14, -size * 0.2, size * 0.045, size * 0.4);
  if (species.id === 'koi') { c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(-size * 0.05, -size * 0.08, size * 0.16, size * 0.1, 0.4, 0, 7); c.fill(); }
  if (species.id === 'mackerel') { c.strokeStyle = 'rgba(10,40,60,.55)'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-size * 0.3 + i * size * 0.13, -size * 0.16); c.lineTo(-size * 0.24 + i * size * 0.13, size * 0.02); c.stroke(); } }
  if (species.id === 'levi') { c.fillStyle = 'rgba(160,220,235,.8)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-size * 0.3 + i * size * 0.11, -size * 0.05, 3.4, 0, 7); c.fill(); } }
  c.restore();
}
export function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
