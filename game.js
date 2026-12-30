{
const { W, H, LEVELS, Attempt, Board } = Rules;
const $ = id => document.getElementById(id);
const stage = $('stage'), boardEl = $('board'), fx = $('fx'), g = fx.getContext('2d');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;

/* ---------- Saved progress (this browser only) ---------- */
const saved = { name: '', sound: true, stars: {}, pet: null };
try { Object.assign(saved, JSON.parse(localStorage.getItem('blep-cartoon') || '{}')); } catch {}
if (saved.pet && !('aiSeen' in saved)) saved.pet = null; // show the new AI drawings first
saved.aiSeen = true;
const save = () => { try { localStorage.setItem('blep-cartoon', JSON.stringify(saved)); } catch {} };
const dogName = () => saved.name.trim() || 'Your pet';

// The AI-drawn dog is a set of pictures; every other pet is drawn by cartoon.js
const isAi = () => !saved.pet;
const artUrl = n => (isAi() && n !== 'toy' ? `ai/${n}.webp` : Cartoon.url(Cartoon.clean(saved.pet || Cartoon.PETS.frenchie), n));

/* ---------- Pieces ---------- */
const KINDS = [
  { img: 'blep', shape: 'circle', color: '#ff5f86', dark: '#c42858', light: '#ffa3b9', fit: 0.87 },
  { img: 'shock', shape: 'hex', color: '#9a62ff', dark: '#6433c4', light: '#c9a8ff', fit: 0.87 },
  { img: 'side', shape: 'square', color: '#2fb0ff', dark: '#0f74c4', light: '#93d8ff', fit: 0.87 },
  { img: 'happy', shape: 'flower', color: '#43c463', dark: '#1d8a3c', light: '#9ae8a8', fit: 0.87 },
  { img: 'toy', shape: null, color: '#ffd23a', dark: '#b98500', light: '#fff0a0', fit: 0.92 },
  { img: null, shape: 'diamond', color: '#ff7a1c', dark: '#bf4a00', light: '#ffbe85' },
];
const images = {};
// Turns the drawings of the current pet into pictures the game can copy quickly
async function loadPet() {
  const made = {};
  await Promise.all(['blep', 'shock', 'side', 'happy', 'toy', 'run', 'sit', 'flop'].map(n => new Promise(done => {
    const im = new Image();
    im.onload = () => {
      const cv = document.createElement('canvas'), k = (n === 'run' ? 420 : 340) / Math.max(im.width, im.height);
      cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k);
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      made[n] = cv; done();
    };
    im.onerror = done;
    im.src = artUrl(n);
  })));
  Object.assign(images, made); sprites.clear();
  $('hero').src = $('mascot').src = artUrl('sit');
  if (run) drawGoals();
}

function shapePath(c, shape, r) {
  c.beginPath();
  if (shape === 'circle') c.arc(0, 0, r, 0, TAU);
  else if (shape === 'square') c.roundRect(-r * 0.93, -r * 0.93, r * 1.86, r * 1.86, r * 0.42);
  else if (shape === 'flower') {
    for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU, q = r * (0.97 + 0.075 * Math.cos(a * 8)); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  } else {
    const n = shape === 'hex' ? 6 : 4, R = r * (n === 6 ? 1.09 : 1.2), p = [];
    for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2; p.push([Math.cos(a) * R, Math.sin(a) * R]); }
    c.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
    p.forEach((q, i) => { const m = p[(i + 1) % n]; c.arcTo(q[0], q[1], m[0], m[1], r * 0.34); });
  }
  c.closePath();
}
function drawBone(c, s) {
  const path = () => {
    c.beginPath();
    for (const [x, y] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { c.moveTo(x * s * 0.62 + s * 0.24, y * s * 0.17); c.arc(x * s * 0.62, y * s * 0.17, s * 0.24, 0, TAU); }
    c.roundRect(-s * 0.62, -s * 0.18, s * 1.24, s * 0.36, s * 0.06);
  };
  c.save(); c.rotate(-0.7);
  c.save(); c.translate(s * 0.03, s * 0.09); path(); c.fillStyle = '#8a320066'; c.fill(); c.restore();
  path(); c.fillStyle = '#fff'; c.fill();
  c.clip(); c.fillStyle = '#e9d3b4'; c.fillRect(-s, s * 0.1, s * 2, s);
  c.fillStyle = '#fff8ea'; c.beginPath(); c.roundRect(-s, -s * 0.5, s * 2, s * 0.62, 0); c.fill();
  c.restore();
}
function drawBall(c, r, spin) {
  c.save();
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.clip();
  KINDS.forEach((k, i) => {
    c.beginPath(); c.moveTo(0, 0);
    const a = spin + i / 6 * TAU;
    c.quadraticCurveTo(Math.cos(a + 0.7) * r * 0.6, Math.sin(a + 0.7) * r * 0.6, Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1);
    c.arc(0, 0, r * 1.1, a, a + TAU / 6);
    c.quadraticCurveTo(Math.cos(a + 0.7 + TAU / 6) * r * 0.6, Math.sin(a + 0.7 + TAU / 6) * r * 0.6, 0, 0);
    c.fillStyle = k.color; c.fill();
  });
  const sh = c.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.05);
  sh.addColorStop(0, '#fffc'); sh.addColorStop(0.3, '#fff1'); sh.addColorStop(0.75, '#0000'); sh.addColorStop(1, '#3a003866');
  c.fillStyle = sh; c.fillRect(-r, -r, r * 2, r * 2);
  c.restore();
  c.lineWidth = r * 0.13; c.strokeStyle = '#fff'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
  paw(c, 0, r * 0.06, r * 0.5, '#fff');
}
function paw(c, x, y, s, color) {
  c.fillStyle = color;
  c.beginPath(); c.ellipse(x, y + s * 0.3, s * 0.48, s * 0.38, 0, 0, TAU);
  for (const [dx, dy] of [[-0.62, -0.12], [-0.23, -0.5], [0.23, -0.5], [0.62, -0.12]]) { c.moveTo(x + dx * s, y + dy * s); c.ellipse(x + dx * s, y + dy * s, s * 0.17, s * 0.24, dx * 0.5, 0, TAU); }
  c.fill();
}

// Pre-draws one piece at the right size, so the game loop only has to copy pictures
const sprites = new Map();
let dpr = 1, cell = 48;
function sprite(k, s, size = cell) {
  const id = `${k}${s}${size}`;
  if (sprites.has(id)) return sprites.get(id);
  const cv = document.createElement('canvas'), px = Math.ceil(size * 1.36 * dpr);
  cv.width = cv.height = px;
  const c = cv.getContext('2d'), K = KINDS[k], r = size * 0.475;
  c.translate(px / 2, px / 2); c.scale(dpr, dpr);
  c.imageSmoothingQuality = 'high';
  if (s === 'b') { // spiky "woof" ring
    c.beginPath();
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, q = r * (i % 2 ? 1.1 : 1.36); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    c.closePath(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 2; c.strokeStyle = K.dark; c.lineJoin = 'round'; c.stroke();
  }
  const base = K.shape || (s ? 'circle' : null);
  if (base) {
    c.save(); c.translate(0, size * 0.045); shapePath(c, base, r); c.fillStyle = K.dark; c.fill(); c.restore();
    c.save(); c.translate(0, -size * 0.015); shapePath(c, base, r);
    const f = c.createLinearGradient(0, -r, 0, r); f.addColorStop(0, K.light); f.addColorStop(0.45, K.color); f.addColorStop(1, K.color);
    c.fillStyle = K.shape ? f : '#b97b00'; c.fill(); c.clip();
    if (s === 'h' || s === 'v') { // zoomies stripes
      if (s === 'v') c.rotate(Math.PI / 2);
      c.fillStyle = '#fff';
      for (const y of [-0.72, -0.24, 0.24, 0.72]) c.fillRect(-size, y * r - r * 0.12, size * 2, r * 0.24);
      if (s === 'v') c.rotate(-Math.PI / 2);
    }
    shapePath(c, base, r - 1.5); c.lineWidth = 2.5; c.strokeStyle = '#ffffff80'; c.stroke();
    c.restore();
  }
  const im = K.img && images[K.img];
  if (im && im.width) {
    const face = k < 4, tall = size * K.fit * (face && isAi() ? 0.9 : 1) * (s ? (k < 4 ? 0.94 : 0.86) : 1), q = face ? tall / im.height : tall / im.width;
    c.save();
    if (K.turn) c.rotate(K.turn);
    c.shadowColor = '#2a0d0899'; c.shadowBlur = size * 0.07 * dpr; c.shadowOffsetY = size * 0.035 * dpr;
    c.drawImage(im, -im.width * q / 2, -im.height * q / 2 - (face ? size * 0.03 : 0), im.width * q, im.height * q);
    c.restore();
  } else drawBone(c, size * (s ? 0.34 : 0.4));
  if (s === 'h' || s === 'v') { // arrows on both sides
    c.save(); if (s === 'v') c.rotate(Math.PI / 2);
    for (const d of [-1, 1]) {
      c.beginPath(); c.moveTo(d * r * 1.24, 0); c.lineTo(d * r * 0.86, -r * 0.36); c.lineTo(d * r * 0.86, r * 0.36); c.closePath();
      c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = K.dark; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#fff'; c.stroke();
    }
    c.restore();
  }
  sprites.set(id, cv);
  return cv;
}

/* ---------- Layout ---------- */
let pad = 12, bx = 0, by = 0, boardArt = null, vw = 0, vh = 0;
function layout() {
  vw = stage.clientWidth; vh = stage.clientHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 3);
  pad = vw < 480 ? 11 : 16;
  cell = Math.floor(Math.max(30, Math.min((vw - 12 - pad * 2) / W, (vh - 56 - 92 - pad * 2 - 10) / H, 66)));
  const bw = cell * W + pad * 2, bh = cell * H + pad * 2;
  boardEl.style.width = bw + 'px'; boardEl.style.height = bh + 'px';
  $('scene').style.height = Math.max(88, Math.min(176, vh - 56 - bh - 14)) + 'px';
  $('scene').style.maxWidth = bw + 'px';
  if (fx.width !== Math.round(vw * dpr) || fx.height !== Math.round(vh * dpr)) {
    fx.width = Math.round(vw * dpr); fx.height = Math.round(vh * dpr);
    fx.style.width = vw + 'px'; fx.style.height = vh + 'px';
  }
  sprites.clear();
  if (!$('game').hidden) {
    const a = stage.getBoundingClientRect(), b = boardEl.getBoundingClientRect();
    bx = b.left - a.left + pad; by = b.top - a.top + pad;
    boardArt = drawBoard(bw, bh);
    boardEl.style.background = `url(${boardArt.toDataURL()}) 0 0/100% 100%`;
    if (run) { view.forEach((v, id) => { const at = where(id); if (at) { v.x = at.c; v.y = at.r; } }); drawGoals(); }
  }
}
function drawBoard(w, h) { // the brown bandana
  const cv = document.createElement('canvas'); cv.width = w * dpr; cv.height = h * dpr;
  const c = cv.getContext('2d'); c.scale(dpr, dpr);
  c.beginPath(); c.roundRect(0, 0, w, h, 22); c.fillStyle = '#3a201b'; c.fill();
  c.fillStyle = '#fff4d6';
  const drop = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, -3.4); c.quadraticCurveTo(3.6, 1, 0, 2.8); c.quadraticCurveTo(-3.6, 1, 0, -3.4); c.fill(); c.restore(); };
  const nx = Math.round((w - 40) / 13), ny = Math.round((h - 40) / 13), e = pad / 2;
  for (let i = 0; i <= nx; i++) { const x = 20 + (w - 40) * i / nx; if (i % 2) { c.beginPath(); c.arc(x, e, 1.2, 0, TAU); c.arc(x, h - e, 1.2, 0, TAU); c.fill(); } else { drop(x, e, 0); drop(x, h - e, Math.PI); } }
  for (let i = 0; i <= ny; i++) { const y = 20 + (h - 40) * i / ny; if (i % 2) { c.beginPath(); c.arc(e, y, 1.2, 0, TAU); c.fill(); c.beginPath(); c.arc(w - e, y, 1.2, 0, TAU); c.fill(); } else { drop(e, y, -Math.PI / 2); drop(w - e, y, Math.PI / 2); } }
  for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) {
    c.beginPath(); c.roundRect(pad + q * cell + 1, pad + r * cell + 1, cell - 2, cell - 2, cell * 0.2);
    c.fillStyle = (r + q) % 2 ? '#573229' : '#4c2a22'; c.fill();
  }
  return cv;
}

/* ---------- Animation ---------- */
let now = performance.now(), tweens = [], bits = [], shake = 0;
const ease = {
  out: t => 1 - (1 - t) ** 3, in: t => t * t, inOut: t => t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2,
  back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, line: t => t,
  fall: t => t < 0.78 ? (t / 0.78) ** 2 : 1 - Math.sin((t - 0.78) / 0.22 * Math.PI) * 0.05,
};
const wait = ms => new Promise(r => setTimeout(r, ms));
function tween(o, to, ms, e = ease.out, delay = 0) {
  return new Promise(done => tweens.push({ o, to, from: null, t0: now + delay, ms, e, done }));
}
const view = new Map(); // piece id -> how it is drawn right now
const newView = (p, r, c) => { const v = { p, x: c, y: r, s: 1, a: 1, rot: 0 }; view.set(p.id, v); return v; };
const px = c => bx + (c + 0.5) * cell, py = r => by + (r + 0.5) * cell;
function where(id) { const m = run.board.grid; for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (m[r][c] && m[r][c].id === id) return { r, c }; return null; }

function burst(x, y, k, n = 7) {
  if (calm) n = 2;
  const K = KINDS[k] || KINDS[4];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = (0.06 + Math.random() * 0.16) * cell / 48;
    bits.push({ t: 'dot', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.08, r: cell * (0.05 + Math.random() * 0.08), color: [K.color, K.light, '#fff'][i % 3], t0: now, ms: 380 + Math.random() * 260, paw: i === 0, rot: a });
  }
  bits.push({ t: 'ring', x, y, r: cell * 0.75, color: K.light, t0: now, ms: 260 });
}
const isCat = () => !!saved.pet && saved.pet.kind === 'cat', NOISE = () => (isCat() ? 'MEOW!' : 'WOOF!');
let lastWoof = 0;
const later = (ms, f) => { const token = session; setTimeout(() => token === session && f(), ms); };
function words(text, x, y, size, color = '#fff', ms = 900) {
  if (text === NOISE()) { if (now - lastWoof < 450) return; lastWoof = now; }
  const half = size * text.length * 0.36 + 6;
  x = half * 2 > vw ? vw / 2 : Math.max(half, Math.min(vw - half, x));
  bits.push({ t: 'text', text, x, y, size, color, t0: now, ms, rot: (Math.random() - 0.5) * 0.14 });
}
function drawBit(b, dt) {
  const t = (now - b.t0) / b.ms;
  if (t < 0) return true;
  if (t >= 1) return false;
  g.save();
  if (b.t === 'dot') {
    b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 0.0006 * dt;
    g.globalAlpha = 1 - t * t;
    if (b.paw) { g.translate(b.x, b.y); g.rotate(b.rot); paw(g, 0, 0, b.r * 2.1, b.color); }
    else { g.fillStyle = b.color; g.beginPath(); g.arc(b.x, b.y, b.r * (1 - t * 0.6), 0, TAU); g.fill(); }
  } else if (b.t === 'ring') {
    g.globalAlpha = 1 - t; g.strokeStyle = b.color; g.lineWidth = (b.w || 5) * (1 - t) + 1;
    g.beginPath(); g.arc(b.x, b.y, b.r * ease.out(t), 0, TAU); g.stroke();
  } else if (b.t === 'text') {
    const s = t < 0.2 ? ease.back(t / 0.2) : 1;
    g.globalAlpha = t > 0.72 ? (1 - t) / 0.28 : 1;
    g.translate(b.x, b.y - cell * 0.55 * ease.out(t)); g.rotate(b.rot); g.scale(s, s);
    g.font = `400 ${b.size}px "Bagel Fat One", "Arial Rounded MT Bold", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = b.size * 0.3; g.strokeStyle = '#3a201b'; g.strokeText(b.text, 0, b.size * 0.05);
    g.fillStyle = b.color; g.fillText(b.text, 0, 0);
  } else if (b.t === 'dog') { // a full-body dash along a row or column
    const im = images.run; if (!im) { g.restore(); return true; }
    const h = cell * 1.75 * b.big, w = h * im.width / im.height;
    const d = t * b.dist, hop = Math.abs(Math.sin(t * Math.PI * 4)) * cell * 0.16;
    g.beginPath(); g.rect(bx - pad, by - pad - cell * 0.4, cell * W + pad * 2, cell * H + pad * 2 + cell * 0.4); g.clip();
    g.translate(b.x + b.dx * d, b.y + b.dy * d);
    if (b.dy) g.rotate(b.dy > 0 ? -Math.PI / 2 : Math.PI / 2); else if (b.dx > 0) g.scale(-1, 1); // the photo faces left
    g.fillStyle = '#ffffffb0';
    for (const y of [-0.3, 0, 0.3]) g.fillRect(w * 0.3, y * cell - 2, cell * (1.1 + y), 4);
    g.rotate(Math.sin(t * Math.PI * 8) * 0.07);
    g.drawImage(im, -w / 2, -h / 2 - hop, w, h);
  } else if (b.t === 'beam') {
    const u = ease.inOut(t);
    g.globalAlpha = 1 - t * 0.5; g.lineCap = 'round'; g.strokeStyle = b.color; g.lineWidth = cell * 0.13 * (1 - t) + 2;
    const mx = (b.x + b.x2) / 2 + (b.y2 - b.y) * 0.25, my = (b.y + b.y2) / 2 - (b.x2 - b.x) * 0.25, at = q => [(1 - q) ** 2 * b.x + 2 * q * (1 - q) * mx + q * q * b.x2, (1 - q) ** 2 * b.y + 2 * q * (1 - q) * my + q * q * b.y2];
    const [x, y] = at(u), [x0, y0] = at(Math.max(0, u - 0.3));
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, cell * 0.12, 0, TAU); g.fill();
  } else if (b.t === 'fly') { // a collected piece on its way to the goal counter
    const u = ease.inOut(t), x = b.x + (b.x2 - b.x) * u, y = b.y + (b.y2 - b.y) * u - Math.sin(u * Math.PI) * cell * 0.8, s = cell * 1.36 * (1 - 0.4 * u);
    g.drawImage(b.im, x - s / 2, y - s / 2, s, s);
  }
  g.restore();
  return true;
}
function drawMud() {
  const mud = run.board.mud;
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const m = mudShown[r][c];
    if (!m) continue;
    const x = bx + c * cell, y = by + r * cell;
    g.fillStyle = m > 1 ? '#8a4d1e' : '#cf9254';
    g.beginPath(); g.roundRect(x + 0.5, y + 0.5, cell - 1, cell - 1, cell * 0.16); g.fill();
    g.fillStyle = m > 1 ? '#6b3710' : '#b47638';
    for (const [dx, dy, q] of [[0.12, 0.14, 0.07], [0.88, 0.2, 0.05], [0.15, 0.86, 0.05], [0.87, 0.85, 0.08]]) { g.beginPath(); g.arc(x + dx * cell, y + dy * cell, q * cell, 0, TAU); g.fill(); }
  }
}
let last = now, spin = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = Math.min(40, t - last); last = t; now += dt; spin += dt * 0.0016;
  const doneNow = [];
  tweens = tweens.filter(w => {
    if (now < w.t0) return true;
    if (!w.from) { w.from = {}; for (const k in w.to) w.from[k] = w.o[k]; }
    const u = Math.min(1, (now - w.t0) / w.ms), e = u === 1 && w.e !== ease.wobble ? 1 : w.e(u);
    for (const k in w.to) w.o[k] = w.from[k] + (w.to[k] - w.from[k]) * e;
    if (u < 1) return true;
    doneNow.push(w.done); return false;
  });
  doneNow.forEach(f => f());
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, vw, vh);
  if (run && !$('game').hidden) {
    g.save();
    if (shake > 0.3 && !calm) { g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.88; }
    drawMud();
    g.save(); // new pieces drop in from behind the frame
    g.beginPath(); g.rect(bx - pad, by - cell * 0.16, cell * W + pad * 2, cell * H + pad + cell * 0.16); g.clip();
    const top = [];
    for (const v of view.values()) v === held || v.top ? top.push(v) : drawPiece(v);
    top.forEach(drawPiece);
    g.restore();
    const sel = picked || (document.activeElement === boardEl && keys ? cursor : null);
    if (sel) {
      g.strokeStyle = picked ? '#fff' : '#f7c81e'; g.lineWidth = 3.5; g.beginPath();
      const q = 1 + Math.sin(now / 130); g.roundRect(bx + sel.c * cell + q, by + sel.r * cell + q, cell - q * 2, cell - q * 2, cell * 0.22); g.stroke();
    }
    bits = bits.filter(b => drawBit(b, dt));
    g.restore();
  } else if (sheetBits.length) sheetBits = [];
  if (!$('sheet').hidden) sheetBits = sheetBits.filter(b => drawBit(b, dt));
}
function drawPiece(v) {
  if (v.a <= 0 || v.s <= 0) return;
  g.save();
  g.globalAlpha = v.a;
  g.translate(px(v.x), py(v.y));
  let rot = v.rot, s = v.s;
  if (v.wig) { rot += Math.sin(now / 70) * 0.13; s *= 1.05; }
  if (v.p.s === 'b') s *= 1 + Math.sin(now / 170) * 0.035;
  g.rotate(rot); g.scale(s * (v.sx || 1), s * (v.sy || 1));
  if (v.p.s === 'x') drawBall(g, cell * 0.42, spin);
  else { const im = sprite(v.p.k, v.p.s), z = cell * 1.36; g.drawImage(im, -z / 2, -z / 2, z, z); }
  g.restore();
}

/* ---------- What the dog says ---------- */
const LINES = {
  combo: ['Good human.', 'Yes. More of that.', 'I felt that in my ears.', 'My tail approves.', 'Outstanding work.'],
  low: ['Not to worry you, but moves are low.', 'I am watching you. Closely.', 'Think of the treats.'],
  bad: ['That does nothing. Neither do I.', 'No.', 'Bold. Wrong, but bold.'],
  idle: ['I could be asleep right now.', 'Take your time. I have nowhere to be.', 'Is it dinner yet?', 'Look for the wobbly ones.'],
  zoom: ['Zoomies!', 'Coming through!', 'Cannot stop. Will not stop.'],
  bark: ['I heard a noise.', 'That was a small one.', 'Someone had to say it.'],
  ball: ['BALL.', 'Ball? Ball! BALL!'],
  shuffle: ['No moves left there. I mixed them up.'],
};
let lastSay = 0;
function say(text, force) {
  if (!force && now - lastSay < 1500) return;
  lastSay = now;
  $('says').textContent = Array.isArray(text) ? text[Math.floor(Math.random() * text.length)] : text;
  const m = $('mascot'); m.classList.remove('hop'); void m.offsetWidth; m.classList.add('hop');
}

/* ---------- Playing a level ---------- */
let run = null, session = 0, busy = false, held = null, picked = null, cursor = { r: 3, c: 3 }, keys = false, mudShown = [], goalShown = [], treatUsed = false, idleAt = 0, wiggling = [];

function startLevel(i, keepState) {
  session++;
  tweens = []; bits = []; view.clear(); picked = held = null; shake = 0;
  run = keepState || new Attempt(i);
  treatUsed = !!run.treatUsed;
  mudShown = run.board.mud.map(r => [...r]);
  goalShown = run.goals.map(x => x.left);
  $('home').hidden = true; $('sheet').hidden = true; $('game').hidden = false;
  layout();
  drawHud(true);
  say(run.level.tip, true);
  busy = true;
  const s = session, drops = [];
  run.board.grid.forEach((row, r) => row.forEach((p, c) => {
    const v = newView(p, r - H - 1, c);
    drops.push(tween(v, { y: r }, 480, ease.fall, (H - r) * 24 + c * 16));
  }));
  Promise.all(drops).then(() => { if (s === session) { Sound.play('land'); busy = false; idleAt = now; } });
}
function drawGoals() {
  const box = $('goals');
  box.replaceChildren(); box.classList.toggle('three', run.goals.length > 2);
  run.goals.forEach((goal, i) => {
    const d = document.createElement('div'), cv = document.createElement('canvas'), b = document.createElement('b');
    cv.width = cv.height = 102;
    const c = cv.getContext('2d');
    if (goal.what === 'mud') { c.fillStyle = '#cf9254'; c.beginPath(); c.roundRect(10, 10, 82, 82, 18); c.fill(); paw(c, 51, 54, 34, '#7a441a'); }
    else c.drawImage(sprite(+goal.what, null), 0, 0, 102, 102);
    d.append(cv, b); box.append(d);
    d.setAttribute('aria-label', goal.what === 'mud' ? 'Mud to clean' : ['Tongue faces', 'Surprised faces', 'Side-eye faces', 'Happy faces', 'Ducks', 'Bones'][goal.what]);
    b.textContent = goalShown[i] || '✓';
  });
}
function drawHud(all) {
  $('moves').textContent = run.moves;
  $('moves').parentElement.classList.toggle('low', run.moves <= 3);
  $('moves').nextElementSibling.textContent = run.moves === 1 ? 'move' : 'moves';
  if (all) drawGoals();
  else [...$('goals').children].forEach((d, i) => { d.querySelector('b').textContent = goalShown[i] || '✓'; });
}
function goalSpot(i) {
  const a = stage.getBoundingClientRect(), b = $('goals').children[i].firstChild.getBoundingClientRect();
  return { x2: b.left - a.left + b.width / 2, y2: b.top - a.top + b.height / 2 };
}
function tickGoal(i) {
  if (goalShown[i] > 0) goalShown[i]--;
  drawHud(); Sound.play('goal');
  const d = $('goals').children[i]; d.classList.remove('pulse'); void d.offsetWidth; d.classList.add('pulse');
}

async function trySwap(a, b) {
  if (busy || !run || run.moves <= 0 || !Rules.inside(b.r, b.c)) return;
  const s = session, board = run.board, va = view.get(board.grid[a.r][a.c].id), vb = view.get(board.grid[b.r][b.c].id);
  busy = true; picked = null; stopWiggle();
  const good = board.swapValue(a, b) > 0;
  held = va; Sound.play('swap');
  tween(vb, { x: a.c, y: a.r }, 150, ease.inOut);
  await tween(va, { x: b.c, y: b.r, s: 1 }, 150, ease.inOut);
  if (s !== session) return;
  if (!good) {
    Sound.play('no');
    tween(vb, { x: b.c, y: b.r }, 170, ease.inOut);
    await tween(va, { x: a.c, y: a.r }, 170, ease.inOut);
    if (s !== session) return;
    held = null; busy = false; idleAt = now;
    if (Math.random() < 0.5) say(LINES.bad);
    return;
  }
  held = null;
  board.swapCells(a, b);
  run.moves--; drawHud();
  const combo = board.combo(a, b);
  if (combo) {
    Sound.play(combo.name === 'ball' || combo.name === 'everything' ? 'squeak' : 'zoom');
    const text = { everything: 'Everything!', ball: 'BALL!', bigbark: isCat() ? 'MEEEOW!' : 'WOOOOF!', stampede: 'Stampede!', cross: 'Double zoomies!' }[combo.name];
    words(text, px(3), py(3.2), Math.min(cell * 0.95, vw / text.length * 1.45), '#ffd23a', 1200);
    if (combo.name === 'cross' || combo.name === 'stampede')
      for (let i = -combo.reach; i <= combo.reach; i++) {
        if (Rules.inside(b.r + i, 0)) dash(b.r + i, b.c, 'h', 0);
        if (Rules.inside(0, b.c + i)) dash(b.r, b.c + i, 'v', 0);
      }
    if (combo.name === 'bigbark') { woof(b.r, b.c, 3.2); Sound.play(isCat() ? 'meow' : 'bigbark'); }
    if (combo.name === 'everything') { shake = 16; bits.push({ t: 'ring', x: px(b.c), y: py(b.r), r: cell * 9, w: 30, color: '#fff', t0: now, ms: 700 }); }
    if (combo.turned && combo.turned.length) await wait(260);
    if (s !== session) return;
  }
  await settle([b, a], combo ? combo.cells : [], s);
  if (s !== session) return;
  if (run.won) return finish(true, s);
  if (run.moves <= 0) return finish(false, s);
  if (!board.hint()) await reshuffle(s);
  if (s !== session) return;
  if (run.moves === 3) say(LINES.low, true);
  busy = false; idleAt = now;
}

// Clear, drop, repeat until nothing matches
async function settle(focus, extra, s) {
  let chain = 0, first = true;
  while (s === session) {
    const result = run.board.clear(first ? focus : [], first ? extra : []);
    first = false;
    if (!result.cleared.length) break;
    chain++;
    const before = run.goals.map(x => x.left), points = run.take(result, chain);
    await showClear(result, chain, points, before);
    if (s !== session) return;
    await showFall(run.board.fall());
  }
  if (chain >= 4) say(LINES.combo);
}
function dash(r, c, dir, delay) {
  const ways = dir === 'h' ? [[-1, 0, c + 2], [1, 0, W - c + 1]] : [[0, -1, r + 2], [0, 1, H - r + 1]];
  for (const [dx, dy, n] of ways)
    bits.push({ t: 'dog', x: px(c), y: py(r), dx, dy, dist: n * cell, t0: now + delay, ms: n * 56, big: 1 });
}
function woof(r, c, reach) {
  const x = px(c), y = py(r);
  shake = 6 + reach * 2;
  bits.push({ t: 'ring', x, y, r: cell * reach, w: 18, color: '#fff', t0: now, ms: 420 }, { t: 'ring', x, y, r: cell * reach * 0.8, w: 10, color: '#ffd23a', t0: now + 70, ms: 420 });
}
async function showClear(result, chain, points, before) {
  let end = 0;
  const merging = new Set(), sent = run.goals.map(() => 0);
  for (const n of result.created) {
    n.from.forEach(f => merging.add(f.r * W + f.c));
    later(110, () => {
      const v = newView(n.p, n.r, n.c); v.s = 0.2; v.top = true;
      tween(v, { s: 1 }, 260, ease.back).then(() => { v.top = false; });
      bits.push({ t: 'ring', x: px(n.c), y: py(n.r), r: cell * 1.1, w: 9, color: '#fff', t0: now, ms: 360 });
      Sound.play('made');
    });
    end = Math.max(end, 330);
  }
  for (const { r, c, p, delay } of result.cleared) {
    const v = view.get(p.id);
    if (!v) continue;
    const gi = run.goals.findIndex((q, i) => q.what === String(p.k) && sent[i] < before[i]);
    const fly = gi >= 0;
    if (fly) sent[gi]++;
    const into = result.created.find(n => n.from.some(f => f.r === r && f.c === c));
    end = Math.max(end, delay + 210);
    const flyOff = () => {
      const im = sprite(p.k, null);
      bits.push({ t: 'fly', im, x: px(c), y: py(r), ...goalSpot(gi), t0: now, ms: 430 });
      later(430, () => tickGoal(gi));
    };
    if (into && !p.s) {
      later(delay, () => { if (fly) flyOff(); });
      tween(v, { x: into.c, y: into.r, s: 0.6 }, 120, ease.in, delay).then(() => view.delete(p.id));
      continue;
    }
    later(delay, () => {
      burst(px(c), py(r), p.k);
      if (fly) { view.delete(p.id); flyOff(); return; }
      tween(v, { s: 1.18 }, 60).then(() => tween(v, { s: 0, rot: 0.5 }, 130, ease.in)).then(() => view.delete(p.id));
    });
  }
  const mudGoal = run.goals.findIndex(q => q.what === 'mud');
  for (const m of result.cleaned) later(m.delay + 40, () => {
    mudShown[m.r][m.c] = m.left; Sound.play('clean');
    for (let i = 0; i < (calm ? 1 : 5); i++) { const a = Math.random() * TAU; bits.push({ t: 'dot', x: px(m.c), y: py(m.r), vx: Math.cos(a) * 0.12, vy: Math.sin(a) * 0.12, r: cell * 0.09, color: i % 2 ? '#cf9254' : '#8a4d1e', t0: now, ms: 420 }); }
    if (mudGoal >= 0) tickGoal(mudGoal);
  });
  for (const b of result.blasts) {
    end = Math.max(end, b.delay + 330);
    later(b.delay, () => {
      if (b.type === 'h' || b.type === 'v') { dash(b.r, b.c, b.type, 0); Sound.play('zoom'); shake = Math.max(shake, 4); say(LINES.zoom); }
      if (b.type === 'b') { woof(b.r, b.c, 1.9); words(NOISE(), px(b.c), py(b.r), cell * 0.85, '#fff', 750); Sound.play(isCat() ? 'meow' : 'bark'); say(LINES.bark); }
      if (b.type === 'x') {
        Sound.play('squeak'); say(LINES.ball);
        b.targets.forEach((q, i) => bits.push({ t: 'beam', x: px(b.c), y: py(b.r), x2: px(q.c), y2: py(q.r), color: KINDS[b.k].color, t0: now + i * 28, ms: 170 }));
      }
    });
  }
  Sound.play('pop', chain);
  const plain = result.cleared.filter(q => q.delay === 0), mid = plain.length ? plain : result.cleared;
  const mx = mid.reduce((n, q) => n + q.c, 0) / mid.length, my = mid.reduce((n, q) => n + q.r, 0) / mid.length;
  if (!bits.some(b => b.t === 'text' && b.size > cell * 0.7)) words(`+${points}`, px(mx), py(my), cell * 0.44);
  const shout = { 3: 'Good pet!', 4: 'Very good pet!', 5: 'Best in show!', 6: 'Unbelievable!' }[Math.min(chain, 6)];
  if (shout) words(shout, px(3), py(2.4), Math.min(cell * 0.86, vw / shout.length * 1.55), '#ffd23a', 1050);
  await wait(end);
}
async function showFall(moved) {
  let most = 0;
  const all = moved.map(m => {
    const v = m.fresh ? newView(m.p, m.from, m.c) : view.get(m.p.id), d = m.to - m.from, ms = 150 + 95 * Math.sqrt(d), delay = (H - 1 - m.to) * 9;
    if (!v) return null;
    most = Math.max(most, d);
    return tween(v, { x: m.c, y: m.to }, ms, ease.fall, delay).then(() => {
      v.sx = 1.1; v.sy = 0.88; tween(v, { sx: 1, sy: 1 }, 130);
    });
  });
  await Promise.all(all);
  Sound.play('land');
  await wait(40);
}
async function reshuffle(s) {
  say(LINES.shuffle, true); Sound.play('zoom');
  run.board.shuffle();
  await Promise.all([...view.values()].map(v => tween(v, { x: 3, y: 3.5, s: 0.5 }, 260, ease.in)));
  if (s !== session) return;
  // fill() may have made new pieces, so rebuild what is drawn
  view.clear();
  const jobs = [];
  run.board.grid.forEach((row, r) => row.forEach((p, c) => { const v = newView(p, 3.5, 3); v.s = 0.5; jobs.push(tween(v, { x: c, y: r, s: 1 }, 320, ease.back)); }));
  await Promise.all(jobs);
}

async function finish(won, s) {
  busy = true;
  await wait(450);
  if (s !== session) return;
  if (!won) { Sound.play('lose'); return showSheet('lose'); }
  const stars = run.stars();
  saved.stars[run.index] = Math.max(saved.stars[run.index] || 0, stars); save();
  if (run.moves > 0) { // leftover moves turn into zoomies
    words('Victory zoomies!', px(3), py(3), Math.min(cell * 0.9, vw / 10.5), '#ffd23a', 1300);
    say('Watch this.', true); Sound.play(isCat() ? 'meow' : 'bigbark');
    await wait(500);
    const spare = run.board.grid.flat().filter(p => p.k >= 0 && !p.s), n = Math.min(run.moves, 7);
    for (let i = 0; i < n && s === session; i++) {
      const p = spare.splice(Math.floor(Math.random() * spare.length), 1)[0];
      p.s = Math.random() < 0.5 ? 'h' : 'v';
      run.moves--; drawHud(); Sound.play('tap');
      const v = view.get(p.id); v.s = 1.5; tween(v, { s: 1 }, 220, ease.back);
      await wait(95);
    }
    if (s !== session) return;
    run.moves = 0; drawHud();
    await wait(160);
    const lit = [];
    run.board.grid.forEach((row, r) => row.forEach((p, c) => p.s && lit.push({ r, c, delay: lit.length * 110 })));
    await settle([], lit, s);
    if (s !== session) return;
    await wait(250);
  }
  if (s !== session) return;
  Sound.play('win');
  showSheet('win', stars);
}

/* ---------- Win, lose and treat ---------- */
const starSvg = on => `<svg viewBox="0 0 24 24"><path d="M12 2.2l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.3 6 20.6l1.3-6.7-5-4.7 6.8-.8z" fill="${on ? '#f7c81e' : '#e2cfa6'}" stroke="${on ? '#3a201b' : '#c9b184'}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
let sheetBits = [];
function showSheet(kind, stars) {
  const won = kind === 'win', lastOne = run.index === LEVELS.length - 1, main = $('sheet-main'), other = $('sheet-other');
  $('sheet-dog').src = artUrl(won ? 'sit' : 'flop');
  $('stars').hidden = !won;
  if (won) {
    $('stars').innerHTML = [1, 2, 3].map(n => starSvg(n <= stars)).join('');
    [...$('stars').children].forEach((e, i) => { if (i < stars) { e.classList.add('got'); e.style.animationDelay = 350 + i * 230 + 'ms'; later(380 + i * 230, () => Sound.play('star')); } });
    $('sheet-title').textContent = lastOne ? 'All ten done!' : ['', 'Good pet!', 'Great pet!', 'Best pet!'][stars];
    $('sheet-text').textContent = `${run.score.toLocaleString('en-GB')} points. ${dogName()} ${stars === 3 ? 'is almost impressed.' : 'thinks you have moves to spare.'}`;
    if (stars < 3) $('sheet-text').textContent = `${run.score.toLocaleString('en-GB')} points. Finish with more moves left for three stars.`;
    main.textContent = lastOne ? 'All levels' : 'Next level';
    main.onclick = () => { Sound.play('tap'); lastOne ? goHome() : startLevel(run.index + 1); };
    other.textContent = 'Play it again'; other.onclick = () => startLevel(run.index);
    if (!calm) for (let i = 0; i < 70; i++) sheetBits.push({ t: 'dot', x: Math.random() * vw, y: -20 - Math.random() * vh * 0.5, vx: (Math.random() - 0.5) * 0.08, vy: 0.1 + Math.random() * 0.1, r: 4 + Math.random() * 5, color: KINDS[i % 6].color, t0: now, ms: 2600 + Math.random() * 1200, paw: i % 3 === 0, rot: Math.random() * TAU });
  } else {
    $('sheet-title').textContent = 'Out of moves';
    const left = run.goals.filter(q => q.left).reduce((n, q) => n + q.left, 0);
    $('sheet-text').textContent = `So close, only ${left} to go. ${dogName()} isn’t angry, just disappointed.`;
    if (left > 12) $('sheet-text').textContent = `${dogName()} isn’t angry, just disappointed.`;
    if (!treatUsed) {
      main.textContent = 'Give a treat';
      $('sheet-text').textContent += ' A treat buys you 5 more moves.';
      main.onclick = () => { Sound.play('bark'); treatUsed = run.treatUsed = true; run.moves += 5; $('sheet').hidden = true; drawHud(); say('Accepted. Carry on.', true); busy = false; idleAt = now; };
      other.textContent = 'Start again'; other.onclick = () => startLevel(run.index);
    } else {
      main.textContent = 'Try again'; main.onclick = () => startLevel(run.index);
      other.textContent = 'All levels'; other.onclick = goHome;
    }
  }
  $('sheet').hidden = false;
  main.focus({ preventScroll: true });
}

/* ---------- Home ---------- */
function goHome() {
  session++; run = null; busy = false; bits = []; sheetBits = []; view.clear();
  $('sheet').hidden = $('game').hidden = true; $('home').hidden = false;
  const next = nextLevel();
  $('levels').replaceChildren(...LEVELS.map((_, i) => {
    const b = document.createElement('button'), n = saved.stars[i] || 0;
    b.className = n ? 'done' : i === next ? 'next' : '';
    b.setAttribute('aria-label', `Level ${i + 1}${n ? `, ${n} of 3 stars` : ''}`);
    b.append(String(i + 1));
    if (n) { const s = document.createElement('i'); s.innerHTML = '<svg viewBox="0 0 24 24"><path fill="#3a201b" d="M12 1l3.3 7 7.7 1-5.6 5.3L18.8 22 12 18.2 5.2 22l1.4-7.7L1 9l7.7-1z"/></svg>'.repeat(n); b.append(s); }
    b.onclick = () => { Sound.unlock(); Sound.play('tap'); startLevel(i); };
    return b;
  }));
  $('play').textContent = Object.keys(saved.stars).length ? `Play level ${next + 1}` : 'Play';
}
const nextLevel = () => { const i = LEVELS.findIndex((_, n) => !saved.stars[n]); return i < 0 ? 0 : i; };

/* ---------- Touch, mouse and keyboard ---------- */
const spot = e => { const b = boardEl.getBoundingClientRect(); return { x: (e.clientX - b.left - pad) / cell, y: (e.clientY - b.top - pad) / cell }; };
let drag = null;
boardEl.addEventListener('pointerdown', e => {
  Sound.unlock(); keys = false; stopWiggle(); idleAt = now;
  if (busy || !run) return;
  const p = spot(e), at = { r: Math.floor(p.y), c: Math.floor(p.x) };
  if (!Rules.inside(at.r, at.c)) { picked = null; return; }
  if (picked && Math.abs(picked.r - at.r) + Math.abs(picked.c - at.c) === 1) { const a = picked; trySwap(a, at); return; }
  const same = picked && picked.r === at.r && picked.c === at.c;
  drag = { at, x: p.x, y: p.y, id: e.pointerId, same };
  picked = at; Sound.play('tap');
  const v = view.get(run.board.grid[at.r][at.c].id); held = v; tween(v, { s: 1.12 }, 90);
  try { boardEl.setPointerCapture(e.pointerId); } catch {}
});
const release = () => { if (held && !busy) tween(held, { s: 1 }, 90); if (!busy) held = null; };
boardEl.addEventListener('pointermove', e => {
  if (!drag || drag.id !== e.pointerId || busy) return;
  const p = spot(e), dx = p.x - drag.x, dy = p.y - drag.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.32) return;
  const a = drag.at, b = Math.abs(dx) > Math.abs(dy) ? { r: a.r, c: a.c + Math.sign(dx) } : { r: a.r + Math.sign(dy), c: a.c };
  drag = null; picked = null;
  if (Rules.inside(b.r, b.c)) trySwap(a, b); else release();
});
for (const n of ['pointerup', 'pointercancel']) boardEl.addEventListener(n, () => { if (drag) { if (drag.same) picked = null; drag = null; release(); } });
boardEl.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
boardEl.addEventListener('keydown', e => {
  const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
  if (!d && e.key !== 'Enter' && e.key !== ' ') return;
  e.preventDefault(); Sound.unlock(); keys = true; stopWiggle(); idleAt = now;
  if (busy) return;
  if (!d) { picked = picked ? null : { ...cursor }; return; }
  const to = { r: cursor.r + d[0], c: cursor.c + d[1] };
  if (!Rules.inside(to.r, to.c)) return;
  if (picked) { const a = picked; picked = null; trySwap(a, to); }
  cursor = to;
});
for (const n of ['pointerup', 'touchend', 'click']) document.addEventListener(n, Sound.unlock);
document.addEventListener('dblclick', e => e.preventDefault());

$('play').onclick = () => { Sound.unlock(); Sound.play(isCat() ? 'meow' : 'bark'); startLevel(nextLevel()); };
$('back').onclick = goHome;
const showSound = () => { Sound.on = saved.sound; $('sound').setAttribute('aria-pressed', saved.sound); };
$('sound').onclick = () => { saved.sound = !saved.sound; save(); showSound(); Sound.play('tap'); };
const nameBox = $('dog-name');
nameBox.value = saved.name;
nameBox.oninput = () => { saved.name = nameBox.value; save(); };
nameBox.onkeydown = e => { if (e.key === 'Enter') nameBox.blur(); };

/* ---------- Little signs of life ---------- */
function stopWiggle() { wiggling.forEach(v => { v.wig = false; }); wiggling = []; }
setInterval(() => {
  if (!run || busy || document.hidden || !$('sheet').hidden) return;
  if (now - idleAt > 6500 && !wiggling.length) {
    const h = run.board.hint();
    if (h) wiggling = [h.a, h.b].map(q => view.get(run.board.grid[q.r][q.c].id)).filter(Boolean);
    wiggling.forEach(v => { v.wig = true; });
    if (now - lastSay > 9000) say(LINES.idle);
  } else if (!calm) { // a head tilt
    const faces = [...view.values()].filter(v => v.p.k >= 0 && v.p.k < 4 && v !== held), v = faces[Math.floor(Math.random() * faces.length)];
    if (v && !v.wig) { const d = Math.random() < 0.5 ? -0.26 : 0.26; tween(v, { rot: d }, 170).then(() => tween(v, { rot: 0 }, 220, ease.inOut, 420)); }
  }
}, 1100);

/* ---------- Start ---------- */
new ResizeObserver(() => { layout(); }).observe(stage);
function restore(d) {
  if (!d || !d.board) return;
  const a = new Attempt(d.index);
  Object.assign(a, { moves: d.moves, score: d.score, goals: d.goals, treatUsed: d.treatUsed });
  Object.assign(a.board, d.board);
  return a;
}
// Keeps a game going if the page is updated while someone is playing
self.claude?.hot?.snapshot?.(() => run && !busy ? { index: run.index, moves: run.moves, score: run.score, goals: run.goals, treatUsed, board: { grid: run.board.grid, mud: run.board.mud, nextId: run.board.nextId } } : {});
showSound(); goHome(); layout();
const boot = d => Promise.all([loadPet(), document.fonts ? document.fonts.load('400 30px "Bagel Fat One"').catch(() => {}) : 0]).then(() => {
  requestAnimationFrame(t => { last = t; frame(t); });
  sprites.clear();
  const old = restore(d);
  if (old && !run) startLevel(old.index, old); else if (run) { sprites.clear(); drawGoals(); }
});
self.claude?.hot?.ready ? self.claude.hot.ready(boot) : boot(null);

window.Blep = { saved, save, loadPet };

// Used by the automated play test
window.blepTest = {
  check() { // does what is drawn match the rules?
    let bad = view.size === W * H ? '' : `pieces ${view.size}`;
    run.board.grid.forEach((row, r) => row.forEach((p, c) => { const v = view.get(p.id); if (!v || Math.abs(v.x - c) + Math.abs(v.y - r) > 0.01 || Math.abs(v.s - 1) > 0.2) bad += ` ${r},${c}`; }));
    run.goals.forEach((q, i) => { if (q.left !== goalShown[i]) bad += ` goal${i} ${q.left}/${goalShown[i]}`; });
    return bad;
  },
  get run() { return run; }, get busy() { return busy; }, trySwap, startLevel, spot: (r, c) => ({ x: px(c), y: py(r) }), layout };
}
