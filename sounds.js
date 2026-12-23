/* Platform 12: the background sounds a rider can choose from.
   Like the rain in rain.js, everything here is worked out in the browser, so there are no sound files to download or license.
   Only the sound that is playing gets built. Building happens in OfflineAudioContext, off the main thread, so the picture
   does not stutter.
     Nature sounds are loops of different lengths laid over each other, so the mix does not audibly repeat.
     Music (lofi, piano) is written a passage at a time while it plays, so it never comes round again the same way.
   TRIM evens the sounds out, so that switching does not change how loud the page is. Measure again after changing a sound. */
window.P12Sounds = (() => {
  const LIST = [
    { id: 'rain', name: 'Rain', city: true }, { id: 'storm', name: 'Distant thunder', city: true },
    { id: 'lofi', name: 'Lo-fi beats' }, { id: 'piano', name: 'Soft piano' },
    { id: 'waves', name: 'Ocean waves' }, { id: 'fire', name: 'Fireplace' },
    { id: 'night', name: 'Summer night' }, { id: 'train', name: 'Night train' },
    { id: 'brown', name: 'Deep hum' }, { id: 'none', name: 'No background' }];
  const TRIM = { rain: .42, storm: .44, lofi: 1.13, piano: 2.2, waves: 1.45, fire: .95, night: 3.2, train: .72, brown: .38 };
  const TAU = Math.PI * 2, rnd = Math.random, R = (a, b) => a + rnd() * (b - a), pick = l => l[rnd() * l.length | 0], hz = m => 440 * Math.pow(2, (m - 69) / 12);

  function create(ac) {
    const SR = ac.sampleRate;
    const master = ac.createGain(), duck = ac.createGain(), lim = ac.createDynamicsCompressor();
    master.gain.value = 0; lim.threshold.value = -10; lim.knee.value = 8; lim.ratio.value = 8; lim.attack.value = .004; lim.release.value = .15;
    master.connect(duck).connect(lim).connect(ac.destination);

    /* ---- building blocks. o is the offline context being drawn into, D where its sound goes ---- */
    /* Loops have no seam because everything in them repeats exactly: noise and slow swells fit the loop a whole number of
       times, and an event near the end is also played one loop earlier, so its tail is already ringing at the start. */
    const PRE = 12;
    function render(secs, build) { const n = Math.round(secs * SR), p = PRE * SR | 0, o = new OfflineAudioContext(2, n + p, SR), L = n / SR;
      const at = (t, f) => { f(PRE + t); if (t > L - PRE) f(PRE + t - L) };
      build(o, o.destination, L, at);
      return o.startRendering().then(b => { const c = ac.createBuffer(2, n, SR); for (let i = 0; i < 2; i++) c.copyToChannel(b.getChannelData(i).subarray(p, p + n), i); return c }) }
    function noise(o, L, brown) { const n = Math.round(L * SR), b = o.createBuffer(2, n, SR);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = rnd() * 2 - 1;
        if (brown) { let l = 0; /* once round to settle, then again for real, so the end meets the start */ const k = brown === 'pink' ? .12 : .02, g = brown === 'pink' ? 2.6 : 6; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { if (j) { l += k * (d[i] - l); d[i] = l * g } else l += k * (d[i] - l) } } }
      const s = o.createBufferSource(); s.buffer = b; s.loop = true; s.start(0, (n - (PRE * SR | 0) % n) % n / SR); return s }
    const filt = (o, type, f, q, g) => { const x = o.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q) x.Q.value = q; if (g) x.gain.value = g; return x };
    const gain = (o, v) => { const g = o.createGain(); g.gain.value = v; return g };
    const pan = (o, v) => { const p = o.createStereoPanner(); p.pan.value = v; return p };
    const chain = (...n) => { n.reduce((a, b) => { a.connect(b); return b }); return n[0] };
    /* a slow swell that fits the loop k times */
    function swell(o, L, k, depth, param) { const s = o.createOscillator(), g = gain(o, depth), a = rnd() * TAU, re = new Float32Array([0, Math.cos(a)]), im = new Float32Array([0, Math.sin(a)]);
      s.setPeriodicWave(o.createPeriodicWave(re, im, { disableNormalization: true })); s.frequency.value = k / L; s.connect(g).connect(param); s.start() }
    /* one short burst, shaped by hand: rises in up seconds, dies away in down */
    function env(g, t, v, up, down) { g.gain.setValueAtTime(0, Math.max(0, t)); g.gain.linearRampToValueAtTime(v, Math.max(0, t) + up); g.gain.setTargetAtTime(0, Math.max(0, t) + up, down / 4) }

    /* ---- players ---- */
    /* a loop starts at a random point, so a visit never opens with the same few seconds */
    const loop = (V, secs, vol, build) => render(secs, build).then(b => { if (V.dead) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; g.gain.value = vol; s.connect(g).connect(V.out); s.start(0, rnd() * b.duration); V.src.push(s) });
    /* passages follow each other exactly in time; the ring of one runs on under the next. The next is written well
       ahead, for slow computers, and the first is short so that the music starts soon after it is chosen. */
    function passages(V, bar, tail, build) { let next = 0, bars = 2; const go = () => { if (V.dead) return; const n = bars, secs = n * bar, o = new OfflineAudioContext(2, Math.ceil((secs + tail) * SR), SR); build(o, n); bars = 8;
        o.startRendering().then(b => { if (V.dead) return; const s = ac.createBufferSource(); s.buffer = b; s.connect(V.out); if (next < ac.currentTime + .05) next = ac.currentTime + .1; s.start(next); V.src.push(s); s.onended = () => { const i = V.src.indexOf(s); if (i >= 0) V.src.splice(i, 1) };
          next += secs; V.wait(go, Math.max(0, next - ac.currentTime - 30)) }) }; go() }

    /* ---- the sounds ---- */
    const KIND = {
      rain(V) { const r = window.P12Rain(ac, V.out); r.gain.value = 1; V.stops.push(r.stop) },

      /* rain heard from indoors, with thunder rolling a long way off every half minute or so. It never cracks close by. */
      storm(V) { const lp = filt(ac, 'lowpass', 1500, .4), r = window.P12Rain(ac, lp); lp.connect(gainTo(V.out, 1.1)); r.gain.value = 1; V.stops.push(r.stop);
        const roll = () => { if (V.dead) return; const secs = R(8, 12), o = new OfflineAudioContext(2, secs * SR | 0, SR), n = noise(o, secs, true), x = R(-.6, .6);
          const cut = filt(o, 'lowpass', 90, .3), body = gain(o, 0), p = pan(o, x); chain(n, filt(o, 'highpass', 32), cut, body, p, o.destination);
          /* a roll is many echoes run together */
          let t = .05, v = R(.5, .8); body.gain.setValueAtTime(0, 0); cut.frequency.setValueAtTime(90, 0);
          while (t < secs - 3) { const up = R(.12, .5), d = R(.25, .9); body.gain.linearRampToValueAtTime(v * R(.6, 1.15), t + up); cut.frequency.linearRampToValueAtTime(90 + 330 * v * rnd(), t + up); body.gain.linearRampToValueAtTime(v * R(.25, .5), t + up + d); cut.frequency.linearRampToValueAtTime(110, t + up + d); t += up + d; v *= R(.72, .98) }
          body.gain.linearRampToValueAtTime(0, secs - .05);
          o.startRendering().then(b => { if (V.dead) return; const s = ac.createBufferSource(); s.buffer = b; s.connect(gainTo(V.out, R(1.1, 2))); s.start(); V.src.push(s); s.onended = () => V.src.splice(V.src.indexOf(s) >>> 0, 1); V.wait(roll, secs + R(14, 38)) }) };
        V.wait(roll, 5) },

      waves(V) { const set = (secs, count, side, dull) => loop(V, secs, 1, (o, D, L, at) => {
          const surf = noise(o, L, 'pink'), hiss = noise(o, L), low = gain(o, .10); chain(noise(o, L, true), filt(o, 'lowpass', 240), low, D); swell(o, L, 2, .04, low.gain);
          for (let i = 0; i < count; i++) { const t0 = (i + R(-.16, .16) + .3) * L / count, big = R(.55, 1), x = side * R(.1, .6), rise = R(2.6, 3.6);
            at(t0, t => { t = Math.max(0, t); /* it gathers, breaks, then drains back down the sand */
              const g = gain(o, 0), f = filt(o, 'lowpass', 260, .3); f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(dull * big, t + rise); f.frequency.setTargetAtTime(420, t + rise + .3, 1.5);
              g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07 * big, t + rise * .55); g.gain.linearRampToValueAtTime(.34 * big, t + rise); g.gain.setTargetAtTime(0, t + rise + .15, 1.25); chain(surf, f, g, pan(o, x), D);
              const h = gain(o, 0); h.gain.setValueAtTime(0, t + rise - .3); h.gain.linearRampToValueAtTime(.030 * big, t + rise + .9); h.gain.setTargetAtTime(0, t + rise + 1, 1.3); chain(hiss, filt(o, 'bandpass', 3400, .5), filt(o, 'lowpass', 5200), h, pan(o, -x), D) }) } });
        set(47, 5, 1, 2100); set(61, 5, -1, 1300) },

      fire(V) { loop(V, 23, 1, (o, D, L) => {
          const roar = gain(o, .34); chain(noise(o, L, true), filt(o, 'bandpass', 130, .5), roar, D); [3, 7, 19, 31].forEach((k, i) => swell(o, L, k, [.09, .06, .045, .03][i], roar.gain));
          const air = gain(o, .010); chain(noise(o, L), filt(o, 'bandpass', 1500, .4), air, D); swell(o, L, 11, .004, air.gain) });
        [[29, 7], [37, 5]].forEach(([secs, rate]) => loop(V, secs, 1, (o, D, L) => { /* wood crackling: tiny snaps that come in flurries, and now and then a pop */
          const n = Math.round(L * SR), b = o.createBuffer(2, n, SR), l = b.getChannelData(0), r = b.getChannelData(1);
          const snap = (t, amp, dec, x) => { const s = t * SR | 0, m = dec * SR * 7 | 0, d = Math.exp(-1 / (dec * SR)); let e = amp, y = 0; for (let i = 0; i < m; i++) { y += .6 * ((rnd() * 2 - 1) * e - y); e *= d; l[(s + i) % n] += y * (1 - x); r[(s + i) % n] += y * x } };
          for (let i = 0; i < L * rate * .5; i++) snap(R(0, L), .06 + .34 * Math.pow(rnd(), 3), R(.0006, .003), R(.3, .7));
          for (let i = 0; i < L * .7; i++) { const t = R(0, L), x = R(.25, .75), c = 3 + rnd() * 9 | 0; for (let j = 0, u = t; j < c; j++) { u += -Math.log(1 - rnd()) * .035; snap(u, .08 + .4 * Math.pow(rnd(), 2.4), R(.0006, .003), x) } }
          for (let i = 0; i < L * .16; i++) snap(R(0, L), R(.35, .6), R(.006, .013), R(.35, .65));
          const s = o.createBufferSource(); s.buffer = b; s.loop = true; s.start(0, (n - (PRE * SR | 0) % n) % n / SR); chain(s, filt(o, 'peaking', 1700, .8, 6), filt(o, 'lowpass', 5200), D) })) },

      night(V) { loop(V, 31, 1, (o, D, L) => { /* a warm breeze in the leaves */
          const g = gain(o, .05); chain(noise(o, L, 'pink'), filt(o, 'bandpass', 520, .4), g, D); swell(o, L, 2, .018, g.gain); swell(o, L, 5, .010, g.gain) });
        /* crickets: each has its own pitch, place and pace, and rests between calls */
        [[37, 4], [43, 4]].forEach(([secs, count]) => loop(V, secs, 1, (o, D, L, at) => { const soft = filt(o, 'lowpass', 5200); soft.connect(D);
          for (let c = 0; c < count; c++) { const f = R(3300, 4500), near = Math.pow(R(.35, 1), 2), out = gain(o, .020 * near), s = o.createOscillator(), g = gain(o, 0), every = R(.62, 1.1), pulses = pick([3, 3, 4]); s.frequency.value = f; chain(s, g, out, pan(o, R(-.9, .9)), soft); s.start();
            const calls = []; let t = R(0, 3); while (t < L - 2) { const run = 4 + rnd() * 12 | 0; for (let i = 0; i < run && t < L - 1; i++) { calls.push(t); t += every * R(.97, 1.03) } t += R(1.2, 6) }
            const all = []; calls.forEach(q => { all.push(PRE + q); if (q > L - PRE) all.push(PRE + q - L) }); all.sort((a, b) => a - b).forEach(q => { for (let i = 0; i < pulses; i++) { const u = q + i * .036; g.gain.setValueAtTime(0, u); g.gain.linearRampToValueAtTime(.6 + .4 * i / pulses, u + .009); g.gain.linearRampToValueAtTime(0, u + .026) } }) } }));
        loop(V, 71, 1, (o, D, L, at) => { for (const t0 of [R(6, 14), R(40, 52)]) at(t0, t => [[0, .32], [.62, .16], [.86, .7]].forEach(([d, len]) => { const s = o.createOscillator(), g = gain(o, 0), u = t + d; /* an owl, far away */
            s.frequency.setValueAtTime(345, u); s.frequency.linearRampToValueAtTime(372, u + len * .3); s.frequency.linearRampToValueAtTime(335, u + len); g.gain.setValueAtTime(0, u); g.gain.linearRampToValueAtTime(.022, u + .06); g.gain.setValueAtTime(.022, u + len * .6); g.gain.linearRampToValueAtTime(0, u + len); chain(s, g, pan(o, .5), D); s.start(u); s.stop(u + len + .1) })) }) },

      /* heard from a seat: the floor, the air outside, and the joints in the rails going by in pairs */
      train(V) { loop(V, 41, 1, (o, D, L) => { const g = gain(o, .38); chain(noise(o, L, true), filt(o, 'highpass', 38), filt(o, 'lowpass', 210), g, D); swell(o, L, 4, .07, g.gain); swell(o, L, 9, .04, g.gain);
          const a = gain(o, .085), f = filt(o, 'bandpass', 520, .5); chain(noise(o, L, 'pink'), f, a, D); swell(o, L, 3, .025, a.gain); swell(o, L, 5, 90, f.frequency) });
        loop(V, 2.35 * 14, 1, (o, D, L, at) => { const n = o.createBuffer(1, SR * .3 | 0, SR), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
          for (let i = 0; i < 14; i++) { const v = R(.75, 1); [[0, 1], [.17, .8], [.92, .5], [1.09, .42]].forEach(([dt, a]) => at(i * 2.35 + dt + R(0, .008), t => { [['lowpass', 170, .8, 2.2, .16], ['bandpass', 620, 1.4, .5, .07]].forEach(([ty, fr, q, amp, dn]) => { const s = o.createBufferSource(), g = gain(o, 0); s.buffer = n; env(g, t, amp * a * v, .006, dn); chain(s, filt(o, ty, fr, q), g, D); s.start(t) }) })) } }) },

      brown(V) { [[29, -.35], [37, .35]].forEach(([secs, x]) => loop(V, secs, 1, (o, D, L) => { const g = gain(o, .5); chain(noise(o, L, true), filt(o, 'highpass', 28), filt(o, 'lowpass', 900, .3), g, pan(o, x), D); swell(o, L, 1, .03, g.gain) })) },

      /* slow jazz chords on an electric piano, a round bass and a sleepy drum kit, over the crackle of an old record */
      lofi(V) { const B = 60 / 74, BAR = 4 * B; let turn = 0, key = pick([-2, 0, 1, 3]);
        loop(V, 19, 1, (o, D, L) => { const n = Math.round(L * SR), b = o.createBuffer(2, n, SR); for (let i = 0; i < L * 9; i++) { const s = rnd() * n | 0, a = .012 + .06 * Math.pow(rnd(), 5), c = b.getChannelData(rnd() * 2 | 0); for (let j = 0; j < 40; j++) c[(s + j) % n] += (rnd() * 2 - 1) * a * Math.exp(-j / 9) }
          const s = o.createBufferSource(); s.buffer = b; s.loop = true; s.start(); chain(s, filt(o, 'lowpass', 4200), D); chain(noise(o, L, 'pink'), filt(o, 'highpass', 500), gain(o, .006), D) });
        /* [bass note, chord notes], one a bar */
        const SETS = [[[41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 53, 57, 60, 64], [36, 52, 55, 59, 62]], [[38, 53, 57, 60, 64], [43, 53, 57, 59, 64], [36, 52, 55, 59, 62], [45, 55, 60, 64, 67]],
          [[45, 55, 60, 64, 71], [41, 57, 60, 64, 67], [36, 52, 55, 59, 62], [43, 53, 57, 60, 64]], [[41, 57, 60, 64, 67], [43, 57, 59, 62, 65], [40, 55, 59, 62, 66], [45, 55, 60, 64, 67]]];
        passages(V, BAR, 5, (o, bars) => { turn++; if (turn % 6 === 0) key = pick([-2, 0, 1, 3]); const set = pick(SETS), drums = turn > 1 && rnd() > .12, tune = rnd() < .7;
          const warm = filt(o, 'lowpass', 2300, .3), trem = o.createStereoPanner(), lfo = o.createOscillator(), wow = o.createOscillator(), wg = gain(o, 5); lfo.frequency.value = .9; lfo.connect(gainTo(trem.pan, .22, o)); lfo.start(); wow.frequency.value = .45; wow.connect(wg); wow.start(); chain(warm, trem, o.destination);
          const duckK = gain(o, 1); duckK.connect(warm);
          const ep = (m, t, len, v) => { const f = hz(m + key), c = o.createOscillator(), md = o.createOscillator(), mg = gain(o, 0), g = gain(o, 0), h = o.createOscillator(), hg = gain(o, 0); c.frequency.value = f; md.frequency.value = f; h.frequency.value = f * 4; wg.connect(c.detune); wg.connect(md.detune);
            mg.gain.setValueAtTime(f * 1.5 * v / .1, t); mg.gain.setTargetAtTime(f * .18, t, .35); md.connect(mg).connect(c.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .012); g.gain.setTargetAtTime(v * .28, t + .012, .9); g.gain.setTargetAtTime(0, t + len, .16); hg.gain.setValueAtTime(v * .16, t); hg.gain.setTargetAtTime(0, t, .07); c.connect(g).connect(duckK); h.connect(hg).connect(duckK); [c, md, h].forEach(x => { x.start(t); x.stop(t + len + 1.4) }) };
          const nb = o.createBuffer(1, SR, SR), nd = nb.getChannelData(0); for (let i = 0; i < SR; i++) nd[i] = rnd() * 2 - 1;
          const hit = (t, type, f, q, v, dn) => { const s = o.createBufferSource(), g = gain(o, 0); s.buffer = nb; env(g, t, v, .002, dn); chain(s, filt(o, type, f, q), filt(o, 'lowpass', 6500), g, o.destination); s.start(t, rnd() * .5, dn * 3) };
          const kick = (t, v) => { const s = o.createOscillator(), g = gain(o, 0); s.frequency.setValueAtTime(120, t); s.frequency.exponentialRampToValueAtTime(47, t + .09); env(g, t, v, .004, .26); s.connect(g).connect(o.destination); s.start(t); s.stop(t + .6); duckK.gain.setTargetAtTime(.72, t, .02); duckK.gain.setTargetAtTime(1, t + .1, .14) };
          const late = () => R(0, .014), SW = .58; let mel = pick([72, 74, 76, 79]);
          for (let bar = 0; bar < bars; bar++) { const T = bar * BAR + .02, [root, ...ch] = set[bar % 4];
            ch.forEach((m, i) => ep(m, T + i * R(.008, .022), BAR * .82, R(.060, .080))); if (rnd() < .6) { const u = T + (2 + SW) * B; ch.slice(1).forEach(m => ep(m, u + late(), B * .9, .042)) }
            [[0, 1.6], [2 + SW, 1.1]].forEach(([b, len], i) => { if (i && rnd() < .3) return; const t = T + b * B + late(), s = o.createOscillator(), g = gain(o, 0); s.type = 'triangle'; s.frequency.value = hz(root + key + (i && rnd() < .3 ? 7 : 0)); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.20, t + .02); g.gain.setTargetAtTime(.10, t + .02, .4); g.gain.setTargetAtTime(0, t + len * B, .06); chain(s, filt(o, 'lowpass', 320), g, o.destination); s.start(t); s.stop(t + len * B + .6) });
            if (tune && bar % 4 !== 3) for (const b of [1, 1 + SW, 2, 3, 3 + SW]) if (rnd() < .34) { const sc = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81]; let i = sc.indexOf(mel); if (i < 0) i = 6; i = Math.max(3, Math.min(9, i + pick([-2, -1, -1, 1, 1, 2]))); mel = sc[i]; ep(mel, T + b * B + late(), B * R(.6, 1.4), R(.045, .065)) }
            if (drums) { kick(T, .34); kick(T + (2 + (bar % 2 ? SW : 0)) * B, .28); if (rnd() < .25) kick(T + 3.58 * B, .16); [1, 3].forEach(b => { const t = T + b * B + .012 + late(); hit(t, 'bandpass', 1500, .7, .16, .13); hit(t, 'bandpass', 380, 1, .12, .07) });
              for (let i = 0; i < 8; i++) if (rnd() < .9) hit(T + ((i >> 1) + (i & 1 ? SW : 0)) * B + late(), 'highpass', 5200, .5, (i & 1 ? .026 : .042) * R(.7, 1.1), .05) } } }) },

      /* a felt-damped piano in a large quiet room, played slowly with plenty of space */
      piano(V) { const B = 60 / 54, BAR = 4 * B; let key = pick([-3, 0, 2]), last = 74, turn = 0;
        const SETS = [[[45, 52, 60, 64], [41, 48, 57, 60], [36, 48, 55, 64], [43, 50, 59, 62]], [[36, 48, 55, 64], [43, 50, 59, 62], [45, 52, 60, 64], [41, 48, 57, 64]], [[41, 48, 57, 64], [36, 48, 55, 64], [38, 45, 53, 60], [43, 50, 57, 62]]];
        passages(V, BAR, 9, (o, bars) => { turn++; if (turn % 4 === 0) key = pick([-3, 0, 2]); const set = pick(SETS);
          const dry = filt(o, 'lowpass', 2600, .3), rv = o.createConvolver(), n = 3.6 * SR | 0, ir = o.createBuffer(2, n, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const k = .5 * Math.exp(-i / SR * .9) + .04; l += k * ((rnd() * 2 - 1) - l); d[i] = l * Math.exp(-i / SR * 1.9) * Math.min(1, i / (SR * .012)) } }
          rv.buffer = ir; chain(dry, gain(o, .8), o.destination); chain(dry, rv, gain(o, .55), o.destination);
          const str = (m, t, v) => { const f = hz(m + key), g = gain(o, v), long = Math.pow(2, (60 - m) / 24); g.connect(pan(o, Math.max(-.5, Math.min(.5, (m - 62) / 45)))).connect(dry); g.gain.setValueAtTime(v, t);
            for (let k = 1; k < 7; k++) { const fk = f * k * Math.sqrt(1 + .0004 * k * k); if (fk > 5000) break; const amp = Math.pow(k, -1.75) * Math.exp(-(k - 1) * .28 * (1.25 - v * 4)); (k < 3 ? [-.7, .7] : [0]).forEach(dt => { const s = o.createOscillator(), e = gain(o, 0), a = amp / (k < 3 ? 2 : 1); s.frequency.value = fk; s.detune.value = dt; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a, t + .009); e.gain.setTargetAtTime(a * .32, t + .009, .28 * long / Math.sqrt(k)); e.gain.setTargetAtTime(0, t + .8, 1.25 * long / k); s.connect(e).connect(g); s.start(t); s.stop(t + Math.min(9, 6.5 * long / Math.sqrt(k) + 1)) }) } };
          for (let bar = 0; bar < bars; bar++) { const T = bar * BAR + .03, ch = set[bar % 4], soft = R(.8, 1);
            (rnd() < .5 ? [[0, 0], [1, 1], [1.5, 2], [2, 3], [3, 2]] : [[0, 0], [.5, 1], [1, 2], [2, 3]]).forEach(([b, i]) => str(ch[i], T + b * B + R(0, .03), (i ? .085 : .12) * soft));
            if (bar % 4 !== 3 || rnd() < .3) for (const b of [0, 1.5, 2, 2.5, 3.5]) if (rnd() < (b ? .33 : .7)) { const tones = b ? [67, 69, 72, 74, 76, 79, 81] : ch.slice(1).flatMap(m => [m + 12, m + 24]).filter(m => m > 66 && m < 85); last = tones.reduce((a, m) => Math.abs(m - last) + rnd() * 5 < Math.abs(a - last) + rnd() * 5 && m !== last ? m : a, pick(tones)); str(last, T + b * B + R(0, .03), R(.11, .15) * soft) } } }) }
    };
    function gainTo(to, v, o) { const g = (o || ac).createGain(); g.gain.value = v; g.connect(to); return g }

    /* ---- choosing ---- */
    let cur = null, id = 'none', level = 0, dk = 1;
    function start(k) { const V = { out: ac.createGain(), src: [], stops: [], dead: false, timers: new Set() }; V.wait = (f, s) => { const h = setTimeout(() => { V.timers.delete(h); if (!V.dead) f() }, s * 1000); V.timers.add(h) };
      V.out.gain.value = 0; V.out.connect(master); V.out.gain.setTargetAtTime(TRIM[k], ac.currentTime, .5); KIND[k](V); return V }
    function stop(V) { V.dead = true; V.timers.forEach(clearTimeout); V.out.gain.cancelScheduledValues(ac.currentTime); V.out.gain.setTargetAtTime(0, ac.currentTime, .25); setTimeout(() => { V.src.forEach(s => { try { s.stop() } catch (e) {} }); V.stops.forEach(f => f()); V.out.disconnect() }, 1800) }
    return {
      /* plays sound k at level v, 0 to 1. Asking for what is already playing only sets the level. */
      set(k, v) { if (!KIND[k] || !v) k = 'none'; if (v !== level) { level = v; master.gain.setTargetAtTime(v, ac.currentTime, .15) }
        if (k === id) return; id = k; if (cur) stop(cur); cur = k === 'none' ? null : start(k) },
      /* fades everything here down and back, 1 to 0, for a moment that needs silence */
      hush(k) { if (Math.abs(k - dk) < .004 && k !== 0 && k !== 1 || k === dk) return; dk = k; duck.gain.setTargetAtTime(k, ac.currentTime, .06) },
      get playing() { return id }, out: lim
    };
  }
  return { LIST, create };
})();
