// Procedural WebAudio: engine hum that follows your speed, plus race blips.
// No audio files, nothing to load, starts on the first key press or click.

let ctx = null, engineOsc = null, engineGain = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 720;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
  } catch { ctx = null; }
}

export function engineSound(speedRatio, boosting) {
  if (!ctx || !engineOsc) return;
  const t = ctx.currentTime;
  engineOsc.frequency.setTargetAtTime(62 + speedRatio * 210 + (boosting ? 55 : 0), t, 0.06);
  engineGain.gain.setTargetAtTime(muted ? 0 : 0.028 + speedRatio * 0.03, t, 0.09);
}

function tone(freq, dur, type = 'square', vol = 0.08, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  count: final => tone(final ? 880 : 440, final ? 0.45 : 0.18, 'square', 0.1),
  pickup: () => { tone(660, 0.09); tone(990, 0.12, 'square', 0.08, null, 0.08); },
  itemReady: () => tone(1320, 0.14, 'triangle', 0.09),
  boost: () => tone(220, 0.5, 'sawtooth', 0.07, 880),
  pad: () => tone(330, 0.35, 'sawtooth', 0.06, 990),
  coconut: () => tone(500, 0.22, 'triangle', 0.09, 180),
  banana: () => tone(300, 0.16, 'triangle', 0.07, 520),
  spin: () => tone(700, 0.55, 'square', 0.08, 140),
  blocked: () => tone(1180, 0.18, 'triangle', 0.09),
  lap: () => { tone(784, 0.14); tone(1046, 0.2, 'square', 0.08, null, 0.13); },
  bump: () => tone(120, 0.1, 'triangle', 0.1, 70),
  fanfare: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) =>
    tone(f, 0.24, 'square', 0.09, null, i * 0.16)),
};

export function toggleMute() {
  muted = !muted;
  if (engineGain && ctx) engineGain.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
  return muted;
}
export const isMuted = () => muted;
