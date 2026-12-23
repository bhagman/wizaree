/* Wizaree — every sound is synthesised; there are no audio files. */
W.Audio = (function () {
  let ctx = null, master = null, droneGain = null, droneFilter = null, muted = false;
  let townGain = null, townBus = null, townTimer = null, townNext = 0, townStep = 0, desired = null;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
      startDrone();
      initTownBus();
      if (desired !== null) applyAmbient(desired);
    } catch (e) { ctx = null; }
  }

  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  function tone(type, f0, f1, dur, vol, delay) {
    const t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    env(g, t, 0.008, vol, dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noiseBuf(dur) {
    const b = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function noise(dur, freq, q, vol, delay, type) {
    const t = ctx.currentTime + (delay || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf(dur + 0.05); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    env(g, t, 0.005, vol, dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.05);
  }
  function bell(base, vol, len) {
    // inharmonic partials of a struck bell
    [[0.5, 1], [1, 0.7], [1.19, 0.45], [1.56, 0.3], [2, 0.4], [2.51, 0.18], [3.01, 0.12], [4.1, 0.06]].forEach(p => {
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = base * p[0];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * p[1], t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len / (0.6 + p[0] * 0.5));
      o.connect(g); g.connect(master); o.start(t); o.stop(t + len + 0.1);
    });
    noise(0.05, 900, 1, vol * 0.5);
  }

  const S = {
    step: () => { noise(0.09, 140 + Math.random() * 60, 1.2, 0.5, 0, 'lowpass'); noise(0.05, 900, 2, 0.05, 0.02); },
    turn: () => noise(0.06, 500, 1.5, 0.07),
    bump: () => { tone('sine', 90, 50, 0.12, 0.5); noise(0.06, 200, 1, 0.25, 0, 'lowpass'); },
    door: () => { tone('sawtooth', 70, 110, 0.5, 0.12); tone('sawtooth', 93, 60, 0.5, 0.08, 0.05); noise(0.5, 300, 3, 0.12); noise(0.1, 120, 1, 0.5, 0.48, 'lowpass'); },
    gate: () => { for (let i = 0; i < 7; i++) noise(0.05, 1800 + i * 90, 6, 0.18, i * 0.07); noise(0.2, 100, 1, 0.6, 0.5, 'lowpass'); },
    secret: () => { noise(0.7, 180, 2, 0.4, 0, 'lowpass'); tone('sine', 220, 330, 0.5, 0.12, 0.3); },
    hit: () => { noise(0.1, 1400, 0.8, 0.5); tone('square', 160, 60, 0.1, 0.18); },
    crit: () => { noise(0.16, 2200, 0.7, 0.6); tone('square', 220, 50, 0.2, 0.25); tone('sine', 880, 440, 0.2, 0.12); },
    miss: () => noise(0.12, 2600, 3, 0.12),
    hurt: () => { tone('sawtooth', 130, 55, 0.2, 0.3); noise(0.12, 500, 1, 0.35); },
    spell: () => { tone('sine', 300, 1200, 0.35, 0.2); tone('triangle', 450, 1800, 0.35, 0.1, 0.05); noise(0.4, 3000, 2, 0.1); },
    fire: () => { noise(0.5, 600, 0.6, 0.5); tone('sawtooth', 200, 60, 0.4, 0.12); },
    heal: () => { [523, 659, 784, 1047].forEach((f, i) => tone('sine', f, f, 0.3, 0.13, i * 0.07)); },
    die: () => { tone('sawtooth', 220, 40, 0.5, 0.25); noise(0.3, 300, 1, 0.3, 0.1, 'lowpass'); },
    fall: () => { tone('sine', 196, 98, 0.9, 0.3); tone('sine', 147, 73, 1.1, 0.25, 0.2); },
    coin: () => { tone('square', 1320, 1320, 0.06, 0.1); tone('square', 1760, 1760, 0.12, 0.1, 0.06); },
    chest: () => { noise(0.08, 400, 2, 0.4); tone('triangle', 330, 494, 0.2, 0.15, 0.08); },
    trap: () => { tone('square', 880, 110, 0.25, 0.25); noise(0.25, 2000, 1, 0.3); },
    select: () => tone('triangle', 660, 880, 0.07, 0.1),
    move: () => tone('triangle', 440, 440, 0.03, 0.05),
    back: () => tone('triangle', 440, 330, 0.07, 0.08),
    stairs: () => { for (let i = 0; i < 5; i++) noise(0.08, 160, 1.2, 0.45, i * 0.16, 'lowpass'); },
    splash: () => { noise(1.4, 700, 0.5, 0.35); tone('sine', 120, 60, 1.2, 0.15); },
    wheel: () => { for (let i = 0; i < 6; i++) { noise(0.06, 900, 5, 0.25, i * 0.13); tone('sawtooth', 60, 55, 0.1, 0.1, i * 0.13); } },
    win: () => { [392, 523, 659, 784].forEach((f, i) => tone('square', f, f, 0.16, 0.09, i * 0.11)); tone('square', 1047, 1047, 0.4, 0.09, 0.46); },
    level: () => { [523, 659, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, 0.22, 0.14, i * 0.09)); },
    encounter: () => { tone('sawtooth', 110, 104, 0.5, 0.2); tone('sawtooth', 156, 147, 0.5, 0.16); noise(0.2, 200, 1, 0.3, 0, 'lowpass'); },
    lose: () => { [330, 294, 247, 196, 147].forEach((f, i) => tone('triangle', f, f, 0.5, 0.16, i * 0.32)); },
    bell: depth => { const d = depth == null ? 2 : Math.max(0, Math.min(4, depth)); bell(98 - d * 2, 0.28 + d * 0.06, 6 + d * 0.6); },
    chime: () => bell(392, 0.14, 2.2),
    chant: () => { [293.7, 329.6, 392].forEach((f, i) => tone('sine', f, f, 0.75, 0.14, i * 0.42)); },
    chantFull: () => { [293.7, 329.6, 392, 440].forEach((f, i) => tone('sine', f, f, i === 3 ? 1.6 : 0.75, i === 3 ? 0.18 : 0.14, i * 0.44)); bell(196, 0.24, 5.5); },
    shatter: () => { bell(98, 0.5, 2); for (let i = 0; i < 14; i++) noise(0.2, 1500 + Math.random() * 5000, 4, 0.25, 0.1 + i * 0.09); tone('sawtooth', 98, 20, 2.5, 0.3, 0.1); }
  };

  function startDrone() {
    droneGain = ctx.createGain(); droneGain.gain.value = 0;
    droneFilter = ctx.createBiquadFilter(); droneFilter.type = 'lowpass'; droneFilter.frequency.value = 220; droneFilter.Q.value = 4;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf(4); src.loop = true;
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), og = ctx.createGain();
    o1.type = 'sine'; o1.frequency.value = 49; o2.type = 'sine'; o2.frequency.value = 73.6; og.gain.value = 0.35;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.07; lg.gain.value = 90;
    lfo.connect(lg); lg.connect(droneFilter.frequency);
    src.connect(droneFilter); droneFilter.connect(droneGain);
    o1.connect(og); o2.connect(og); og.connect(droneGain);
    droneGain.connect(master);
    src.start(); o1.start(); o2.start(); lfo.start();
  }

  /* ---------- Hollowmere town music (D Dorian, 3/4, lute + recorder + warm echo) ---------- */
  const N = {
    D2: 73.42, F2: 87.31, G2: 98.00, A2: 110.00, C3: 130.81, D3: 146.83, E3: 164.81,
    F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63,
    F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88, C5: 523.25
  };
  // 16 bars in 3/4 time (6 eighth-note slots per bar -> 96 steps per loop, ~41s)
  const STEP_SEC = 0.43;
  const CHORDS = [
    [N.D2, N.A2, N.D3, N.F3, N.A3, N.F3], // 1 Dm
    [N.C3, N.G3, N.C4, N.E3, N.G3, N.E3], // 2 C
    [N.D2, N.A2, N.D3, N.F3, N.A3, N.D3], // 3 Dm
    [N.A2, N.E3, N.A3, N.C4, N.E3, N.A3], // 4 Am
    [N.F2, N.C3, N.F3, N.A3, N.C4, N.A3], // 5 F
    [N.G2, N.D3, N.G3, N.B3, N.D3, N.G3], // 6 G (Dorian natural 6th)
    [N.A2, N.E3, N.G3, N.C4, N.E3, N.G3], // 7 Am7
    [N.D2, N.A2, N.D3, N.F3, N.A3, N.D3], // 8 Dm
    [N.F2, N.C3, N.F3, N.A3, N.C4, N.A3], // 9 F
    [N.C3, N.G3, N.C4, N.E3, N.G3, N.C4], // 10 C
    [N.G2, N.D3, N.G3, N.B3, N.D3, N.B3], // 11 G
    [N.D2, N.A2, N.D3, N.F3, N.A3, N.F3], // 12 Dm
    [N.C3, N.G3, N.C4, N.E3, N.G3, N.E3], // 13 C
    [N.A2, N.E3, N.A3, N.C4, N.E3, N.A3], // 14 Am
    [N.G2, N.D3, N.G3, N.B3, N.D3, N.G3], // 15 G
    [N.D2, N.A2, N.D3, N.F3, N.A3, 0]     // 16 Dm (breathe)
  ];
  // Sparse recorder melody: [stepIndex (0..95), freq, durationInSteps]
  const MELODY = [
    [0, N.D4, 4], [4, N.F4, 2],
    [6, N.E4, 4], [10, N.C4, 2],
    [12, N.D4, 3], [15, N.E4, 1], [16, N.F4, 2],
    [18, N.E4, 4],
    [24, N.F4, 3], [27, N.G4, 1], [28, N.A4, 2],
    [30, N.G4, 4], [34, N.D4, 2],
    [36, N.E4, 3], [39, N.D4, 1], [40, N.C4, 2],
    [42, N.D4, 5],
    [48, N.A4, 4], [52, N.C5, 2],
    [54, N.G4, 4], [58, N.E4, 2],
    [60, N.G4, 3], [63, N.A4, 1], [64, N.B4, 2],
    [66, N.A4, 4],
    [72, N.G4, 3], [75, N.F4, 1], [76, N.E4, 2],
    [78, N.E4, 3], [81, N.D4, 1], [82, N.C4, 2],
    [84, N.D4, 2], [86, N.E4, 2], [88, N.G4, 2], // 3-note Hollowmere motif
    [90, N.D4, 5]
  ];
  const MELODY_MAP = {};
  MELODY.forEach(m => { MELODY_MAP[m[0]] = m; });

  function initTownBus() {
    townGain = ctx.createGain(); townGain.gain.value = 0;
    townBus = ctx.createGain(); townBus.gain.value = 1;
    const delay = ctx.createDelay(1.0); delay.delayTime.value = 0.34;
    const fb = ctx.createGain(); fb.gain.value = 0.28;
    const lpf = ctx.createBiquadFilter(); lpf.type = 'lowpass'; lpf.frequency.value = 1200;
    townBus.connect(townGain);
    townBus.connect(delay);
    delay.connect(lpf); lpf.connect(fb); fb.connect(delay);
    lpf.connect(townGain);
    townGain.connect(master);
  }

  function lutePluck(freq, t, vol, dur) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(freq, t);
    o2.type = 'sine'; o2.frequency.setValueAtTime(freq * 2, t);
    f.type = 'lowpass'; f.frequency.setValueAtTime(Math.min(2600, freq * 6), t);
    f.frequency.exponentialRampToValueAtTime(Math.max(240, freq * 1.8), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const g2 = ctx.createGain(); g2.gain.value = 0.22;
    o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(townBus);
    o.start(t); o2.start(t); o.stop(t + dur + 0.06); o2.stop(t + dur + 0.06);
  }

  function recorderNote(freq, t, dur, vol) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq, t);
    o2.type = 'triangle'; o2.frequency.setValueAtTime(freq, t);
    lfo.frequency.value = 4.6; lg.gain.value = freq * 0.006;
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    const g2 = ctx.createGain(); g2.gain.value = 0.18;
    f.type = 'lowpass'; f.frequency.value = 1500;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.14, dur * 0.25));
    g.gain.setValueAtTime(vol * 0.88, t + Math.max(0.15, dur - 0.18));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(townBus);
    o.start(t); o2.start(t); lfo.start(t);
    o.stop(t + dur + 0.08); o2.stop(t + dur + 0.08); lfo.stop(t + dur + 0.08);
  }

  function distantBell(t) {
    const base = 196; // gentle G3 harmonic far away across the mere
    [[1, 0.045], [2, 0.02], [2.51, 0.01]].forEach(p => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(base * p[0], t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(p[1], t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 4.2 / p[0]);
      o.connect(g); g.connect(townBus); o.start(t); o.stop(t + 4.4);
    });
  }

  function scheduleTown() {
    if (!ctx || !townTimer) return;
    while (townNext < ctx.currentTime + 0.35) {
      const step = townStep % 96;
      const bar = Math.floor(step / 6), sub = step % 6;
      const note = CHORDS[bar][sub];
      if (note) {
        const isRoot = sub === 0;
        lutePluck(note, townNext, isRoot ? 0.13 : (sub === 2 || sub === 4 ? 0.085 : 0.055), isRoot ? 2.4 : 1.35);
      }
      const mel = MELODY_MAP[step];
      if (mel) {
        // After the Names ending, resolve the final 3-note motif on the fourth note (A4)
        const resolved = step === 90 && W.Game && W.Game.G && W.Game.G.flags && W.Game.G.flags.ending === 'names';
        if (resolved) {
          recorderNote(N.A4, townNext, STEP_SEC * 2, 0.085);
          recorderNote(N.D4, townNext + STEP_SEC * 2, STEP_SEC * 3.2, 0.085);
        } else {
          recorderNote(mel[1], townNext, mel[2] * STEP_SEC * 0.96, 0.085);
        }
      }
      if (step === 90) distantBell(townNext);
      townNext += STEP_SEC;
      townStep++;
    }
  }

  function startTownMusic() {
    if (!ctx) return;
    if (!townTimer) {
      townStep = 0;
      townNext = ctx.currentTime + 0.12;
      townTimer = setInterval(scheduleTown, 120);
      scheduleTown();
    }
    townGain.gain.cancelScheduledValues(ctx.currentTime);
    townGain.gain.setValueAtTime(townGain.gain.value, ctx.currentTime);
    townGain.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 1.4);
  }

  function stopTownMusic() {
    if (townTimer) { clearInterval(townTimer); townTimer = null; }
    if (ctx && townGain) {
      townGain.gain.cancelScheduledValues(ctx.currentTime);
      townGain.gain.setValueAtTime(townGain.gain.value, ctx.currentTime);
      townGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.9);
    }
  }

  function applyAmbient(level) {
    if (!ctx) return;
    if (level === 'town') {
      droneGain.gain.cancelScheduledValues(ctx.currentTime);
      droneGain.gain.setValueAtTime(droneGain.gain.value, ctx.currentTime);
      droneGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.0);
      startTownMusic();
      return;
    }
    stopTownMusic();
    const v = level == null ? 0 : 0.09 + level * 0.012;
    droneGain.gain.cancelScheduledValues(ctx.currentTime);
    droneGain.gain.setValueAtTime(droneGain.gain.value, ctx.currentTime);
    droneGain.gain.linearRampToValueAtTime(v, ctx.currentTime + 1.5);
    droneFilter.frequency.value = level == null ? 220 : 240 - level * 28;
  }

  return {
    init,
    play(name, arg) { if (!ctx || muted || !S[name]) return; try { S[name](arg); } catch (e) { /* audio is never fatal */ } },
    ambient(level) { desired = level; applyAmbient(level); },
    toggle() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      const b = document.getElementById('mute-btn');
      if (b) { b.textContent = muted ? '\u266A off' : '\u266A'; b.classList.toggle('off', muted); }
      return muted;
    },
    get muted() { return muted; },
    get currentAmbient() { return desired; }
  };
})();
