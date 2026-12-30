// All sounds are made on the fly with Web Audio, so there are no audio files to load.
(function () {
  let ctx, out, noise;
  const S = { on: true };
  S.unlock = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      const squash = ctx.createDynamicsCompressor();
      out = ctx.createGain();
      out.gain.value = 0.5;
      out.connect(squash).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  };
  const ready = () => S.on && ctx && ctx.state === 'running';
  function envelope(t, peak, len, attack = 0.006) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    g.connect(out);
    return g;
  }
  function tone(type, freqs, len, vol, delay = 0) {
    const t = ctx.currentTime + delay, o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freqs[0], t);
    freqs.slice(1).forEach((f, i) => o.frequency.exponentialRampToValueAtTime(f, t + (len * (i + 1)) / (freqs.length - 1)));
    o.connect(envelope(t, vol, len));
    o.start(t); o.stop(t + len + 0.02);
  }
  function hiss(from, to, len, vol, delay = 0, q = 1) {
    const t = ctx.currentTime + delay, n = ctx.createBufferSource(), f = ctx.createBiquadFilter();
    n.buffer = noise; n.loop = true;
    f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + len);
    n.connect(f).connect(envelope(t, vol, len));
    n.start(t); n.stop(t + len + 0.02);
  }
  function bark(delay = 0, pitch = 1) {
    const t = ctx.currentTime + delay, o = ctx.createOscillator(), len = 0.17;
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(230 * pitch, t);
    o.frequency.exponentialRampToValueAtTime(410 * pitch, t + 0.035);
    o.frequency.exponentialRampToValueAtTime(130 * pitch, t + len);
    const g = envelope(t, 0.9, len, 0.01);
    for (const [f, q] of [[620, 3], [1250, 4]]) {
      const b = ctx.createBiquadFilter();
      b.type = 'bandpass'; b.frequency.value = f * pitch; b.Q.value = q;
      o.connect(b).connect(g);
    }
    o.start(t); o.stop(t + len + 0.02);
    hiss(900, 400, 0.12, 0.35, delay, 0.8);
  }
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  const sounds = {
    swap: () => hiss(500, 1500, 0.12, 0.14),
    no: () => { tone('sine', [230, 150], 0.13, 0.35); tone('sine', [190, 120], 0.16, 0.35, 0.12); },
    pop: chain => {
      const f = 392 * 2 ** (SCALE[Math.min(chain - 1, 10)] / 12);
      tone('triangle', [f * 0.7, f], 0.16, 0.5);
      tone('sine', [f * 1.5, f * 1.5], 0.22, 0.22, 0.05);
      hiss(2200, 900, 0.05, 0.2);
    },
    land: () => tone('sine', [170, 95], 0.07, 0.16),
    made: () => [0, 4, 7, 12].forEach((n, i) => tone('triangle', [660 * 2 ** (n / 12), 660 * 2 ** (n / 12)], 0.13, 0.26, i * 0.045)),
    zoom: () => { hiss(350, 3200, 0.38, 0.4); for (let i = 0; i < 6; i++) tone('sine', [240, 110], 0.05, 0.35, i * 0.055); },
    bark: () => bark(),
    bigbark: () => { bark(0, 0.85); bark(0.2, 0.75); },
    meow: () => { tone('sawtooth', [420, 780, 700, 430], 0.42, 0.13); tone('sine', [840, 1500, 1300, 800], 0.42, 0.16); },
    squeak: () => { tone('sine', [850, 1750, 1300], 0.13, 0.35); tone('sine', [1300, 2100, 950], 0.17, 0.35, 0.15); },
    clean: () => hiss(2600, 5200, 0.1, 0.13),
    goal: () => tone('sine', [1318, 1318], 0.09, 0.12),
    win: () => { [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => tone('triangle', [523 * 2 ** (n / 12), 523 * 2 ** (n / 12)], i === 6 ? 0.5 : 0.17, 0.4, i * 0.11)); tone('triangle', [1047, 1568], 0.3, 0.3, 0.95); },
    star: () => tone('triangle', [880, 1320], 0.25, 0.35),
    lose: () => { tone('sine', [520, 430, 260], 0.55, 0.3); hiss(700, 300, 0.4, 0.12, 0.5); },
    tap: () => tone('sine', [420, 620], 0.07, 0.25),
  };
  S.play = (name, arg) => { if (ready()) sounds[name](arg); };
  window.Sound = S;
})();
