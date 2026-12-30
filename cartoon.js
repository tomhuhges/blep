// Draws any pet from a short description, always in the same set of poses.
(function (root) {
  const INK = '#241615';
  const PETS = {
    frenchie: { label: 'Your dog', kind: 'dog', ears: 'bat', snout: 'flat', coat: '#4a4142', shade: '#352d2f', light: '#8b8080', chest: '#f3ece2', ear: '#b9767a', eye: '#6b3f22', blaze: 'spot', jumper: '#f7c81e', trim: '#fff4d6', toy: '#ffd23a' },
    golden: { label: 'Golden retriever', kind: 'dog', ears: 'floppy', snout: 'long', coat: '#eab465', shade: '#cf9142', light: '#fbe3b5', chest: '#fbe3b5', ear: '#d08c45', eye: '#5a341c', fluffy: true, jumper: '#e5484d', trim: '#fff', toy: '#ffd23a' },
    persian: { label: 'White fluffy cat', kind: 'cat', ears: 'cat', snout: 'cat', coat: '#fbf7f2', shade: '#ddd3cb', light: '#ffffff', chest: '#ffffff', ear: '#f7b8bd', eye: '#4aa3df', fluffy: true, jumper: '#6a5acd', trim: '#ffe08a', toy: '#ffd23a' },
    tabby: { label: 'Ginger tabby', kind: 'cat', ears: 'cat', snout: 'cat', coat: '#f0994a', shade: '#cf6f22', light: '#fff1de', chest: '#fff1de', ear: '#f7a9a0', eye: '#6fae3c', stripes: '#c8641c', jumper: '#1f8a8a', trim: '#fff', toy: '#ffd23a' },
    jack: { label: 'Jack Russell', kind: 'dog', ears: 'floppy', snout: 'long', coat: '#fdfaf5', shade: '#ddd2c6', light: '#ffffff', chest: '#ffffff', ear: '#8a4f2a', eye: '#4a2c18', patch: '#9c5a30', earCoat: '#9c5a30', jumper: '#3a7bd5', trim: '#fff', toy: '#ffd23a' },
  };
  const flip = s => `<g transform="matrix(-1 0 0 1 200 0)">${s}</g>`;
  const both = s => s + flip(s);
  const line = (d, w = 4, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const shape = (d, f, w = 5) => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
  const oval = (x, y, a, b, f, w = 0) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"${w ? ` stroke="${INK}" stroke-width="${w}"` : ''}/>`;
  const tint = (c, cat) => oval(100, cat ? 126 : 132, 58, 50, c);
  let uid = 0;

  // A shape's outline, broken into soft tufts for fluffy pets
  function tufts(cx, cy, rx, ry, n, depth) {
    let d = '';
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2 - Math.PI / 2, m = (i - 0.5) / n * Math.PI * 2 - Math.PI / 2;
      const p = (t, k) => `${(cx + Math.cos(t) * rx * k).toFixed(1)} ${(cy + Math.sin(t) * ry * k).toFixed(1)}`;
      d += i ? `Q${p(m, 1 + depth)} ${p(a, 1)}` : `M${p(a, 1)}`;
    }
    return d + 'Z';
  }

  function head(p, mood) {
    const id = 'c' + uid++, cat = p.kind === 'cat', flat = p.snout === 'flat';
    const skull = p.fluffy ? tufts(100, 120, cat ? 72 : 66, cat ? 62 : 66, 15, 0.13)
      : cat ? 'M34 122C32 82 62 62 100 62S168 82 166 122C166 162 136 184 100 184S34 162 34 122Z'
      : flat ? 'M34 118C32 72 66 56 100 56S168 72 166 118C172 132 172 150 160 164C146 182 122 188 100 188S54 182 40 164C28 150 28 132 34 118Z'
      : 'M42 112C40 72 68 54 100 54S160 72 158 112C158 152 134 188 100 188S42 152 42 112Z';
    const earC = p.earCoat || p.coat;
    const ears = {
      bat: both(shape('M48 98C28 66 24 16 48 7C74 3 94 40 92 66Z', earC) + `<path d="M54 84C40 58 38 28 50 20C66 20 80 46 80 64Z" fill="${p.ear}"/>`),
      cat: both(shape('M38 104L36 30Q38 20 48 26L98 66Z', earC) + `<path d="M48 84L46 42L80 66Z" fill="${p.ear}"/>`),
      floppy: '',
    }[p.ears];
    const flops = p.ears === 'floppy' ? both(shape('M66 62C36 50 12 78 14 124C15 156 42 160 50 134C54 112 62 98 78 82Z', p.earCoat || p.ear)) : '';
    let marks = `<path d="M20 150Q100 212 180 150V200H20Z" fill="${p.shade}" opacity=".55"/>`;
    if (p.blaze === 'spot') marks += '<path d="M101 66Q110 78 101 96Q93 80 101 66Z" fill="#fff"/>';
    if (p.blaze === 'stripe') marks += '<path d="M88 40H112C110 90 122 112 134 150H66C78 112 90 90 88 40Z" fill="#fff"/>';
    if (p.mask) marks += tint(p.mask, cat);
    if (p.patch) marks += oval(138, 98, 34, 36, p.patch);
    if (p.stripes) marks += line('M100 60V88M82 62L86 84M118 62L114 84M34 122L52 126M34 140L52 138M166 122L148 126M166 140L148 138', 8, p.stripes);
    if (!cat && !flat) marks += `<path d="M100 60C88 92 74 104 68 140H132C126 104 112 92 100 60Z" fill="${p.light}"/>`;

    // Eyes
    const ex = cat ? 35 : flat ? 37 : 31, ey = cat ? 116 : 110, r = cat ? 19 : 18, look = { side: [-8, 1], blep: [0, 0], happy: [0, -1], shock: [0, 0], sleepy: [0, 0] }[mood];
    let eyes = '';
    for (const s of [-1, 1]) {
      const x = 100 + s * ex;
      if (mood === 'sleepy') { eyes += line(`M${x - 14} ${ey + 2}Q${x} ${ey + 15} ${x + 14} ${ey + 2}`, 5); continue; }
      if (mood === 'happy') { eyes += line(`M${x - 15} ${ey + 6}Q${x} ${ey - 18} ${x + 15} ${ey + 6}`, 6); continue; }
      const R = mood === 'shock' ? r + 3 : r, q = mood === 'shock' ? 8 : mood === 'blep' ? r - 7.5 : r - 5;
      eyes += `<clipPath id="${id}${s}"><circle cx="${x}" cy="${ey}" r="${R}"/></clipPath>` + oval(x, ey, R, R, '#fff', 4)
        + `<g clip-path="url(#${id}${s})">` + oval(x + look[0], ey + look[1], q + 3, q + 3, p.eye) + oval(x + look[0], ey + look[1], q - 1, q - 1, '#150c0c')
        + oval(x + look[0] - 4, ey + look[1] - 5, 4, 4, '#fff') + oval(x + look[0] + 4, ey + look[1] + 4, 2, 2, '#fff')
        + (mood === 'side' ? `<path d="M${x - 26} ${ey - 26}H${x + 26}V${ey - 5}H${x - 26}Z" fill="${p.patch && s > 0 ? p.patch : p.coat}"/>` : '') + '</g>'
        + (mood === 'side' ? line(`M${x - 17} ${ey - 5}H${x + 17}`, 5) : '');
      if (mood === 'shock') eyes += line(`M${x - 11} ${ey - 32}Q${x} ${ey - 39} ${x + 11} ${ey - 32}`, 5);
    }

    // Mouth goes behind the muzzle, nose on top
    const my = cat ? 146 : flat ? 150 : 154, tongue = '#ff7f96';
    let mouth = '', lip = '';
    const jowl = cat ? [18, 14, 15] : flat ? [31, 25, 26] : [24, 21, 21];
    if (mood === 'happy') mouth = shape(`M${100 - jowl[2] - 2} ${my + 4}Q100 ${my + 50} ${100 + jowl[2] + 2} ${my + 4}Z`, '#6d1f2c', 4) + `<path d="M${100 - 15} ${my + 20}Q100 ${my + 6} ${115} ${my + 20}Q${112} ${my + (cat ? 32 : 46)} 100 ${my + (cat ? 32 : 46)}T${85} ${my + 20}Z" fill="${tongue}" stroke="${INK}" stroke-width="3.5"/>`;
    if (mood === 'shock') mouth = oval(100, my + 20, 12, 15, '#6d1f2c', 4);
    if (mood === 'blep' || (mood === 'side' && flat)) lip = `<path d="M96 ${my + 9}H122V${my + 20}Q121 ${my + 34} 109 ${my + 34}T96 ${my + 20}Z" fill="${tongue}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` + line(`M109 ${my + 14}V${my + 24}`, 2.5, '#d6506c');
    const muzzle = oval(100 - jowl[2] + 3, my, jowl[0], jowl[1], p.light) + oval(100 + jowl[2] - 3, my, jowl[0], jowl[1], p.light);
    const ny = cat ? 134 : flat ? 131 : 132;
    const smile = line(`M${100 - jowl[2]} ${my + 8}Q${100 - jowl[2] / 2} ${my + 20} 100 ${my + 6}Q${100 + jowl[2] / 2} ${my + 20} ${100 + jowl[2]} ${my + 8}M100 ${ny + 4}V${my + 6}`, 4, lum(p.light) < 105 ? '#e8d8cc' : INK);
    const nose = cat ? `<path d="M91 ${ny - 5}H109Q110 ${ny} 100 ${ny + 7}Q90 ${ny} 91 ${ny - 5}Z" fill="#ef8791" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`
      : `<path d="M82 ${ny - 5}Q84 ${ny - 13} 100 ${ny - 13}T118 ${ny - 5}Q116 ${ny + 9} 100 ${ny + 10}T82 ${ny - 5}Z" fill="#171011"${lum(p.light) < 75 ? ' stroke="#8d7a74" stroke-width="3"' : ''}/>` + oval(93, ny - 6, 6, 3, '#6a5c5e');
    const extra = cat ? both(line('M66 146L22 138M66 153L24 159', 3, p.coat === '#fbf7f2' ? '#a89a92' : '#fff')) : flat ? line('M82 118Q100 104 118 118', 4, p.shade) + both(oval(74, 152, 2, 2, INK) + oval(68, 146, 2, 2, INK)) : both(oval(80, 154, 2, 2, INK) + oval(74, 149, 2, 2, INK));
    const cheeks = mood === 'happy' || mood === 'sleepy' ? both(oval(48, 138, 10, 6, '#ff7f96')).replace(/fill=/g, 'opacity=".55" fill=') : '';
    return `${ears}<clipPath id="${id}"><path d="${skull}"/></clipPath><path d="${skull}" fill="${p.coat}"/><g clip-path="url(#${id})">${marks}</g><path d="${skull}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>${flops}${cheeks}${mouth}${muzzle}${lip}${smile}${nose}${extra}${eyes}`;
  }

  const at = (x, y, k, s, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})">${s}</g>`;
  const paw = (x, y, f) => oval(x, y, 21, 14, f, 5) + line(`M${x - 6} ${y + 2}V${y + 9}M${x + 6} ${y + 2}V${y + 9}`, 3);
  function tail(p, d, d2) { return p.ears === 'bat' ? '' : line(d, p.fluffy ? 30 : 20) + line(d, p.fluffy ? 21 : 11, p.coat) + (p.stripes ? line(d2, 11, p.stripes) : ''); }
  const POSES = {
    // Sitting, front on, in a jumper
    sit: p => [260, 330, tail(p, 'M196 290C250 290 246 230 226 218', 'M239 254L240 250')
      + shape('M62 298C40 250 62 178 130 178S220 250 198 298Q130 318 62 298Z', p.coat)
      + oval(66, 296, 30, 20, p.coat, 5) + oval(194, 296, 30, 20, p.coat, 5)
      + shape('M58 262C62 208 84 180 130 180S198 208 202 262Q130 286 58 262Z', p.jumper)
      + line('M66 236Q130 260 194 236', 9, p.trim) + line('M61 254Q130 278 199 254', 5, INK)
      + shape('M98 262V300M98 262', p.coat) + `<path d="M92 262Q110 268 124 266V304H92Z" fill="${p.coat}"/><path d="M168 262Q150 268 136 266V304H168Z" fill="${p.coat}"/>` + line('M92 266V302M124 270V302M136 270V302M168 266V302', 5)
      + paw(108, 306, p.light) + paw(152, 306, p.light) + at(24, 2, 1.06, head(p, p.kind === 'cat' ? 'side' : 'blep'))],
    // Running to the left
    run: p => [360, 250, tail(p, 'M286 130C330 120 340 88 332 66', 'M334 92L334 86')
      + shape('M264 158C300 170 322 200 336 206C346 218 328 230 312 222C288 212 262 200 244 186Z', p.shade) + shape('M170 176C150 200 120 206 98 202C82 206 84 224 100 226C140 230 176 216 200 190Z', p.shade)
      + shape('M120 130C150 96 260 92 292 122C312 150 292 186 250 190C200 200 140 196 122 172Z', p.coat)
      + shape('M150 104C190 94 226 94 250 101C258 130 254 166 244 191C214 197 180 197 154 190C146 160 146 130 150 104Z', p.jumper) + line('M172 101Q166 146 176 194M228 97Q236 146 224 194', 8, p.trim)
      + shape('M254 162C282 180 300 196 304 218C302 232 280 232 276 218C268 206 246 200 236 188Z', p.coat) + shape('M156 176C136 196 108 194 82 180C66 178 62 196 76 204C112 222 156 218 184 192Z', p.coat)
      + at(6, 0, 0.92, head(p, 'happy'), 0)],
    // Flat out after a loss
    flop: p => [340, 230, tail(p, 'M250 96C290 84 306 60 300 40', 'M299 66L300 62')
      + shape('M150 110C170 60 262 56 290 112C304 150 290 186 262 192H120Z', p.coat) + shape('M150 108C166 74 206 62 238 68C252 104 252 150 244 194H120Z', p.jumper) + line('M214 66Q232 120 222 192', 9, p.trim)
      + oval(272, 190, 34, 18, p.coat, 5) + paw(40, 204, p.light) + paw(196, 204, p.light) + at(16, 8, 1.03, head(p, 'sleepy'))],
  };
  function svg(w, h, art, border = 9) {
    // The white sticker edge is the whole drawing again, underneath, as one thick white line
    const under = art.replace(/fill="(?!none)[^"]*"/g, 'fill="#fff"').replace(/stroke="[^"]*"/g, 'stroke="#fff"').replace(/opacity="[^"]*"/g, '').replace(/<g clip-path[^>]*>.*?<\/g>/g, '').replace(/<clipPath.*?<\/clipPath>/g, '')
      .replace(/stroke-width="([\d.]+)"/g, (_, n) => `stroke-width="${+n + border * 2}"`);
    const m = border + 3;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-m} ${-m} ${w + 2 * m} ${h + 2 * m}" width="${(w + 2 * m) * 2}" height="${(h + 2 * m) * 2}"><g stroke-linejoin="round">${under}</g>${art}</svg>`;
  }
  const duck = p => `<g>${shape('M30 96C22 130 50 160 96 160S172 132 168 92C166 74 152 92 132 96C118 98 112 90 114 80C122 44 96 22 70 28C42 34 36 62 48 80C36 82 32 88 30 96Z', p.toy, 6)}<path d="M44 128C70 150 130 150 160 116C156 146 128 156 96 156S48 146 44 128Z" fill="#e29a00" opacity=".6"/>${shape('M46 62C26 58 10 66 12 76C24 86 44 82 50 76Z', '#ff8a1f', 5)}${oval(70, 56, 6, 8, INK)}${oval(72, 53, 2, 3, '#fff')}${line('M92 112C104 132 134 130 146 108', 5)}</g>`;
  // Checks a description before it is drawn. It may come from Claude or from storage, so only known words
  // and plain colours get through, and near-black fur is lifted so the lines still show.
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const lum = h => { const [r, g, b] = rgb(h); return r * 0.3 + g * 0.59 + b * 0.11; };
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
  function clean(d) {
    d = d && typeof d === 'object' ? d : {};
    const pick = (v, list, or) => (list.includes(v) ? v : or);
    const col = (v, or) => (/^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : or);
    const lift = (c, min) => { for (let i = 0; i < 12 && lum(c) < min; i++) c = mix(c, '#ffffff', 0.06); return c; };
    const kind = pick(d.kind, ['dog', 'cat'], 'dog'), coat = lift(col(d.coat, '#c8935a'), 66), light = lift(col(d.light, mix(coat, '#ffffff', 0.6)), 52);
    return {
      kind, coat, light, shade: mix(coat, '#3a1f1a', 0.22), chest: light,
      ears: kind === 'cat' ? 'cat' : pick(d.ears, ['bat', 'floppy', 'cat'], 'floppy'),
      snout: kind === 'cat' ? 'cat' : pick(d.snout, ['flat', 'long'], 'long'),
      ear: col(d.ear, '#d98f8f'), earCoat: d.earCoat ? lift(col(d.earCoat, coat), 60) : null,
      eye: col(d.eye, '#5a341c'), fluffy: d.fluffy === true,
      blaze: pick(d.blaze, ['spot', 'stripe'], null),
      stripes: d.stripes ? col(d.stripes, null) : null, patch: d.patch ? col(d.patch, null) : null,
      mask: d.mask ? lift(col(d.mask, null) || coat, 60) : null,
      jumper: col(d.jumper, '#f7c81e'), trim: '#fff4d6', toy: '#ffd23a',
    };
  }
  const Cartoon = {
    PETS, clean,
    art(pet, name) {
      const p = typeof pet === 'string' ? PETS[pet] : pet;
      if (name === 'toy') return svg(182, 180, duck(p));
      if (POSES[name]) return svg(...POSES[name](p));
      return svg(200, 204, head(p, name));
    },
    url: (pet, name) => 'data:image/svg+xml,' + encodeURIComponent(Cartoon.art(pet, name)),
  };
  if (typeof module !== 'undefined') module.exports = Cartoon; else root.Cartoon = Cartoon;
})(this);
