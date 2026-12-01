// Synthesized shore sounds — no audio files, only WebAudio oscillators and
// filtered noise: the rake scraping salt, the sluice splashing, Pak Haji's
// phone ringing at dawn, coins for a sale, a boar's grunt, and rain that
// swells while a cloud is actually over the pans. The context is created on
// the first user gesture; screenshot staging stays silent.

export function createAudio() {
  let ctx = null;
  let rainGain = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      // A looping noise bed for rain, gain driven by the weather each frame.
      const len = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400;
      rainGain = ctx.createGain();
      rainGain.gain.value = 0;
      src.connect(filter).connect(rainGain).connect(master);
      src.start();
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ctx) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, freq, vol, type) {
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type || 'bandpass';
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(master);
    src.start();
  }

  return {
    ensure,
    /** Mute or unmute everything (the M key); returns the new muted state. */
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    rake() { noiseBurst(0.28, 2400, 0.35, 'highpass'); noiseBurst(0.2, 900, 0.2, 'bandpass'); },
    splash() { noiseBurst(0.4, 700, 0.3, 'lowpass'); tone(220, 0.25, 'sine', 0.08, 140); },
    phone() { tone(1046, 0.12, 'square', 0.06); tone(1046, 0.12, 'square', 0.06, null, 0.18); tone(1318, 0.16, 'square', 0.06, null, 0.36); },
    coin() { tone(988, 0.09, 'triangle', 0.22); tone(1319, 0.14, 'triangle', 0.22, null, 0.07); tone(1568, 0.2, 'triangle', 0.18, null, 0.14); },
    boar() { tone(95, 0.3, 'square', 0.2, 70); tone(80, 0.22, 'square', 0.16, 60, 0.16); },
    shoo() { tone(520, 0.12, 'triangle', 0.2, 780); noiseBurst(0.15, 1800, 0.15, 'bandpass'); },
    build() { tone(180, 0.12, 'triangle', 0.25, 120); tone(240, 0.1, 'triangle', 0.18, 160, 0.1); },
    eat() { tone(330, 0.12, 'sine', 0.18, 440); tone(440, 0.16, 'sine', 0.16, 550, 0.1); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.22, null, i * 0.14)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, 'triangle', 0.2, null, i * 0.18)); },
    setRain(on) {
      if (!ctx || !rainGain) return;
      rainGain.gain.setTargetAtTime(on ? 0.16 : 0, ctx.currentTime, 0.4);
    },
  };
}
