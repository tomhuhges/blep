// Match-3 rules. No drawing in here, so it can be tested in Node.
(function (root) {
  const W = 7, H = 8;
  // Piece: { id, k: kind 0-5 (or -1 for the squeaky ball), s: null | 'h' | 'v' | 'b' | 'x' }
  // 'h'/'v' clear a row/column, 'b' clears 3x3, 'x' clears every piece of one kind.
  const LEVELS = [
    { moves: 16, kinds: [0, 2, 3, 4], goals: { 0: 28, 2: 28 }, tip: 'Swipe a piece to swap it. Line up three the same.' },
    { moves: 18, kinds: [0, 1, 2, 3, 4], goals: { 4: 18, 1: 14 }, tip: 'Match four in a line to set off some zoomies.' },
    { moves: 20, kinds: [0, 1, 2, 3, 4], goals: { mud: 1 }, mud: ['.......', '.......', '.......', '..111..', '..111..', '..111..', '.......', '.......'], tip: 'Match on top of the mud to clean it up.' },
    { moves: 20, kinds: [0, 1, 2, 3, 4], goals: { 3: 22, 2: 22 }, tip: 'Make an L or a T shape for a very loud bark.' },
    { moves: 25, kinds: [0, 1, 2, 3, 4], goals: { mud: 1, 0: 15 }, mud: ['1.....1', '.1...1.', '.......', '.......', '.......', '.......', '.1...1.', '1.....1'], tip: 'Five in a row makes a squeaky ball. Swap it with anything.' },
    { moves: 24, kinds: [0, 1, 2, 3, 4, 5], goals: { 5: 20, 4: 20 }, tip: 'Bones! Also, try swapping two special pieces.' },
    { moves: 29, kinds: [0, 1, 2, 3, 4], goals: { mud: 1 }, mud: ['.......', '.......', '.......', '.......', '1111111', '1222221', '1222221', '1111111'], tip: 'Darker mud needs cleaning twice.' },
    { moves: 26, kinds: [0, 1, 2, 3, 4, 5], goals: { mud: 1, 1: 18 }, mud: ['.......', '...1...', '..121..', '.12221.', '.12221.', '..121..', '...1...', '.......'], tip: 'Barks and zoomies clean mud too.' },
    { moves: 28, kinds: [0, 1, 2, 3, 4, 5], goals: { 0: 22, 2: 22, 3: 22 }, tip: 'Three faces to collect. Keep an eye on all of them.' },
    { moves: 34, kinds: [0, 1, 2, 3, 4, 5], goals: { mud: 1, 5: 20 }, mud: ['.......', '.1...1.', '.11111.', '.12221.', '.12221.', '.11111.', '.1...1.', '.......'], tip: 'Last one. Good luck.' },
  ];

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const inside = (r, c) => r >= 0 && c >= 0 && r < H && c < W;
  const key = (r, c) => r * W + c;

  class Board {
    constructor(level, random) {
      this.level = level;
      this.random = random || Math.random;
      this.nextId = 1;
      this.mud = Array.from({ length: H }, (_, r) =>
        Array.from({ length: W }, (_, c) => (level.mud ? +level.mud[r][c] || 0 : 0)));
      this.fill();
    }
    piece(k, s = null) { return { id: this.nextId++, k, s }; }
    randomKind() { const k = this.level.kinds; return k[Math.floor(this.random() * k.length)]; }
    fill() {
      do {
        this.grid = Array.from({ length: H }, () => Array(W).fill(null));
        for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
          let k;
          do k = this.randomKind();
          while ((c > 1 && this.grid[r][c - 1].k === k && this.grid[r][c - 2].k === k) ||
                 (r > 1 && this.grid[r - 1][c].k === k && this.grid[r - 2][c].k === k));
          this.grid[r][c] = this.piece(k);
        }
      } while (!this.hint());
    }
    kind(r, c) { const p = inside(r, c) && this.grid[r][c]; return p && p.s !== 'x' ? p.k : null; }
    swapCells(a, b) {
      const g = this.grid, t = g[a.r][a.c];
      g[a.r][a.c] = g[b.r][b.c];
      g[b.r][b.c] = t;
    }
    runLength(r, c, dr, dc) {
      const k = this.kind(r, c);
      let n = 0;
      if (k === null) return 0;
      for (let i = r + dr, j = c + dc; this.kind(i, j) === k; i += dr, j += dc) n++;
      return n;
    }
    matchesAt(r, c) {
      if (this.kind(r, c) === null) return 0;
      const h = 1 + this.runLength(r, c, 0, 1) + this.runLength(r, c, 0, -1);
      const v = 1 + this.runLength(r, c, 1, 0) + this.runLength(r, c, -1, 0);
      return Math.max(h >= 3 ? h : 0, v >= 3 ? v : 0, h >= 3 && v >= 3 ? h + v - 1 : 0);
    }
    // What a swap would do: 0 = nothing, bigger = better
    swapValue(a, b) {
      if (!inside(b.r, b.c)) return 0;
      const p = this.grid[a.r][a.c], q = this.grid[b.r][b.c];
      if (p.s === 'x' || q.s === 'x') return 9;
      if (p.s && q.s) return 8;
      this.swapCells(a, b);
      const n = Math.max(this.matchesAt(a.r, a.c), this.matchesAt(b.r, b.c));
      this.swapCells(a, b);
      return n;
    }
    moves() {
      const out = [];
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++)
        for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const a = { r, c }, b = { r: r + dr, c: c + dc }, value = this.swapValue(a, b);
          if (value) out.push({ a, b, value });
        }
      return out;
    }
    hint() { return this.moves().sort((x, y) => y.value - x.value)[0] || null; }

    // Connected groups of matched cells
    groups() {
      const hit = new Map();
      const scan = (r, c, dr, dc) => {
        const k = this.kind(r, c);
        if (k === null || this.kind(r - dr, c - dc) === k) return;
        const n = 1 + this.runLength(r, c, dr, dc);
        if (n < 3) return;
        for (let i = 0; i < n; i++) {
          const y = r + dr * i, x = c + dc * i, m = hit.get(key(y, x)) || { r: y, c: x, k, h: 0, v: 0 };
          m[dc ? 'h' : 'v'] = n;
          hit.set(key(y, x), m);
        }
      };
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { scan(r, c, 0, 1); scan(r, c, 1, 0); }
      const seen = new Set(), out = [];
      for (const [id, start] of hit) {
        if (seen.has(id)) continue;
        const cells = [], todo = [start];
        seen.add(id);
        while (todo.length) {
          const m = todo.pop();
          cells.push(m);
          for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
            const j = key(m.r + dr, m.c + dc), next = inside(m.r + dr, m.c + dc) && hit.get(j);
            // Only join neighbours that share a run, so two parallel lines stay separate
            if (next && next.k === m.k && !seen.has(j) && (dr ? m.v && next.v : m.h && next.h)) { seen.add(j); todo.push(next); }
          }
        }
        out.push(cells);
      }
      return out;
    }

    // Clears matches and sets off any specials. `focus` is where new specials should appear.
    // `extra` is a list of { r, c, delay } to clear as well (used by special swaps).
    clear(focus = [], extra = []) {
      const cleared = new Map(), created = [], blasts = [], queue = [], keep = new Set();
      const add = (r, c, delay) => {
        const id = key(r, c);
        if (!inside(r, c) || cleared.has(id) || !this.grid[r][c]) return;
        const p = this.grid[r][c];
        cleared.set(id, { r, c, p, delay });
        if (p.s) queue.push({ r, c, p, delay });
      };
      for (const cells of this.groups()) {
        const h = Math.max(...cells.map(m => m.h)), v = Math.max(...cells.map(m => m.v));
        const s = h >= 5 || v >= 5 ? 'x' : h && v ? 'b' : h === 4 ? 'h' : v === 4 ? 'v' : null;
        if (s) {
          const at = cells.find(m => focus.some(f => f.r === m.r && f.c === m.c)) ||
            cells.find(m => m.h && m.v) || cells[cells.length >> 1];
          created.push({ r: at.r, c: at.c, p: this.piece(s === 'x' ? -1 : cells[0].k, s), from: cells.map(m => ({ r: m.r, c: m.c })) });
          keep.add(key(at.r, at.c));
        }
        cells.forEach(m => add(m.r, m.c, 0));
      }
      extra.forEach(e => add(e.r, e.c, e.delay || 0));
      const STEP = 38;
      while (queue.length) {
        const { r, c, p, delay } = queue.shift();
        const blast = { type: p.s, r, c, delay, k: p.k, targets: [] };
        if (p.s === 'h') for (let i = 0; i < W; i++) add(r, i, delay + Math.abs(i - c) * STEP);
        if (p.s === 'v') for (let i = 0; i < H; i++) add(i, c, delay + Math.abs(i - r) * STEP);
        if (p.s === 'b') for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) add(r + i, c + j, delay + 90);
        if (p.s === 'x') {
          const k = p.target ?? this.commonKind();
          blast.k = k;
          for (let i = 0, n = 0; i < H; i++) for (let j = 0; j < W; j++)
            if (this.kind(i, j) === k) { blast.targets.push({ r: i, c: j }); add(i, j, delay + 160 + n++ * 28); }
        }
        blasts.push(blast);
      }
      const cleaned = [];
      for (const { r, c, delay } of cleared.values()) {
        this.grid[r][c] = null;
        if (this.mud[r][c]) { this.mud[r][c]--; cleaned.push({ r, c, delay, left: this.mud[r][c] }); }
      }
      for (const n of created) this.grid[n.r][n.c] = n.p;
      return { cleared: [...cleared.values()], created, blasts, cleaned };
    }
    commonKind() {
      const n = Array(6).fill(0);
      this.grid.flat().forEach(p => p && p.k >= 0 && n[p.k]++);
      return n.indexOf(Math.max(...n));
    }
    fall() {
      const moved = [];
      for (let c = 0; c < W; c++) {
        let to = H - 1;
        for (let r = H - 1; r >= 0; r--) {
          const p = this.grid[r][c];
          if (!p) continue;
          if (to !== r) { this.grid[to][c] = p; this.grid[r][c] = null; moved.push({ p, c, from: r, to }); }
          to--;
        }
        for (let i = to; i >= 0; i--) {
          const p = this.grid[i][c] = this.piece(this.randomKind());
          moved.push({ p, c, from: i - to - 1, to: i, fresh: true });
        }
      }
      return moved;
    }
    // Two specials (or a squeaky ball and anything) swapped together. Returns null for a normal swap.
    // Call after the swap has been made; b is where the player's finger ended up.
    combo(a, b) {
      const g = this.grid, p = g[a.r][a.c], q = g[b.r][b.c];
      const all = f => { const out = []; for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (f(r, c)) out.push({ r, c, delay: 70 * Math.max(Math.abs(r - b.r), Math.abs(c - b.c)) }); return out; };
      const spent = () => { p.s = null; q.s = null; };
      if (p.s === 'x' && q.s === 'x') { spent(); return { name: 'everything', cells: all(() => true) }; }
      if (p.s === 'x' || q.s === 'x') {
        const [ball, other, at] = p.s === 'x' ? [p, q, a] : [q, p, b];
        ball.target = other.k;
        const turned = [];
        if (other.s) for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
          const t = g[r][c];
          if (t.k === other.k && !t.s) { t.s = other.s === 'b' ? 'b' : this.random() < 0.5 ? 'h' : 'v'; turned.push(t); }
        }
        return { name: 'ball', cells: [{ ...at, delay: 0 }], turned };
      }
      if (!p.s || !q.s) return null;
      const bombs = (p.s === 'b') + (q.s === 'b');
      spent();
      if (bombs === 2) return { name: 'bigbark', cells: all((r, c) => Math.abs(r - b.r) <= 2 && Math.abs(c - b.c) <= 2) };
      const reach = bombs ? 1 : 0;
      return { name: bombs ? 'stampede' : 'cross', reach, cells: all((r, c) => Math.abs(r - b.r) <= reach || Math.abs(c - b.c) <= reach) };
    }
    shuffle() {
      const flat = this.grid.flat();
      let tries = 0;
      do {
        if (tries++ > 200) { this.fill(); return; }
        for (let i = flat.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [flat[i], flat[j]] = [flat[j], flat[i]]; }
        for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) this.grid[r][c] = flat[key(r, c)];
      } while (this.groups().length || !this.hint());
    }
    mudLeft() { return this.mud.flat().reduce((a, b) => a + b, 0); }
  }

  // Tracks goals, moves and score for one attempt at a level
  class Attempt {
    constructor(index, random) {
      this.index = index;
      this.level = LEVELS[index];
      this.board = new Board(this.level, random);
      this.moves = this.level.moves;
      this.score = 0;
      this.goals = Object.entries(this.level.goals).map(([what, n]) => ({ what, left: what === 'mud' ? this.board.mudLeft() : n }));
    }
    take(result, chain) {
      let points = result.cleared.length * 20 * chain + result.blasts.length * 60 + result.cleaned.length * 30;
      this.score += points;
      for (const g of this.goals)
        g.left = Math.max(0, g.left - (g.what === 'mud' ? result.cleaned.length : result.cleared.filter(x => x.p.k === +g.what).length));
      return points;
    }
    get won() { return this.goals.every(g => g.left === 0); }
    stars() { const m = this.level.moves; const spare = this.moves / m; return spare >= 0.3 ? 3 : spare >= 0.12 ? 2 : 1; }
  }

  const api = { W, H, LEVELS, Board, Attempt, rng, inside };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Rules = api;
})(this);
