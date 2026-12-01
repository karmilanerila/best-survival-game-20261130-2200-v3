// Sound, synthesized live with WebAudio — no audio files, no network.
// Everything is a short oscillator or filtered-noise gesture.
export function createSfx() {
  let ctx = null;
  let master = null;
  let muted = false;
  let windSrc = null;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.35;
      master.connect(ctx.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, freq) {
    if (!ensure() || muted) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = freq || 900;
    const g = ctx.createGain();
    g.gain.value = vol || 0.25;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start();
  }

  function startWind() {
    if (!ensure() || muted || windSrc) return;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = last * 0.96 + (Math.random() * 2 - 1) * 0.04;
      data[i] = last * 3;
    }
    windSrc = ctx.createBufferSource();
    windSrc.buffer = buf;
    windSrc.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 420;
    f.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.value = 0.05;
    windSrc.connect(f);
    f.connect(g);
    g.connect(master);
    windSrc.start();
  }

  const sfx = {
    play(name) {
      if (muted) return;
      if (name === 'chop') { noiseBurst(0.09, 0.3, 700); tone(140, 0.08, 'triangle', 0.25, 70); }
      else if (name === 'swing') noiseBurst(0.12, 0.12, 1800);
      else if (name === 'hit') { tone(220, 0.1, 'square', 0.16, 90); noiseBurst(0.08, 0.2, 1200); }
      else if (name === 'pickup') tone(660, 0.12, 'sine', 0.18, 990);
      else if (name === 'eat') { tone(320, 0.09, 'sine', 0.2); setTimeout(() => tone(420, 0.09, 'sine', 0.18), 90); }
      else if (name === 'stoke') { noiseBurst(0.35, 0.2, 500); tone(180, 0.3, 'sawtooth', 0.08, 320); }
      else if (name === 'build') { tone(180, 0.14, 'triangle', 0.22); setTimeout(() => tone(240, 0.14, 'triangle', 0.22), 130); }
      else if (name === 'flare') { noiseBurst(0.5, 0.18, 2400); tone(880, 0.4, 'sine', 0.1, 1320); }
      else if (name === 'bite') { tone(110, 0.18, 'sawtooth', 0.25, 55); }
      else if (name === 'howl') tone(520, 1.1, 'sine', 0.07, 780);
      else if (name === 'splash') noiseBurst(0.25, 0.2, 1100);
      else if (name === 'win') { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'sine', 0.2), i * 160)); }
      startWind();
    },
    setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.35; },
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
  };
  return sfx;
}
