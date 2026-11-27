// Synthesized sounds only (Web Audio API, no audio files): a gobble, a flap,
// a pickup chirp, a hit thud, the farmer's shout and an escape fanfare.
// The context is created lazily on the first user gesture so browsers allow it.
export function createAudio() {
  let context = null;
  let muted = false;

  function ctx() {
    if (context === null) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        context = new AC();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freq, dur, type, vol, when, slideTo) {
    const ac = ctx();
    if (ac === null || muted) return;
    const t0 = ac.currentTime + (when || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, when, lowpass) {
    const ac = ctx();
    if (ac === null || muted) return;
    const t0 = ac.currentTime + (when || 0);
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 900;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  return {
    unlock() { ctx(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    click() { tone(660, 0.07, 'triangle', 0.08); },
    jump() { noise(0.12, 0.08, 0, 2400); tone(280, 0.14, 'sine', 0.07, 0, 520); },
    gobble() {
      // Three quick low clucks, rising: the turkey's war cry.
      tone(180, 0.09, 'square', 0.1, 0, 120);
      tone(210, 0.09, 'square', 0.1, 0.11, 140);
      tone(260, 0.16, 'square', 0.12, 0.22, 160);
    },
    pickup() { tone(880, 0.08, 'sine', 0.1, 0, 1320); tone(1320, 0.1, 'sine', 0.08, 0.06); },
    feather() { tone(660, 0.1, 'sine', 0.1, 0, 990); tone(990, 0.1, 'sine', 0.1, 0.08, 1480); tone(1480, 0.16, 'sine', 0.09, 0.16); },
    hit() { noise(0.22, 0.22, 0, 500); tone(140, 0.25, 'sawtooth', 0.14, 0, 60); },
    shout() { tone(320, 0.12, 'sawtooth', 0.1, 0, 520); tone(300, 0.14, 'sawtooth', 0.1, 0.13, 480); },
    fanfare() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.12, i * 0.13));
      tone(1319, 0.5, 'triangle', 0.12, 0.55);
    },
  };
}
