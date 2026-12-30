// "Change pet": photos in, a short description out, and Cartoon draws it.
{
const $ = id => document.getElementById(id);
const { saved, save, loadPet } = Blep;
let pet = Cartoon.clean(saved.pet || Cartoon.PETS.frenchie), job = 0, ai = false;

const PROMPT = `These photos all show one pet. Describe its looks so that a cartoon can be drawn from fixed parts. If several animals are visible, use the one that appears most or is most prominent. Judge the fur's true colour, allowing for warm or dim lighting. Pick lively cartoon versions of the colours, not muddy averages.
Reply with only a JSON object with these keys:
"found": true if there is a dog or cat in the photos, otherwise false
"kind": "dog" or "cat"
"ears": "bat" (large, upright and rounded, like a French bulldog or corgi), "cat" (upright and pointed, like a cat, husky or German shepherd) or "floppy" (hanging or folded)
"snout": "flat" (pug, bulldog, boxer) or "long" (every other dog)
"fluffy": true only if the fur is long enough to hide the outline of the head
"coat": main fur colour of the head, as #rrggbb
"light": colour of the fur on the muzzle, around the mouth, as #rrggbb
"earCoat": fur colour of the outside of the ears as #rrggbb, or null if it matches the coat
"ear": colour of the inside of the ears, as #rrggbb
"eye": iris colour, as #rrggbb
"mask": colour of a dark mask covering the middle of the face, like a pug or Siamese, as #rrggbb, or null
"blaze": "stripe" (a broad white stripe down the face), "spot" (a small white mark on the forehead) or null
"stripes": colour of tabby or brindle stripes if clearly visible, as #rrggbb, or null
"patch": colour of a patch around one eye, as #rrggbb, or null
"jumper": colour of any clothes, collar or bandana it wears, otherwise a bright colour that suits the fur, as #rrggbb`;

const small = file => new Promise((ok, no) => {
  const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => {
    const k = Math.min(1, 1024 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = im.naturalWidth * k; c.height = im.naturalHeight * k;
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    c.toBlob(b => (b ? ok(b) : no(new Error('image'))), 'image/jpeg', 0.85);
  };
  im.onerror = () => { URL.revokeObjectURL(url); no(new Error('image')); };
  im.src = url;
});
const tell = t => { $('photo-say').textContent = t; };
// Outside Claude there is nothing to read the photos, so leave that part out
if (!(window.claude && window.claude.use)) { $('photo-part').hidden = true; $('maker-title').textContent = 'Choose a pet'; $('samples-title').hidden = true; }
const asking = window.claude && window.claude.use ? window.claude.use('sample').catch(() => null) : Promise.resolve(null);

$('photos').onchange = async () => {
  const files = [...$('photos').files].slice(0, 4), mine = ++job;
  $('photos').value = '';
  if (!files.length) return;
  $('photo-part').className = 'wait'; tell('Having a good look at your pet…');
  try {
    const images = await Promise.all(files.map(small)), sample = await asking;
    if (!sample) throw { code: 'missing' };
    const d = await sample.json(PROMPT, { images, modelTier: 'default' });
    if (mine !== job) return;
    if (!d || d.found === false) tell('I couldn’t find a dog or cat in there. Try a photo with the face clearly showing.');
    else { ai = false; pet = Cartoon.clean(d); draw(); tell('Here’s your pet. Change anything that isn’t right below.'); }
  } catch (e) {
    if (mine !== job) return;
    tell(e.message === 'image' ? 'One of those photos wouldn’t open. Try a different one.'
      : e.code === 'rate_limited' ? 'Too many tries for now. Wait a few minutes, or build your pet by hand below.'
      : e.code === 'missing' || e.code === 'not_granted' ? 'Reading photos isn’t available here. It needs you to be signed in to Claude and to allow it. You can still build your pet by hand below.'
      : 'That didn’t work. Try again, or build your pet by hand below.');
  } finally { if (mine === job) $('photo-part').className = ''; }
};

const ROWS = [
  ['Animal', 'kind', [['Dog', 'dog'], ['Cat', 'cat']]],
  ['Ears', 'ears', [['Upright', 'bat'], ['Pointed', 'cat'], ['Floppy', 'floppy']], 'dog'],
  ['Nose', 'snout', [['Flat', 'flat'], ['Longer', 'long']], 'dog'],
  ['Fur', 'fluffy', [['Short', false], ['Fluffy', true]]],
  ['White mark', 'blaze', [['None', null], ['Spot', 'spot'], ['Stripe', 'stripe']]],
  ['Pattern', 'pattern', [['Plain', ''], ['Stripes', 'stripes'], ['Eye patch', 'patch'], ['Dark face', 'mask']]],
];
const COLOURS = [['Fur', 'coat'], ['Muzzle', 'light'], ['Ears', 'earCoat'], ['Eyes', 'eye'], ['Jumper', 'jumper']];
function change(key, v) {
  const next = { ...pet };
  if (key === 'pattern') { next.stripes = next.patch = next.mask = null; if (v) next[v] = v === 'stripes' ? pet.shade : v === 'mask' ? '#4d3a36' : '#8a5230'; }
  else next[key] = v;
  if (key === 'kind') { next.ears = v === 'cat' ? 'cat' : 'floppy'; next.snout = 'long'; }
  pet = Cartoon.clean(next); draw(key);
}
function draw(from) {
  for (const n of ['blep', 'side', 'happy', 'shock']) $('m-' + n).src = ai ? `ai/${n}.webp` : Cartoon.url(pet, n);
  $('tweaks').hidden = $('tweak-title').hidden = ai;
  if (from && COLOURS.some(c => c[1] === from)) return; // keep the open colour picker alive
  $('tweaks').replaceChildren(...ROWS.filter(r => !r[3] || r[3] === pet.kind).map(([name, key, opts]) => {
    const row = document.createElement('div'), label = document.createElement('span');
    row.className = 'row'; label.textContent = name; row.append(label);
    const now = key === 'pattern' ? (pet.stripes ? 'stripes' : pet.patch ? 'patch' : pet.mask ? 'mask' : '') : pet[key];
    for (const [text, v] of opts) { const b = document.createElement('button'); b.textContent = text; b.setAttribute('aria-pressed', now === v); b.onclick = () => change(key, v); row.append(b); }
    return row;
  }));
  const box = document.createElement('div'); box.className = 'swatches';
  for (const [text, key] of COLOURS) { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'color'; i.id = 'colour-' + key; i.value = pet[key] || pet.coat; i.oninput = () => change(key, i.value); l.append(i, text); box.append(l); }
  $('tweaks').append(box);
}
{
  const b = document.createElement('button'), im = document.createElement('img');
  im.src = 'ai/blep.webp'; im.alt = 'Your dog, drawn by AI'; b.append(im);
  b.onclick = () => { job++; $('photo-part').className = ''; ai = true; draw(); };
  $('samples').append(b);
}
for (const [id, p] of Object.entries(Cartoon.PETS)) {
  const b = document.createElement('button'), im = document.createElement('img');
  im.src = Cartoon.url(Cartoon.clean(p), 'blep'); im.alt = p.label; b.append(im);
  b.onclick = () => { job++; $('photo-part').className = ''; ai = false; pet = Cartoon.clean(p); draw(); };
  $('samples').append(b);
}
$('change').onclick = () => { pet = Cartoon.clean(saved.pet || Cartoon.PETS.frenchie); ai = !saved.pet; draw(); $('maker').hidden = false; $('maker-done').focus({ preventScroll: true }); };
$('maker-done').onclick = async () => { job++; saved.pet = ai ? null : pet; save(); await loadPet(); $('maker').hidden = true; $('photo-part').className = ''; };
}
