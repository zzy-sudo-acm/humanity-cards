import type { SsrDomainTemplate } from '../cards/ssr/ssrVisualProfiles';
import type { CardFinish, Rarity } from '../types/game';
import { playSsrDomainAudioCue, type SsrAudioCue } from './ssrSoundThemes';
import {
  playUrThemeAudioCue,
  type UrAudioCue,
  type UrAudioThemeId,
} from './urSoundThemes';

/**
 * Procedural Web Audio synthesizer for tactile foil, cardstock, and synchronized cinematic reveals.
 * Zero external MP3 dependencies; works offline, respects mute/volume, and supports smooth
 * fade-out cancellation (`stopCinematicAudio`) when skipping or resetting reveals.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private cinematicBus: GainNode | null = null;
  private muted = false;
  private volume = 0.65;

  public configure(muted: boolean, volume: number): void {
    this.muted = muted;
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.muted && this.cinematicBus && this.ctx) {
      try {
        this.cinematicBus.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
      } catch {
        // ignore
      }
    }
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

  /** Dedicated gain bus for reveal cinematics so Skip/Reset cleanly fades out lingering notes */
  private ensureCinematicBus(ctx: AudioContext): GainNode {
    if (!this.cinematicBus) {
      this.cinematicBus = ctx.createGain();
      this.cinematicBus.gain.value = 1;
      this.cinematicBus.connect(ctx.destination);
    }
    return this.cinematicBus;
  }

  /** Smoothly fade out any active cinematic audio (called on Skip / Reset / Unmount) */
  public stopCinematicAudio(): void {
    if (!this.ctx || !this.cinematicBus) return;
    const oldBus = this.cinematicBus;
    const now = this.ctx.currentTime;
    try {
      oldBus.gain.cancelScheduledValues(now);
      oldBus.gain.setValueAtTime(Math.max(0.0001, oldBus.gain.value), now);
      oldBus.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      window.setTimeout(() => {
        try {
          oldBus.disconnect();
        } catch {
          // ignore
        }
      }, 180);
    } catch {
      // ignore
    }
    this.cinematicBus = null;
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    endFreq?: number,
    targetNode?: AudioNode,
    attackSec?: number
  ): void {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const attack = attackSec ?? Math.min(0.035, duration * 0.25);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain * this.volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(targetNode ?? ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  private playFilteredNoise(
    ctx: AudioContext,
    duration: number,
    centerFreq: number,
    q: number,
    peakGain: number,
    startOffset = 0,
    targetNode?: AudioNode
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
    gain.connect(targetNode ?? ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.03);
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
    // Metallic foil final rip + warm neutral sub bloom (never spoils pull rarity before card emerges)
    this.playFilteredNoise(ctx, 0.26, 3500, 1.9, 0.3, 0);
    this.playTone(ctx, 96, 0.02, 0.42, 'sine', 0.24, 56);
    if (topRarity === 'EX') {
      this.playTone(ctx, 520, 0.04, 0.25, 'triangle', 0.1, 220);
    } else {
      this.playTone(ctx, 392, 0.05, 0.28, 'triangle', 0.11, 493.88);
    }
  }

  public playCardFlip(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playFilteredNoise(ctx, 0.11, 1450, 1.5, 0.2);
    this.playTone(ctx, 250, 0.01, 0.075, 'sine', 0.1, 390);
  }

  /**
   * Restrained flip accent for low-tier SR / R / N pulls in the pack results tray.
   * Keeps audio clearly tiered below SSR/UR fanfares (N plays pure cardstock flip only).
   */
  public playLowTierFlipCue(rarity: 'SR' | 'R' | 'N'): void {
    if (rarity === 'N') return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (rarity === 'R') {
      this.playTone(ctx, 523.25, 0.02, 0.15, 'sine', 0.065);
      this.playTone(ctx, 659.25, 0.07, 0.19, 'sine', 0.055);
      return;
    }
    // SR: airy three-note silver chime (brief, never competes with SSR)
    [587.33, 783.99, 1174.66].forEach((freq, idx) => {
      this.playTone(ctx, freq, 0.02 + idx * 0.05, 0.3, idx === 2 ? 'sine' : 'triangle', 0.075);
    });
  }

  public playRarityReveal(rarity: Rarity, finish: CardFinish): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (rarity === 'N') {
      this.playTone(ctx, 392, 0, 0.18, 'triangle', 0.14);
    } else if (rarity === 'R') {
      this.playTone(ctx, 440, 0, 0.24, 'triangle', 0.15);
      this.playTone(ctx, 659.25, 0.06, 0.32, 'sine', 0.14);
    } else if (rarity === 'SR') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this.playTone(ctx, f, idx * 0.055, 0.48, 'triangle', 0.14);
      });
    } else if (rarity === 'SSR') {
      this.playTone(ctx, 146.83, 0, 1.15, 'triangle', 0.2);
      [293.66, 440, 587.33, 739.99, 880, 1174.66].forEach((f, idx) => {
        this.playTone(ctx, f, 0.03 + idx * 0.06, 1.0, 'sine', 0.13);
      });
    } else if (rarity === 'UR') {
      this.playTone(ctx, 110, 0, 2.0, 'sine', 0.22);
      this.playTone(ctx, 220, 0.05, 1.7, 'triangle', 0.16);
      [329.63, 440, 554.37, 659.25, 880, 1108.73, 1318.51].forEach((f, idx) => {
        this.playTone(ctx, f, 0.1 + idx * 0.075, 1.35, 'sine', 0.12);
      });
    } else if (rarity === 'EX') {
      this.playFilteredNoise(ctx, 0.3, 4200, 0.9, 0.28, 0);
      this.playTone(ctx, 880, 0.02, 0.22, 'sawtooth', 0.11, 95);
      this.playTone(ctx, 92.5, 0.18, 1.3, 'sawtooth', 0.12, 65);
    }

    if (finish === 'holo') {
      this.playTone(ctx, 1567.98, 0.18, 0.38, 'sine', 0.07, 2093);
    } else if (finish === 'gilded') {
      this.playTone(ctx, 1318.51, 0.16, 0.55, 'triangle', 0.09, 1760);
    } else if (finish === 'anomaly') {
      this.playTone(ctx, 1480, 0.14, 0.45, 'sawtooth', 0.05, 740);
    }
  }

  /** Phase 0 (0.0s): Neutral cardstock sliding smoothly out of torn foil mouth */
  public playCardExtractSlide(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bus = this.ensureCinematicBus(ctx);
    this.playFilteredNoise(ctx, 0.48, 1850, 2.5, 0.22, 0, bus);
    this.playTone(ctx, 210, 0.03, 0.52, 'sine', 0.1, 310, bus);
  }

  // =========================================================================
  // NEWTON EXCLUSIVE 4-ACT CINEMATIC AUDIO DIRECTOR CUES
  // =========================================================================

  /** Surprise UR Breach (~0.78s): Crisp gold fracture chime -> pulls room into velvety silence */
  public playNewtonUrBreach(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bus = this.ensureCinematicBus(ctx);
    // Crisp crystalline hairline fracture
    this.playFilteredNoise(ctx, 0.18, 5200, 3.6, 0.22, 0, bus);
    this.playTone(ctx, 1174.66, 0, 0.55, 'sine', 0.12, 1174.66, bus, 0.008);
    this.playTone(ctx, 1760, 0.025, 0.48, 'sine', 0.08, 1760, bus, 0.01);
    // Deep downward vacuum sub-drop ushering darkness
    this.playTone(ctx, 110, 0.02, 0.65, 'sine', 0.28, 48, bus, 0.02);
  }

  /** Act 1 — 万物沉寂 (1.45s): Intentional breath of stillness -> stem snap -> solemn D2 gravity descent */
  public playNewtonAct1Silence(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bus = this.ensureCinematicBus(ctx);
    // 0.18s deliberate silence before intimate dry twig/stem release click
    this.playFilteredNoise(ctx, 0.04, 2900, 5.5, 0.16, 0.18, bus);
    // Solemn dark-chamber cathedral cello/organ pedal (D2 = 73.42 Hz)
    this.playTone(ctx, 73.42, 0.24, 1.45, 'sine', 0.22, 73.42, bus, 0.35);
    this.playTone(ctx, 146.83, 0.32, 1.35, 'triangle', 0.08, 146.83, bus, 0.42);
    // Gentle falling gravitational resonance whistle (subtle, spacious)
    this.playTone(ctx, 392, 0.35, 1.15, 'sine', 0.06, 220, bus, 0.25);
  }

  /** Act 2 — 万物有律 (3.00s): Chaos resolves into Keplerian harmonic order (D–A–D–F# chord swell) */
  public playNewtonAct2Order(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bus = this.ensureCinematicBus(ctx);
    // Soft gravitational nadir impact (warm, heavy, non-jarring)
    this.playTone(ctx, 73.42, 0, 1.75, 'sine', 0.26, 73.42, bus, 0.04);
    this.playTone(ctx, 110, 0.08, 1.65, 'triangle', 0.13, 110, bus, 0.25);
    // Suspended tension (E4 -> F#4) resolving into luminous Keplerian harmony
    this.playTone(ctx, 329.63, 0.1, 0.65, 'sine', 0.09, 369.99, bus, 0.18);
    const orbitalChimes = [293.66, 440, 587.33, 739.99, 880, 1174.66];
    orbitalChimes.forEach((freq, idx) => {
      this.playTone(ctx, freq, 0.22 + idx * 0.21, 1.1, 'sine', 0.085, undefined, bus, 0.04);
    });
  }

  /** Act 3 — 分解光明 (4.75s): Optical glass prism strike + continuous ascending spectral harmonics */
  public playNewtonAct3Prism(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bus = this.ensureCinematicBus(ctx);
    // Pure crystal leaded-glass contact ping
    this.playFilteredNoise(ctx, 0.16, 6200, 4.5, 0.18, 0, bus);
    this.playTone(ctx, 1479.98, 0, 1.35, 'sine', 0.12, undefined, bus, 0.008);
    this.playTone(ctx, 2217.46, 0.03, 1.1, 'sine', 0.075, undefined, bus, 0.01);
    // Continuous 7-band visible spectrum ascending glass-harp shimmer
    const spectrumScale = [440, 493.88, 554.37, 587.33, 659.25, 739.99, 880, 1108.73, 1318.51];
    spectrumScale.forEach((f, idx) => {
      this.playTone(ctx, f, 0.08 + idx * 0.11, 1.05, 'sine', 0.09, undefined, bus, 0.04);
    });
    // Controlled warm orchestral crescendo rising directly into Act 4 release
    this.playTone(ctx, 110, 0.42, 1.15, 'triangle', 0.18, 146.83, bus, 0.55);
    this.playTone(ctx, 220, 0.55, 1.0, 'sine', 0.14, 293.66, bus, 0.45);
  }

  /** Act 4 — 于是一切遂成光明 (6.35s): Warm cathedral brass & chime resolution blooming over 1.85s card arrival */
  public playNewtonAct4Light(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bus = this.ensureCinematicBus(ctx);
    // Authoritative warm bass bloom (resonant, never clipping)
    this.playTone(ctx, 73.42, 0, 2.85, 'sine', 0.3, 73.42, bus, 0.04);
    this.playTone(ctx, 146.83, 0.02, 2.65, 'triangle', 0.15, 146.83, bus, 0.06);
    this.playFilteredNoise(ctx, 0.44, 3100, 1.5, 0.17, 0, bus);
    // Warm D-major-9 orchestral halo unfolding smoothly as the card emerges from dawn light
    const fanfare = [220, 293.66, 369.99, 440, 587.33, 659.25, 739.99];
    fanfare.forEach((f, idx) => {
      this.playTone(ctx, f, 0.04 + idx * 0.065, 2.45, 'triangle', 0.095, undefined, bus, 0.08);
    });
    // Delicate lingering crystal star tail settling as card finishes its grazing light sweep
    [1174.66, 1479.98, 1760].forEach((f, idx) => {
      this.playTone(ctx, f, 0.55 + idx * 0.22, 1.75, 'sine', 0.058, undefined, bus, 0.06);
    });
  }

  // =========================================================================
  // BESPOKE UR CINEMATIC THEME DISPATCHER (ALL 17 NEW FLAGSHIP UR SCORES)
  // =========================================================================

  public playUrThemeCue(theme: UrAudioThemeId, cue: UrAudioCue): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bus = this.ensureCinematicBus(ctx);
    playUrThemeAudioCue(theme, cue, {
      tone: (freq, startOffset, duration, type, peakGain, endFreq, attackSec) => {
        this.playTone(ctx, freq, startOffset, duration, type, peakGain, endFreq, bus, attackSec);
      },
      noise: (duration, centerFreq, q, peakGain, startOffset = 0) => {
        this.playFilteredNoise(ctx, duration, centerFreq, q, peakGain, startOffset, bus);
      },
    });
  }

  public playSsrDomainCue(
    domain: SsrDomainTemplate,
    cue: SsrAudioCue,
    finish: CardFinish = 'standard'
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bus = this.ensureCinematicBus(ctx);
    playSsrDomainAudioCue(domain, cue, finish, {
      tone: (freq, startOffset, duration, type, peakGain, endFreq, attackSec) => {
        this.playTone(ctx, freq, startOffset, duration, type, peakGain, endFreq, bus, attackSec);
      },
      noise: (duration, centerFreq, q, peakGain, startOffset = 0) => {
        this.playFilteredNoise(ctx, duration, centerFreq, q, peakGain, startOffset, bus);
      },
    });
  }

  // =========================================================================
  // DISTINCT GENERIC UR & EX ANOMALY CUES (NON-NEWTON)
  // =========================================================================

  public playGenericUrReveal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bus = this.ensureCinematicBus(ctx);
    this.playTone(ctx, 98, 0, 2.1, 'sine', 0.26, 73.42, bus, 0.06);
    [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66].forEach((f, i) => {
      this.playTone(ctx, f, 0.1 + i * 0.09, 1.4, 'triangle', 0.1, undefined, bus, 0.04);
    });
  }

  public playAnomalyExBreach(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const bus = this.ensureCinematicBus(ctx);
    this.playFilteredNoise(ctx, 0.35, 3800, 1.2, 0.26, 0, bus);
    this.playTone(ctx, 780, 0.02, 0.22, 'sawtooth', 0.09, 110, bus, 0.01);
    this.playTone(ctx, 92.5, 0.18, 1.4, 'sawtooth', 0.1, 61.74, bus, 0.04);
    [554.37, 587.33, 1174.66, 1244.51].forEach((f, i) => {
      this.playTone(ctx, f, 0.28 + i * 0.09, 0.9, 'triangle', 0.08, undefined, bus, 0.02);
    });
  }
}

export const soundEngine = new SoundEngine();
