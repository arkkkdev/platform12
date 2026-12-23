/* Platform 12: the sound of rain.
   Steady filtered noise sounds like a badly tuned radio, because real rain is not one sound but thousands of separate
   small ones. So this builds rain drop by drop: a soft far-off wash, a patter of small drops, and close ones that splat on
   the pavement, thud on umbrellas or plink into puddles. Each layer is a loop of a different length, so the mix does not
   audibly repeat. It is all worked out in the browser; there are no sound files. */
window.P12Rain = (ac, to) => {
  const SR = ac.sampleRate, TAU = Math.PI * 2, rnd = Math.random, out = ac.createGain();
  out.gain.value = 0;
  const soft = ac.createBiquadFilter(); soft.type = 'highshelf'; soft.frequency.value = 5200; soft.gain.value = -7;
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -16; lim.knee.value = 8; lim.ratio.value = 6; lim.attack.value = .002; lim.release.value = .09; /* keeps the odd very close drop from jumping out */
  out.connect(soft).connect(lim).connect(to || ac.destination);
  const range = (a, b) => a * Math.pow(b / a, rnd());                /* even spread in pitch or time */
  const loud = (lo, pw) => lo + (1 - lo) * Math.pow(rnd(), pw);      /* most drops are quiet, a few are not */

  /* one drop, written into a looping stereo buffer; the ear nearer to it hears it louder and a moment sooner */
  function add(L, R, t, x, len, amp, f) { const n = L.length, m = len | 0, gl = amp * Math.cos((x + 1) * Math.PI / 4), gr = amp * Math.sin((x + 1) * Math.PI / 4), lag = (x * .0006 * SR) | 0, s = (t * n) | 0;
    for (let i = 0; i < m; i++) { const v = f(i); L[(s + i + Math.max(0, lag)) % n] += v * gl; R[(s + i + Math.max(0, -lag)) % n] += v * gr } }
  /* a burst of noise through a small resonance: the tick of a drop on something hard */
  function tick(L, R, freq, dec, q, amp) { const w = TAU * freq / SR, r = Math.exp(-w / (2 * q)), a = 2 * r * Math.cos(w), b = -r * r, g = 1 - r, d = Math.exp(-1 / (dec * SR)); let y1 = 0, y2 = 0, e = 1;
    add(L, R, rnd(), rnd() * 2 - 1, dec * SR * 7, amp, () => { const y = g * (rnd() * 2 - 1) * e * 6 + a * y1 + b * y2; y2 = y1; y1 = y; e *= d; return y }) }
  /* a trapped air bubble ringing under the surface: the plink of a puddle */
  function plink(L, R, amp) { const f = range(750, 2900), dec = range(.010, .042), up = .06 + rnd() * .22, d = Math.exp(-1 / (dec * SR)), len = dec * SR * 6; let ph = 0, e = 1;
    add(L, R, rnd(), rnd() * 1.6 - .8, len, amp, i => { ph += TAU * f * (1 + up * i / len) / SR; e *= d; return Math.sin(ph) * e * Math.min(1, i / (SR * .0012)) }) }
  /* a dull thud on cloth or an awning */
  function thud(L, R, amp) { const f = range(170, 480), dec = range(.006, .016), d = Math.exp(-1 / (dec * SR)); let ph = 0, e = 1, n = 0;
    add(L, R, rnd(), rnd() * 1.4 - .7, dec * SR * 7, amp, i => { ph += TAU * f * (1 - .25 * Math.min(1, i / (SR * .03))) / SR; e *= d; n += .22 * ((rnd() * 2 - 1) - n); return (Math.sin(ph) * .7 + n * 1.3) * e * Math.min(1, i / (SR * .0008)) }) }

  /* far-off rain: rounded noise that slowly swells and thins like gusts, different in each ear */
  function wash(ch) { const n = ch.length, p1 = rnd() * TAU, p2 = rnd() * TAU, X = (SR * .5) | 0; let a = 0, b = 0, c = 0; const k1 = 1 - Math.exp(-TAU * 1500 / SR), k2 = 1 - Math.exp(-TAU * 3600 / SR), k3 = 1 - Math.exp(-TAU * 260 / SR), head = new Float32Array(X);
    for (let i = 0; i < n + X; i++) { const w = rnd() * 2 - 1; a += k1 * (w - a); b += k2 * (a - b); c += k3 * (b - c); const u = i / n * TAU, v = (b - c * .75) * (1 + .20 * Math.sin(u + p1) + .13 * Math.sin(3 * u + p2)); if (i < X) head[i] = v; else if (i < n) ch[i] = v; else { const t = (i - n) / X; ch[i - n] = head[i - n] * Math.sqrt(t) + v * Math.sqrt(1 - t) } } }

  const layers = [], playing = []; let off = false;
  function loop(secs, gain, steps) { const b = ac.createBuffer(2, Math.round(secs * SR), SR), L = b.getChannelData(0), R = b.getChannelData(1), g = ac.createGain(); g.gain.value = 0; g.connect(out); layers.push(b);
    /* built in small pieces so the picture never stutters */
    const q = steps(L, R, secs); (function next() { if (off) return; const t0 = performance.now(); while (q.length && performance.now() - t0 < 5) q.shift()(); if (q.length) return setTimeout(next, 12);
      const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.connect(g); s.start(); playing.push(s); g.gain.setTargetAtTime(gain, ac.currentTime, .6) })() }
  const many = (count, f) => Array.from({ length: Math.ceil(count / 12) }, () => () => { for (let i = 0; i < 12; i++) f() });
  loop(9.7, .80, (L, R) => [() => wash(L), () => wash(R)]);
  loop(11.3, .46, (L, R, s) => many(1100 * s, () => tick(L, R, range(1100, 5200), range(.0007, .0030), 1.4, .55 * loud(.05, 3.2))));
  loop(17.9, .36, (L, R, s) => [...many(40 * s, () => tick(L, R, range(500, 2100), range(.003, .011), 1.9, .85 * loud(.10, 2.6))), ...many(7 * s, () => thud(L, R, .60 * loud(.15, 2))), ...many(4.5 * s, () => plink(L, R, .20 * loud(.12, 2.2)))]);
  return { gain: out.gain, layers, out, stop() { off = true; playing.forEach(s => s.stop()); lim.disconnect() } };
};
