// Procedural audio — no external files needed

let ctx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (!ctx) ctx = new AudioContext();
  return ctx;
}

function resumeCtx() {
  const c = getCtx();
  if (c.state === "suspended") c.resume();
}

// ── Low-level helpers ────────────────────────────────────────────────────────

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = "sine",
  gain = 0.15,
  fadeOut = true,
) {
  try {
    const c = getCtx();
    const osc = c.createOscillator();
    const gainNode = c.createGain();
    osc.connect(gainNode);
    gainNode.connect(c.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    gainNode.gain.setValueAtTime(gain, c.currentTime);
    if (fadeOut) gainNode.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    osc.start(c.currentTime);
    osc.stop(c.currentTime + duration);
  } catch (_) {}
}

function playNoise(duration: number, gain = 0.08, highpass = 800) {
  try {
    const c = getCtx();
    const bufLen = c.sampleRate * duration;
    const buf = c.createBuffer(1, bufLen, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = highpass;
    const gainNode = c.createGain();
    gainNode.gain.setValueAtTime(gain, c.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration);
    src.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(c.destination);
    src.start();
    src.stop(c.currentTime + duration);
  } catch (_) {}
}

// ── Sound effects ────────────────────────────────────────────────────────────

export function sfxEat() {
  resumeCtx();
  playTone(440, 0.08, "sine", 0.12);
  playTone(660, 0.06, "sine", 0.08);
}

export function sfxHit() {
  resumeCtx();
  playNoise(0.07, 0.12, 600);
  playTone(120, 0.08, "sawtooth", 0.1);
}

export function sfxKill() {
  resumeCtx();
  playTone(300, 0.05, "square", 0.08);
  setTimeout(() => playTone(450, 0.07, "sine", 0.1), 50);
  setTimeout(() => playTone(600, 0.1, "sine", 0.12), 100);
}

export function sfxEvolve() {
  resumeCtx();
  const freqs = [300, 400, 530, 700, 900];
  freqs.forEach((f, i) => setTimeout(() => playTone(f, 0.18, "sine", 0.14), i * 60));
}

export function sfxPhaseChange() {
  resumeCtx();
  const freqs = [200, 300, 450, 600, 800, 1000];
  freqs.forEach((f, i) => setTimeout(() => playTone(f, 0.3, "sine", 0.15), i * 80));
}

export function sfxDNACollect() {
  resumeCtx();
  playTone(800, 0.05, "sine", 0.07);
}

export function sfxGameOver() {
  resumeCtx();
  const freqs = [400, 300, 200, 150];
  freqs.forEach((f, i) => setTimeout(() => playTone(f, 0.3, "sawtooth", 0.12), i * 120));
}