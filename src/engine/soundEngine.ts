import type { CardFinish, Rarity, SpecialEventType } from '../types/game';

/**
 * Procedural Web Audio synthesizer for tactile foil, cardstock, and ceremonial reveal cues.
 * Zero external MP3 dependencies; works completely offline and respects mute/volume.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 0.65;

  public configure(muted: boolean, volume: number): void {
    this.muted = muted;
    this.volume = Math.max(0, Math.min(1, volume));
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.001) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private masterGain(ctx: AudioContext, mult = 1): GainNode {
    const g = ctx.createGain();
    g.gain.value = this.volume * mult;
    g.connect(ctx.destination);
    return g;
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    endFreq?: number
  ): void {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain * this.volume, now + Math.min(0.03, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playFilteredNoise(
    ctx: AudioContext,
    duration: number,
    centerFreq: number,
    q: number,
    peakGain: number,
    startOffset = 0
  ): void {
    const now = ctx.currentTime + startOffset;
    const sampleCount = Math.max(256, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(centerFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain * this.volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  public playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 520, 0, 0.055, 'triangle', 0.12, 320);
  }

  public playTearCrinkle(progress: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const freq = 2400 + progress * 2200 + Math.random() * 400;
    this.playFilteredNoise(ctx, 0.055, freq, 3.2, 0.24);
  }

  public playPackBurst(topRarity: Rarity): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Metallic foil final rip
    this.playFilteredNoise(ctx, 0.28, 3600, 1.8, 0.34, 0);
    // Warm sub bloom
    this.playTone(ctx, 98, 0.02, 0.55, 'sine', 0.28, 55);
    if (topRarity === 'EX') {
      this.playTone(ctx, 640, 0.05, 0.35, 'sawtooth', 0.12, 110);
      this.playTone(ctx, 990, 0.1, 0.4, 'square', 0.07, 440);
    } else if (topRarity === 'UR' || topRarity === 'SSR') {
      const notes = [293.66, 440, 587.33, 880];
      notes.forEach((n, i) => {
        this.playTone(ctx, n, 0.06 + i * 0.045, 0.75, 'triangle', 0.14);
      });
    } else {
      this.playTone(ctx, 392, 0.05, 0.32, 'triangle', 0.13, 523.25);
    }
  }

  public playCardFlip(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playFilteredNoise(ctx, 0.11, 1450, 1.5, 0.22);
    this.playTone(ctx, 260, 0.01, 0.07, 'sine', 0.1, 420);
  }

  public playRarityReveal(rarity: Rarity, finish: CardFinish): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (rarity === 'N') {
      this.playTone(ctx, 392, 0, 0.18, 'triangle', 0.15);
    } else if (rarity === 'R') {
      this.playTone(ctx, 440, 0, 0.24, 'triangle', 0.16);
      this.playTone(ctx, 659.25, 0.06, 0.32, 'sine', 0.15);
    } else if (rarity === 'SR') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this.playTone(ctx, f, idx * 0.055, 0.48, 'triangle', 0.15);
      });
    } else if (rarity === 'SSR') {
      // Golden harmonic brass + celesta bloom
      this.playTone(ctx, 146.83, 0, 1.2, 'triangle', 0.22);
      [293.66, 440, 587.33, 739.99, 880, 1174.66].forEach((f, idx) => {
        this.playTone(ctx, f, 0.03 + idx * 0.06, 1.05, 'sine', 0.14);
      });
    } else if (rarity === 'UR') {
      // Majestic multi-beat ascension chord
      this.playTone(ctx, 110, 0, 2.2, 'sine', 0.25);
      this.playTone(ctx, 220, 0.05, 1.9, 'triangle', 0.18);
      const arp = [329.63, 440, 554.37, 659.25, 880, 1108.73, 1318.51, 1760];
      arp.forEach((f, idx) => {
        this.playTone(ctx, f, 0.12 + idx * 0.075, 1.45, 'sine', 0.13);
      });
    } else if (rarity === 'EX') {
      // Reality fracture glitch sweep + eerie harmonic sting
      this.playFilteredNoise(ctx, 0.32, 4200, 0.9, 0.34, 0);
      this.playTone(ctx, 880, 0.02, 0.22, 'sawtooth', 0.13, 95);
      this.playTone(ctx, 92.5, 0.18, 1.5, 'sawtooth', 0.14, 65);
      [554.37, 587.33, 1174.66, 1244.51].forEach((f, idx) => {
        this.playTone(ctx, f, 0.25 + idx * 0.08, 1.0, 'triangle', 0.1);
      });
    }

    // Extra finish sparkle tail
    if (finish === 'holo') {
      this.playTone(ctx, 1567.98, 0.18, 0.38, 'sine', 0.08, 2093);
    } else if (finish === 'gilded') {
      this.playTone(ctx, 1318.51, 0.16, 0.55, 'triangle', 0.1, 1760);
    } else if (finish === 'anomaly') {
      this.playTone(ctx, 1480, 0.14, 0.45, 'sawtooth', 0.06, 740);
    }
  }

  public playSpecialEvent(event: SpecialEventType): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (event === 'spacetime_rift' || event === 'archive_leak') {
      this.playFilteredNoise(ctx, 0.35, 3100, 2.2, 0.3);
      this.playTone(ctx, 740, 0.05, 0.45, 'sawtooth', 0.12, 130);
    } else if (event === 'god_pack') {
      [261.63, 329.63, 392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.playTone(ctx, f, i * 0.05, 1.3, 'triangle', 0.14);
      });
    } else {
      const m = this.masterGain(ctx, 0.8);
      m.disconnect();
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        this.playTone(ctx, f, i * 0.065, 0.65, 'sine', 0.13);
      });
    }
  }

  public playBondUnlocked(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    [392, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => {
      this.playTone(ctx, f, i * 0.08, 0.85, 'triangle', 0.14);
    });
  }

  /** Phase 1 (0.0s): Tactile cardstock sliding smoothly out of torn foil mouth */
  public playCardExtractSlide(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playFilteredNoise(ctx, 0.55, 1900, 2.4, 0.24, 0);
    this.playTone(ctx, 220, 0.04, 0.65, 'sine', 0.12, 330);
    this.playTone(ctx, 440, 0.14, 0.55, 'triangle', 0.08, 587.33);
  }

  /** Phase 1B (0.85s): SURPRISE UR BREACH! Sudden golden-prism lightning crack & chime */
  public playUrSurpriseBreach(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playFilteredNoise(ctx, 0.32, 4800, 1.8, 0.28, 0);
    this.playTone(ctx, 110, 0, 0.75, 'sine', 0.28, 73.42);
    [587.33, 880, 1174.66, 1760].forEach((f, i) => {
      this.playTone(ctx, f, 0.03 + i * 0.04, 0.85, 'sine', 0.13);
    });
  }

  /** Act 2 (1.7s): Slow suspenseful orbital gravity crescendo (1.7s build) */
  public playUrGravityBuild(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, 65.41, 0, 1.8, 'sine', 0.28, 146.83);
    this.playTone(ctx, 130.81, 0.1, 1.7, 'triangle', 0.16, 293.66);
    this.playFilteredNoise(ctx, 1.5, 760, 2.0, 0.16, 0.1);
    const notes = [293.66, 369.99, 440, 554.37, 587.33, 739.99];
    notes.forEach((f, i) => {
      this.playTone(ctx, f, 0.18 + i * 0.22, 0.9, 'sine', 0.1);
    });
  }

  /** Act 3 (3.4s): Dramatic crystal prism beam strike & 7-color celestial harp climb (1.8s) */
  public playUrPrismRefract(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Crystalline diamond strike
    this.playFilteredNoise(ctx, 0.32, 5600, 3.2, 0.26, 0);
    this.playTone(ctx, 1174.66, 0, 1.4, 'sine', 0.15);
    // Slow ascending 9-note spectral harp cascade
    const spectrumNotes = [440, 554.37, 587.33, 739.99, 880, 1108.73, 1318.51, 1760, 2349.32];
    spectrumNotes.forEach((f, i) => {
      this.playTone(ctx, f, 0.08 + i * 0.12, 1.2, 'sine', 0.12);
    });
    // Rising sub tension right into the apple impact
    this.playTone(ctx, 110, 0.45, 1.3, 'triangle', 0.22, 293.66);
  }

  /** Act 4 (5.2s): MASSIVE Supernova Impact + Grand Orchestral Brass & Bell Fanfare */
  public playUrGrandReveal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Deep cinematic bass boom + explosive metallic shimmer
    this.playTone(ctx, 98, 0, 2.1, 'sine', 0.36, 42);
    this.playTone(ctx, 146.83, 0, 1.9, 'sawtooth', 0.11, 73.42);
    this.playFilteredNoise(ctx, 0.52, 3400, 1.1, 0.32, 0);
    // Majestic full D-major9 brass fanfare
    [146.83, 220, 293.66, 369.99, 440, 587.33, 739.99, 880].forEach((f, i) => {
      this.playTone(ctx, f, 0.02 + i * 0.03, 2.3, 'triangle', 0.13);
    });
    // Sparkling high diamond star chimes cascading outward
    [1174.66, 1479.98, 1760, 2217.46, 2349.32, 2959.96, 3520].forEach((f, i) => {
      this.playTone(ctx, f, 0.2 + i * 0.11, 1.45, 'sine', 0.09);
    });
  }
}

export const soundEngine = new SoundEngine();
