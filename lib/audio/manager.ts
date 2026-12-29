import type { Tier } from "@/types/content";

export type SoundName = "move" | "gate" | "incorrect" | "complete" | Tier;

const STORAGE_KEY = "chessillion:muted";
const MASTER_VOLUME = 0.5;

/** A struck-wood tone with a soft attack and a natural decay, in Hz and seconds. */
type Note = { at: number; hz: number; length: number; gain: number; type?: OscillatorType };

// D major pentatonic keeps every combination of sounds consonant.
const D4 = 293.66,
  E4 = 329.63,
  FS4 = 369.99,
  A4 = 440,
  B4 = 493.88,
  D5 = 587.33,
  E5 = 659.25,
  FS5 = 739.99,
  A5 = 880,
  D6 = 1174.66;

const arpeggio = (tones: number[], step: number, length: number, gain: number): Note[] =>
  tones.map((hz, i) => ({ at: i * step, hz, length, gain }));

const SCORES: Record<Exclude<SoundName, "move">, Note[]> = {
  // Heavy doors falling shut.
  gate: [
    { at: 0, hz: 62, length: 0.5, gain: 0.5 },
    { at: 0.02, hz: 93, length: 0.3, gain: 0.25, type: "triangle" },
    { at: 0.13, hz: 58, length: 0.4, gain: 0.18 },
  ],
  incorrect: [
    { at: 0, hz: 174.6, length: 0.26, gain: 0.2 },
    { at: 0.11, hz: 146.8, length: 0.36, gain: 0.18 },
  ],
  pawn: arpeggio([D5], 0, 0.3, 0.12),
  knight: arpeggio([D5, FS5], 0.08, 0.34, 0.12),
  bishop: arpeggio([D5, FS5, A5], 0.08, 0.42, 0.12),
  rook: arpeggio([A4, D5, FS5, A5], 0.075, 0.55, 0.12),
  queen: [
    ...arpeggio([D4, A4, D5, FS5, A5, D6], 0.075, 0.9, 0.11),
    { at: 0.45, hz: FS5, length: 1.1, gain: 0.06 },
  ],
  king: [
    ...arpeggio([D4, FS4, A4], 0, 0.5, 0.1),
    ...arpeggio([E4, A4, B4], 0, 0.45, 0.07).map((n) => ({ ...n, at: 0.17 })),
    ...arpeggio([D5, FS5, A5, D6], 0, 1.2, 0.09).map((n) => ({ ...n, at: 0.34 })),
  ],
  complete: [
    ...arpeggio([D4, A4, D5, E5, FS5], 0.13, 0.8, 0.11),
    ...arpeggio([D5, A5, D6], 0, 1.6, 0.08).map((n) => ({ ...n, at: 0.72 })),
  ],
};

/**
 * Every sound is synthesised, so there are no files to load or license. The audio context is only
 * created after a user gesture, and any failure simply means silence.
 */
class AudioManager {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private muted: boolean | null = null;
  private listeners = new Set<() => void>();

  /** Call from a click or key press: browsers block audio that starts any other way. */
  unlock() {
    try {
      if (!this.context) {
        this.context = new AudioContext();
        const limiter = this.context.createDynamicsCompressor();
        this.master = this.context.createGain();
        this.master.gain.value = this.isMuted() ? 0 : MASTER_VOLUME;
        this.master.connect(limiter).connect(this.context.destination);
      }
      if (this.context.state === "suspended") void this.context.resume().catch(() => undefined);
    } catch {
      this.context = null;
    }
  }

  isMuted = (): boolean => {
    if (this.muted === null) {
      try {
        this.muted = localStorage.getItem(STORAGE_KEY) === "1";
      } catch {
        this.muted = false;
      }
    }
    return this.muted;
  };

  setMuted(muted: boolean) {
    this.muted = muted;
    try {
      localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
    } catch {
      // Private browsing: the preference lasts for this visit only.
    }
    if (this.master && this.context)
      this.master.gain.setTargetAtTime(muted ? 0 : MASTER_VOLUME, this.context.currentTime, 0.02);
    this.listeners.forEach((notify) => notify());
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** `strength` (0..1) gives consecutive footsteps a little life. */
  play(name: SoundName, strength = 0.7) {
    const { context, master } = this;
    if (!context || !master || this.isMuted() || context.state !== "running") return;
    try {
      if (name === "move" || name === "gate") this.knock(context, master, strength);
      if (name === "move") return;
      for (const note of SCORES[name]) this.strike(context, master, note);
    } catch {
      // Sound is decoration. Never let it interrupt the game.
    }
  }

  /** A mallet-like partial pair: the overtone dies quickly, which reads as wood rather than bell. */
  private strike(
    context: AudioContext,
    out: AudioNode,
    { at, hz, length, gain, type = "sine" }: Note,
  ) {
    const start = context.currentTime + 0.01 + at;
    for (const [ratio, level, decay] of [
      [1, 1, length],
      [3.93, 0.22, length * 0.22],
    ] as const) {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.type = type;
      oscillator.frequency.value = hz * ratio;
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(gain * level, start + 0.006);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + decay);
      oscillator.connect(envelope).connect(out);
      oscillator.start(start);
      oscillator.stop(start + decay + 0.05);
    }
  }

  /** A chess piece set down on a wooden board: a short filtered click over a low thump. */
  private knock(context: AudioContext, out: AudioNode, strength: number) {
    const start = context.currentTime + 0.005;
    if (!this.noise) {
      this.noise = context.createBuffer(
        1,
        Math.floor(context.sampleRate * 0.05),
        context.sampleRate,
      );
      const samples = this.noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++)
        samples[i] = (Math.random() * 2 - 1) * Math.exp(-i / (samples.length * 0.16));
    }
    const click = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const clickGain = context.createGain();
    click.buffer = this.noise;
    filter.type = "bandpass";
    filter.frequency.value = 1500 + strength * 700;
    filter.Q.value = 1.4;
    clickGain.gain.value = 0.5 * strength;
    click.connect(filter).connect(clickGain).connect(out);
    click.start(start);

    const body = context.createOscillator();
    const bodyGain = context.createGain();
    body.frequency.setValueAtTime(210 + strength * 40, start);
    body.frequency.exponentialRampToValueAtTime(95, start + 0.08);
    bodyGain.gain.setValueAtTime(0.34 * strength, start);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12);
    body.connect(bodyGain).connect(out);
    body.start(start);
    body.stop(start + 0.15);
  }
}

export const audio = new AudioManager();
