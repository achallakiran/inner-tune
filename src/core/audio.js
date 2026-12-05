// Small built-in piano voice (no samples yet). Real sampled instruments will plug in here per stage.
let ctx, master, rev;

export function unlockAudio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* older iOS */ }
    master = ctx.createDynamicsCompressor();
    master.connect(ctx.destination);
    const len = ctx.sampleRate * 2.4, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let n = 0; n < len; n++) d[n] = (Math.random() * 2 - 1) * Math.pow(1 - n / len, 3); }
    rev = ctx.createConvolver(); rev.buffer = ir;
    const rg = ctx.createGain(); rg.gain.value = 0.3; rev.connect(rg).connect(master);
    const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0);
  }
  if (ctx.state !== 'running') ctx.resume();
}

export function playNote(midi, vel = 0.22, dur = 2.6, delay = 0) {
  if (!ctx) return;
  const n = ctx.currentTime + delay, f = 440 * Math.pow(2, (midi - 69) / 12);
  const out = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(9000, f * 9), n);
  lp.frequency.exponentialRampToValueAtTime(Math.max(300, f * 2), n + dur);
  out.gain.setValueAtTime(0, n);
  out.gain.linearRampToValueAtTime(vel, n + 0.006);
  out.gain.exponentialRampToValueAtTime(vel * 0.35, n + 0.35);
  out.gain.exponentialRampToValueAtTime(0.0001, n + dur);
  for (const [h, a] of [[1, 1], [2, 0.45], [3, 0.2], [4, 0.1], [5, 0.05]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f * h * (1 + (h - 1) * 0.0008); g.gain.value = a;
    o.connect(g).connect(lp); o.start(n); o.stop(n + dur + 0.05);
  }
  lp.connect(out); out.connect(master); out.connect(rev);
}
