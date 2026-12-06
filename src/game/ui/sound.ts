import type { GameEvent } from '../core/types';

/**
 * Sound, made with the Web Audio API. Nothing is loaded: every cue is a few oscillators or a
 * burst of filtered noise. Sound stays off until the player turns it on in Settings.
 */
export type Cue = 'tap' | 'select' | 'seal' | 'march' | 'hit' | 'heal' | 'fall' | 'surrender' | 'capture' | 'twist' | 'fire' | 'tame' | 'reward' | 'victory' | 'defeat';

/** The most cues one turn report plays. More would be a din. */
export const MAX_REPORT_CUES = 5;
/** Seconds between the cues of one report. */
export const CUE_GAP = 0.22;

/**
 * The cues for one turn: each kind once, in the order it first happened, with the outcome last.
 * A pure function of the turn's events, so the same turn always sounds the same.
 */
export function cuesFor(events: readonly GameEvent[]): Cue[] {
  const out: Cue[] = [];
  let end: Cue | undefined;
  const add = (c: Cue): void => {
    if (!out.includes(c)) out.push(c);
  };
  for (const e of events) {
    switch (e.t) {
      case 'damage':
        if (e.amount > 0) add('hit');
        break;
      case 'heal':
        add('heal');
        break;
      case 'fall':
        add('fall');
        break;
      case 'surrender':
        add('surrender');
        break;
      case 'capture':
        add('capture');
        break;
      case 'twist':
        if (e.phase !== 'ends') add(e.kind === 'fire' && e.phase === 'arrives' ? 'fire' : 'twist');
        break;
      case 'fx':
        if (e.fx === 'tame') add('tame');
        break;
      case 'outcome':
        end = e.outcome;
        break;
      default:
        break;
    }
  }
  const body = out.slice(0, end ? MAX_REPORT_CUES - 1 : MAX_REPORT_CUES);
  return end ? [...body, end] : body;
}

/** The cue for a button, by its action. Most buttons tick. A few have a sound of their own. */
export function cueForAction(action: string): Cue | undefined {
  switch (action) {
    case 'seal':
    case 'close-report':
    case 'close-report-top':
    case 'toggle-setting':
      // Sealing plays the turn's own cues. Closing a report is silent. The sound toggle speaks for itself.
      return undefined;
    case 'begin':
    case 'march-go':
    case 'dungeon-enter':
    case 'dungeon-next':
      return 'march';
    case 'spoils-take':
    case 'bond':
    case 'talent':
    case 'spec':
      return 'reward';
    default:
      return 'tap';
  }
}

type Wave = OscillatorType;
let ctx: AudioContext | undefined;
let master: GainNode | undefined;
let enabled = false;

/** The audio context is made on the first sound after the player turns sound on, never before. */
function audio(): AudioContext | undefined {
  if (!enabled || typeof window === 'undefined') return undefined;
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return undefined;
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    ctx = undefined;
    return undefined;
  }
}

export function setSound(on: boolean): void {
  enabled = on;
  if (!on && ctx && ctx.state === 'running') void ctx.suspend();
}

export const soundOn = (): boolean => enabled;

/** One note: a wave that rises fast and dies away. It may slide to a second pitch. */
function tone(ac: AudioContext, at: number, freq: number, dur: number, wave: Wave = 'sine', gain = 0.2, slideTo?: number): void {
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g);
  g.connect(master ?? ac.destination);
  osc.start(at);
  osc.stop(at + dur + 0.03);
}

/** A burst of noise through a filter: a thud, a rustle or a crackle. */
function noise(ac: AudioContext, at: number, dur: number, gain: number, freq: number, kind: BiquadFilterType = 'lowpass'): void {
  const frames = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  // A fixed sequence, so a cue sounds the same every time.
  let seed = 22222;
  for (let i = 0; i < frames; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  }
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = kind;
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(master ?? ac.destination);
  src.start(at);
  src.stop(at + dur + 0.03);
}

function voice(ac: AudioContext, cue: Cue, at: number): void {
  switch (cue) {
    case 'tap':
      tone(ac, at, 520, 0.05, 'triangle', 0.08);
      break;
    case 'select':
      tone(ac, at, 660, 0.04, 'sine', 0.06);
      break;
    case 'seal':
      // Wax and a stamp: a low thud with a short rustle over it.
      noise(ac, at, 0.12, 0.35, 220);
      tone(ac, at, 110, 0.14, 'sine', 0.3, 70);
      noise(ac, at + 0.05, 0.08, 0.08, 3000, 'highpass');
      break;
    case 'march':
      // Two drum beats.
      for (const d of [0, 0.16]) {
        noise(ac, at + d, 0.1, 0.3, 180);
        tone(ac, at + d, 95, 0.12, 'sine', 0.25, 60);
      }
      break;
    case 'hit':
      noise(ac, at, 0.09, 0.3, 900, 'bandpass');
      tone(ac, at, 180, 0.09, 'square', 0.08, 90);
      break;
    case 'heal':
      tone(ac, at, 523, 0.18, 'sine', 0.12);
      tone(ac, at + 0.08, 784, 0.22, 'sine', 0.1);
      break;
    case 'fall':
      tone(ac, at, 300, 0.32, 'triangle', 0.16, 80);
      noise(ac, at + 0.2, 0.14, 0.2, 160);
      break;
    case 'surrender':
      tone(ac, at, 440, 0.16, 'triangle', 0.1, 392);
      tone(ac, at + 0.14, 349, 0.24, 'triangle', 0.1);
      break;
    case 'capture':
      tone(ac, at, 392, 0.1, 'square', 0.07);
      tone(ac, at + 0.1, 587, 0.2, 'square', 0.07);
      break;
    case 'twist':
      // A low bell.
      tone(ac, at, 196, 0.6, 'sine', 0.2);
      tone(ac, at, 392, 0.4, 'sine', 0.07);
      tone(ac, at, 588, 0.25, 'sine', 0.04);
      break;
    case 'fire':
      for (let i = 0; i < 6; i++) noise(ac, at + i * 0.07, 0.06, 0.12 + (i % 2) * 0.08, 2400 + i * 300, 'bandpass');
      noise(ac, at, 0.5, 0.12, 400);
      break;
    case 'tame':
      // A rising call and an answer.
      tone(ac, at, 330, 0.25, 'sine', 0.14, 494);
      tone(ac, at + 0.28, 494, 0.3, 'sine', 0.12, 440);
      break;
    case 'reward':
      tone(ac, at, 659, 0.12, 'triangle', 0.1);
      tone(ac, at + 0.09, 880, 0.12, 'triangle', 0.1);
      tone(ac, at + 0.18, 1319, 0.3, 'triangle', 0.08);
      break;
    case 'victory':
      // A short fanfare: three rising notes and a held fifth.
      [392, 523, 659].forEach((f, i) => tone(ac, at + i * 0.14, f, 0.16, 'square', 0.08));
      tone(ac, at + 0.42, 784, 0.6, 'square', 0.09);
      tone(ac, at + 0.42, 523, 0.6, 'triangle', 0.08);
      break;
    case 'defeat':
      [392, 349, 294].forEach((f, i) => tone(ac, at + i * 0.22, f, 0.26, 'triangle', 0.12));
      tone(ac, at + 0.66, 196, 0.7, 'sine', 0.16);
      break;
  }
}

/** Play one cue now. Silent when sound is off or the browser has no audio. */
export function play(cue: Cue): void {
  const ac = audio();
  if (ac) voice(ac, cue, ac.currentTime + 0.01);
}

/** Play cues one after another. */
export function playAll(cues: readonly Cue[], delay = 0): void {
  const ac = audio();
  if (!ac) return;
  cues.forEach((c, i) => voice(ac, c, ac.currentTime + 0.01 + delay + i * CUE_GAP));
}
