// Synthesised battle sound — gamelan-ish plucks, blade swishes, bow
// twangs, cannon booms and turn horns. No audio files; M mutes.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.45;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, seconds, type = 'triangle', volume = 0.14, slideTo = null, delay = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + seconds);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + seconds + 0.05);
  }

  function noise(seconds, freq, volume, type = 'bandpass', delay = 0) {
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * (seconds + 0.1)), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    src.connect(filter).connect(gain).connect(master);
    src.start(t);
    src.stop(t + seconds + 0.1);
  }

  const pluck = (f, delay = 0, vol = 0.12) => {
    tone(f, 0.5, 'sine', vol, null, delay);
    tone(f * 2.76, 0.22, 'sine', vol * 0.35, null, delay);
  };

  return {
    unlock: ensure,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.45;
      return muted;
    },
    select() { pluck(784, 0, 0.08); },
    move() { noise(0.16, 500, 0.07, 'lowpass'); },
    sword() { noise(0.22, 2400, 0.16, 'highpass'); tone(340, 0.18, 'sawtooth', 0.05, 120); },
    bow() { tone(900, 0.16, 'sine', 0.1, 240); noise(0.12, 1800, 0.08); },
    cannon() { noise(0.55, 180, 0.4, 'lowpass'); tone(70, 0.5, 'sine', 0.3, 38); },
    magic() { [1046, 1318, 1568].forEach((f, i) => pluck(f, i * 0.07, 0.1)); },
    heal() { [659, 880, 1108].forEach((f, i) => pluck(f, i * 0.09, 0.1)); },
    hurt() { tone(180, 0.22, 'square', 0.09, 110); },
    crit() { noise(0.3, 3000, 0.22, 'highpass'); tone(1180, 0.3, 'triangle', 0.14, 1760); },
    death() { tone(392, 0.6, 'triangle', 0.13, 131); noise(0.4, 400, 0.12, 'lowpass'); },
    horn(player) {
      const base = player ? 392 : 262;
      tone(base, 0.4, 'sawtooth', 0.07);
      tone(base * 1.5, 0.5, 'sawtooth', 0.07, null, 0.14);
    },
    victory() { [523, 659, 784, 1046, 1318].forEach((f, i) => pluck(f, i * 0.13, 0.14)); },
    defeat() { [392, 349, 311, 233].forEach((f, i) => tone(f, 0.55, 'triangle', 0.12, null, i * 0.18)); },
    denied() { tone(185, 0.18, 'square', 0.07); },
  };
}
