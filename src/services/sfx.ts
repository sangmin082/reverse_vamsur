import { save } from '../save';

// 에셋 없이 WebAudio 로 합성하는 짧은 효과음.

type Sfx = 'click' | 'summon' | 'hit' | 'levelup' | 'skill' | 'explode' | 'win' | 'lose' | 'pact' | 'deny';

let ctx: AudioContext | null = null;
let lastHit = 0;

/** 첫 터치에서 호출해 오디오를 깨운다 (브라우저·iOS 정책) */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

function tone(freq: number, dur: number, type: OscillatorType, gain: number, slideTo?: number, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function sfx(name: Sfx) {
  if (!save.sound || !ctx || ctx.state !== 'running') return;
  switch (name) {
    case 'click': tone(520, 0.06, 'triangle', 0.08); break;
    case 'summon': tone(180, 0.16, 'sawtooth', 0.06, 90); break;
    case 'hit': {
      // 연타로 시끄러워지지 않게 간격을 둔다
      const now = ctx.currentTime;
      if (now - lastHit < 0.07) return;
      lastHit = now;
      tone(240, 0.07, 'square', 0.05, 120);
      break;
    }
    case 'levelup': tone(660, 0.1, 'triangle', 0.07); tone(990, 0.16, 'triangle', 0.07, undefined, 0.09); break;
    case 'skill': tone(300, 0.3, 'sawtooth', 0.07, 900); break;
    case 'explode': tone(140, 0.3, 'sawtooth', 0.12, 40); break;
    case 'pact': tone(220, 0.25, 'sine', 0.1); tone(330, 0.3, 'sine', 0.08, undefined, 0.12); break;
    case 'deny': tone(160, 0.12, 'square', 0.05, 110); break;
    case 'win': [392, 523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, undefined, i * 0.12)); break;
    case 'lose': [392, 330, 262].forEach((f, i) => tone(f, 0.3, 'sine', 0.09, undefined, i * 0.18)); break;
  }
}
