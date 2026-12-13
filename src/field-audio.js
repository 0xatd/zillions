// Original short instruments, rendered once per sound on demand. Every note
// of a gesture shares one Web Audio source. No timers can outlive a match.
import { hearingGain } from './audio-distance.js';
import { perform, fieldScore } from './field-score.js';

export const FIELD_RATE = 24000;
const TAU = Math.PI * 2;
const samples = seconds => Math.floor(seconds * FIELD_RATE);

class Sound {
  constructor() {
    this.data = new Float32Array(FIELD_RATE);
    this.end = 0;
    this.seed = 98734;
  }

  noise() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 2147483648 - 1;
  }

  // Quadratic pitch glide and separate attack/decay are especially
  // important for the stone and drum impulses.
  tone(at, duration, volume, start, end = start, attack = .002) {
    const n = samples(duration), base = samples(at);
    const step = TAU / FIELD_RATE, rise = Math.max(1, samples(attack));
    let angle = 0;
    for (let i = 0; i < n; ++i) {
      const tail = 1 - i/n;
      angle += step * (end + (start - end) * tail * tail);
      this.data[base + i] += Math.sin(angle) * volume * Math.min(1, i/rise) * tail * tail * tail;
    }
    this.end = Math.max(this.end, base + n);
  }

  // A moving band of filtered noise, from dusty scrapes to a blade slicing air.
  wind(at, duration, volume, start, end, attack = .003) {
    const n = samples(duration), base = samples(at);
    const rise = Math.max(1, samples(attack));
    let body = 0, bass = 0;
    for (let i = 0; i < n; ++i) {
      const tail = 1 - i/n;
      const f = Math.min(.96, (end + (start - end) * tail) * TAU / FIELD_RATE);
      body += (this.noise() - body) * f;
      bass += (body - bass) * f * .38;
      this.data[base + i] += (body - bass) * volume * Math.min(1, i/rise) * tail * tail;
    }
    this.end = Math.max(this.end, base + n);
  }

  pluck(at, duration, volume, hz, damping = .982) {
    // Karplus–Strong. Impart a short noisy snap, then recirculate the
    // flexing string through a lossy two-sample average.
    const n = samples(duration), base = samples(at);
    const size = Math.round(FIELD_RATE / hz - .5);
    const string = new Float32Array(size);
    let mean = 0;
    for (let k = 0; k < size; k++) mean += string[k] = this.noise();
    for (let k = 0; k < size; k++) string[k] -= mean / size;
    let prior = 0;
    for (let i = 0; i < n; i++) {
      const k = i % size, value = string[k];
      string[k] = (value + prior) * .5 * damping;
      prior = value;
      this.data[base + i] += value * volume * Math.min(1, i/18) * (1 - i/n);
    }
    this.end = Math.max(this.end, base + n);
  }

  bell(at, duration, volume, hz, alloy = 2.67) {
    this.tone(at,duration,volume,hz);
    this.tone(at,duration*.6,volume*.47,hz*alloy);
    this.tone(at,duration*.37,volume*.27,hz*(alloy+.94));
  }

  // A transient needs something behind it. The second mode carries
  // the hit at lower volumes and on speakers without much bass response.
  thud(at, duration, volume, hz) {
    this.tone(at,duration,volume,hz*2.3,hz*.46);
    this.tone(at+.003,duration*.58,volume*.41,hz*3.86,hz*1.88);
    this.wind(at,duration*.58,volume*.9,1340,330);
  }

  finish() {
    // A pair of quiet, short reflections. Keep long tails away from
    // subsequent release cues and from the score.
    const length = Math.min(this.data.length, this.end + samples(.062));
    const echo = samples(.041);
    for (let i = length - 1; i >= echo; --i) {
      this.data[i] += .11 * this.data[i - echo] + .076 * this.data[i - Math.floor(.58*echo)];
    }
    return this.data.subarray(0,length);
  }
}

export function synthFieldSound(key, cue, spell) {
  const notes = new Sound();
  perform(notes, key, cue, spell);
  return notes.finish();
}

// Each listener has their own kit cache and voice budget. Keep strike
// feedback audible amid simultaneous casts and bound co-op catch-up.
const VOICES = 18;
export class FieldAudio {
  constructor() {
    this.cache = new Map();
    this.active = new Set();
    this.next = new Map();
  }

  play(audio, listener, source, key, cue, { spell, local, serial = 0, strong } = {}) {
    const ctx = audio?.ctx;
    if (!ctx || !audio.master || audio.muted || !fieldScore[key]) return;
    const range = hearingGain(listener, source);
    if (range < .007) return;
    const id = key + ':' + cue + ':' + (spell || '');
    const gate = id + ':' + (local ? 'own' : 'near');
    if (ctx.currentTime < (this.next.get(gate) || 0)) return;
    if (this.active.size >= VOICES - (local ? 0 : 4)) return;
    this.next.set(gate, ctx.currentTime + (cue === 'contact' ? .068 : .086));
    let sample = this.cache.get(id);
    if (!sample) {
      const data = synthFieldSound(key,cue,spell);
      sample = ctx.createBuffer(1,data.length,FIELD_RATE);
      sample.getChannelData(0).set(data);
      this.cache.set(id,sample);
    }
    const voice = ctx.createBufferSource();
    voice.buffer = sample;
    voice.playbackRate.value = (strong ? 1.07 : 1) * (serial ? [1,.966,1.034,.983,1.014][serial%5] : 1);
    const volume = ctx.createGain();
    volume.gain.value = range * (local ? 1 : .61) * (strong ? 1.14 : 1);
    voice.connect(volume);
    const pan = ctx.createStereoPanner?.();
    if (pan) {
      pan.pan.value = Math.max(-.66,Math.min(.66,(source.x-listener.x)/16));
      volume.connect(pan).connect(audio.master);
    } else volume.connect(audio.master);
    const cleanup = () => {
      this.active.delete(stop);
      voice.onended = null;
      voice.disconnect();
      volume.disconnect();
      pan?.disconnect();
    };
    const stop = () => { cleanup(); voice.stop(); };
    this.active.add(stop);
    voice.onended = cleanup;
    voice.start();
  }

  dispose() {
    for (const stop of this.active) stop();
    this.cache.clear();
    this.next.clear();
  }
}
