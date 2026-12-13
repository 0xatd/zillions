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

  // Resonant air from a moving band-pass filter. Normalize its gain
  // so rustles and pitched whistles stay in balance during a sweep.
  air(at, duration, volume, start, end, attack = .01, q = 1.1) {
    const n = samples(duration), base = samples(at);
    const peak = Math.min(n-1,Math.max(1,samples(attack)));
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    let b, a1, a2, gain;
    for (let i = 0; i < n; i++) {
      if (i % 16 === 0) {
        const hz = start*(end/start)**(i/n);
        const w = TAU*hz/FIELD_RATE;
        const a = Math.sin(w)/(2*q);
        b = a/(1+a);
        a1 = 2*Math.cos(w)/(1+a);
        a2 = (1-a)/(1+a);
        gain = volume/Math.sqrt(b);
      }
      const x = this.noise();
      const y = b*(x-x2)+a1*y1-a2*y2;
      x2 = x1; x1 = x;
      y2 = y1; y1 = y;
      const envelope = i<peak ? i/peak : ((n-i)/(n-peak))**2;
      this.data[base+i] += y*gain*envelope;
    }
    this.end = Math.max(this.end,base+n);
  }

  // A sustained mode of glass or metal. Slight beating between two
  // neighbouring partials keeps a long note alive after the attack.
  ring(at, duration, volume, hz, split = 3.7, attack = .009) {
    const n = samples(duration), base = samples(at);
    const step = TAU*hz/FIELD_RATE;
    const beat = TAU*split/FIELD_RATE;
    const peak = Math.min(n-1,Math.max(1,samples(attack)));
    for (let i = 0; i < n; ++i) {
      const age = i/(n-1);
      const pressure = Math.min(1,i/peak)*(1-age**1.5)**2;
      this.data[base+i] += volume*pressure*(Math.sin(i*step)*.66+Math.sin(i*(step+beat))*.34);
    }
    this.end = Math.max(this.end,base+n);
  }

  // A sung vowel opens from a hum. Derive the partials from the same
  // gently wavering breath, weighting them by the two vowel resonances.
  voice(at,duration,volume,hz) {
    const base=samples(at), n=samples(duration);
    const formant=f=>.37/(1+((f-696)/188)**2)+.23/(1+((f-1180)/223)**2);
    const h2=formant(2*hz), h3=formant(3*hz), h4=formant(4*hz);
    const step=TAU*hz/FIELD_RATE;
    let phase=0;
    for (let i=0;i<n;i++) {
      const age=i/n, breath=Math.min(1,age*3.7);
      const gain=Math.sin(Math.PI*age**.82)*volume;
      const vibrato=Math.sin(i*TAU*(4.4+hz*.0015)/FIELD_RATE);
      phase+=step*(1-.036*(1-breath)**2+.0061*breath*vibrato);
      const y=Math.sin(phase), c=2*Math.cos(phase);
      const second=c*y, third=c*second-y, fourth=c*third-second;
      const vowel=second*h2+third*h3+fourth*h4;
      this.data[base+i]+=gain*(.81*y+breath*vowel);
    }
    this.end=Math.max(this.end,base+n);
  }

  // A wooden transient has a hollow body and shorter, higher resonances.
  knock(at, duration, volume, hz) {
    this.tone(at,duration,volume,hz,hz*.94,.0015);
    this.tone(at+.001,duration*.49,volume*.66,hz*2.48,hz*2.39,.001);
    this.tone(at,duration*.31,volume*.35,hz*3.19,hz*3.14,.001);
    this.air(at,.44*duration,volume*.81,hz*6,hz*1.9,.001,2.4);
  }

  // A soft brass call. Air pressure brings in the upper partials a
  // moment after the fundamental. The slight scoop relaxes at the lip.
  horn(at, duration, volume, hz, bright = .7) {
    const n = samples(duration), base = samples(at);
    const rise = Math.min(n*.27,samples(.038));
    const rad = TAU*hz/FIELD_RATE;
    let angle = 0;
    for (let i = 0; i < n; i++) {
      const t = i/n;
      const attack = Math.min(1,i/rise);
      const pressure = attack*Math.min(1,((1-t)/.67)**1.7);
      angle += rad*(.948+.052*attack+.0027*Math.sin(i*TAU*5.36/FIELD_RATE));
      const s = Math.sin(angle), twiceCos = 2*Math.cos(angle);
      const h2 = s*twiceCos, h3 = h2*twiceCos-s;
      const h4 = h3*twiceCos-h2, h5 = h4*twiceCos-h3;
      const high = .67*h2 + .41*h3 + .2*h4 + .093*h5;
      this.data[base+i] += volume*pressure*(s+bright*pressure*high);
    }
    this.end = Math.max(this.end,base+n);
  }

  // A rough animal call. Two slightly different pitches lock and
  // separate, with each breath catching on a few irregular pulses.
  rasp(at, duration, volume, hz, fall = .62) {
    const n = samples(duration), base = samples(at);
    let phase = 0, second = 0, breath = 0;
    for (let i=0;i<n;i++) {
      const t = i/n, start = Math.min(1,t/.123);
      const loudness = start*Math.min(1,((1-t)/.61)**1.43);
      const tremor = Math.sin(i*TAU*48/FIELD_RATE+1.9*Math.sin(i*TAU*13/FIELD_RATE));
      breath += .23*(this.noise()-breath);
      const pitch = hz*(.836+.164*start)*(1+(fall-1)*t*t);
      phase += TAU*pitch*(1+.057*tremor+.62*breath)/FIELD_RATE;
      second += TAU*pitch*(1.127-.44*breath)/FIELD_RATE;
      const wave = Math.sin(phase+.12*tremor)+.61*Math.sin(second);
      const over = Math.sin(phase*2)+.69*Math.sin(phase*3)+.48*Math.sin(second*5);
      const voice = .47*wave+.64*over*loudness+1.14*breath;
      this.data[base+i] += volume*loudness*(.76+.24*tremor)*voice;
    }
    this.end = Math.max(this.end,base+n);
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

  finish(spell) {
    // Keep ordinary attacks close and dry. Broaden field magic with
    // progressively softer, darker reflections. No runtime reverb nodes
    // or post-processing work for the real-time audio graph.
    const length = Math.min(this.data.length, this.end + samples(spell ? .158 : .062));
    const echo = samples(.041);
    for (let i = length - 1; i >= echo; --i) {
      this.data[i] += .11 * this.data[i - echo] + .076 * this.data[i - Math.floor(.58*echo)];
    }
    if (spell) {
      const late = this.data.slice(0,length);
      for (const [at,volume] of [[.052,.077],[.064,.052],[.077,.066],[.086,.057],[.109,.047],[.129,.038],[.153,.025]]) {
        let smooth = 0;
        const delay = samples(at);
        for (let i = delay; i < length; i++) {
          smooth += (late[i-delay]-smooth)*.31;
          this.data[i] += volume*smooth;
        }
      }
    }
    return this.data.subarray(0,length);
  }
}

export function synthFieldSound(key, cue, spell) {
  const notes = new Sound();
  perform(notes, key, cue, spell);
  return notes.finish(cue!=='release' && cue!=='contact');
}

const soundId=(key,cue,spell)=>key+':'+cue+':'+(spell || '');

function openingNotes(key,heroes) {
  const keys=new Set([key]);
  for (const hero of heroes || []) if (fieldScore[hero.key]) keys.add(hero.key);
  const basics=[],casts=[],other=[];
  for (const k of keys) {
    basics.push([k,'release'],[k,'contact']);
    for (const [spell,cues] of Object.entries(fieldScore[k].spells)) {
      for (const cue of Object.keys(cues)) {
        (cue==='cast' ? casts : other).push([k,cue,spell]);
      }
    }
  }
  return [...basics,...casts,...other];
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

  instrument(ctx,key,cue,spell,pcm) {
    const id = soundId(key,cue,spell);
    let sample = this.cache.get(id);
    if (!sample) {
      const data = pcm || synthFieldSound(key,cue,spell);
      sample = ctx.createBuffer(1,data.length,FIELD_RATE);
      sample.getChannelData(0).set(data);
      this.cache.set(id,sample);
    }
    return sample;
  }

  // Render only the public draft. An unprepared first strike still plays
  // synchronously. A late worker result cannot replace a playing buffer.
  prepare(audio,key,platform=globalThis,heroes=null) {
    const ctx=audio?.ctx;
    if (!key || !ctx || audio.muted || !fieldScore[key]) return;
    if (this.prepared===key && this.roster===heroes) return;
    this.cancelPreparation?.();
    this.cancelPreparation=null;
    this.prepared=key;
    this.roster=heroes;
    const jobs=openingNotes(key,heroes).filter(job=>!this.cache.has(soundId(...job)));
    if (!jobs.length) return;

    // Check the token as well as the key. Rapid scrubbing can replace a
    // match with another featuring exactly the same four captains.
    const current=cancel=>{
      if (this.cancelPreparation!==cancel) return false;
      if (audio.ctx===ctx && !audio.muted) return true;
      cancel();
      this.prepared=this.roster=this.cancelPreparation=null;
      return false;
    };
    const idle=()=>{
      if (!platform.requestIdleCallback || !platform.cancelIdleCallback) return;
      let token, misses=0;
      const cancel=()=>platform.cancelIdleCallback(token);
      const fill=deadline=>{
        if (!current(cancel)) return;
        if (deadline.timeRemaining()>=7) {
          this.instrument(ctx,...jobs.shift());
          misses=0;
        } else misses++;
        if (jobs.length && misses<8) token=platform.requestIdleCallback(fill);
        else this.cancelPreparation=null;
      };
      this.cancelPreparation=cancel;
      token=platform.requestIdleCallback(fill);
    };

    if (!platform.Worker) return idle();
    let worker;
    try {
      worker=new platform.Worker(new URL('./field-audio-worker.js',import.meta.url),{type:'module'});
      const cancel=()=>worker.terminate();
      this.cancelPreparation=cancel;
      worker.onmessage=({data:{index,pcm}})=>{
        if (!current(cancel)) return;
        const [k,cue,spell]=jobs[index];
        this.instrument(ctx,k,cue,spell,pcm);
        if (index===jobs.length-1) {
          cancel();
          this.cancelPreparation=null;
        }
      };
      worker.onerror=event=>{
        event.preventDefault();
        if (!current(cancel)) return;
        cancel();
        this.cancelPreparation=null;
        idle();
      };
      worker.postMessage(jobs);
    } catch {
      worker?.terminate();
      this.cancelPreparation=null;
      idle();
    }
  }

  play(audio, listener, source, key, cue, { spell, local, serial = 0, strong } = {}) {
    const ctx = audio?.ctx;
    if (!ctx || !audio.master || audio.muted || !fieldScore[key]) return;
    const range = hearingGain(listener, source);
    if (range < .007) return;
    const id = soundId(key,cue,spell);
    const gate = id + ':' + (local ? 'own' : 'near');
    if (ctx.currentTime < (this.next.get(gate) || 0)) return;
    if (this.active.size >= VOICES - (local ? 0 : 4)) return;
    this.next.set(gate, ctx.currentTime + (cue === 'contact' ? .068 : .086));
    const voice = ctx.createBufferSource();
    voice.buffer = this.instrument(ctx,key,cue,spell);
    // A sequence like Moonwake continues over several regular attacks.
    // Keep its strings in tune when the next hit advances the attack serial.
    const varied = (strong ? 1.07 : 1) * (serial ? [1,.966,1.034,.983,1.014][serial%5] : 1);
    voice.playbackRate.value = fieldScore[key].fixedPitch ? 1 : varied;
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

  silence() {
    this.cancelPreparation?.();
    this.cancelPreparation = this.roster = this.prepared = null;
    for (const stop of this.active) stop();
    this.next.clear();
  }

  dispose() {
    this.silence();
    this.cache.clear();
  }
}
