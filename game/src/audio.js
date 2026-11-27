// All sound is synthesised with WebAudio — no audio files, no network.
// Every effect is a few oscillators; the context starts on the first user
// gesture (browsers block audio before that) and `muted` silences it.

let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audio() {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

export function unlockAudio() {
  const a = audio();
  if (a && a.state === 'suspended') void a.resume();
}

function tone(freq, dur, type = 'sine', vol = 0.16, when = 0, slideTo = null) {
  if (muted) return;
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + when;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** Play one of the named effects. Unknown names are ignored. */
export function playSound(name) {
  if (muted) return;
  switch (name) {
    case 'pickup':
      tone(880, 0.09, 'sine', 0.14);
      tone(1318, 0.12, 'sine', 0.12, 0.07);
      break;
    case 'golden':
      tone(523, 0.1, 'triangle', 0.16);
      tone(659, 0.1, 'triangle', 0.16, 0.08);
      tone(784, 0.16, 'triangle', 0.16, 0.16);
      break;
    case 'gobble':
      tone(320, 0.09, 'square', 0.1, 0, 180);
      tone(280, 0.09, 'square', 0.1, 0.1, 160);
      tone(360, 0.12, 'square', 0.1, 0.2, 200);
      break;
    case 'spotted':
      tone(196, 0.22, 'sawtooth', 0.16, 0, 392);
      tone(392, 0.18, 'sawtooth', 0.12, 0.12);
      break;
    case 'hurt':
      tone(220, 0.3, 'sawtooth', 0.18, 0, 90);
      break;
    case 'caught':
      tone(330, 0.25, 'sawtooth', 0.16, 0, 110);
      tone(220, 0.35, 'sawtooth', 0.16, 0.2, 70);
      break;
    case 'gateopen':
      tone(523, 0.12, 'triangle', 0.16);
      tone(784, 0.2, 'triangle', 0.16, 0.1);
      break;
    case 'levelclear':
      tone(523, 0.12, 'triangle', 0.16);
      tone(659, 0.12, 'triangle', 0.16, 0.1);
      tone(784, 0.12, 'triangle', 0.16, 0.2);
      tone(1046, 0.24, 'triangle', 0.16, 0.3);
      break;
    case 'escaped':
      [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.18, 'triangle', 0.15, i * 0.11));
      break;
    case 'gameover':
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.14, i * 0.18));
      break;
    default:
      break;
  }
}
