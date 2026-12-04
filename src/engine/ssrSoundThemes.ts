import type { SsrDomainTemplate } from '../cards/ssr/ssrVisualProfiles';
import type { CardFinish } from '../types/game';

export type SsrAudioCue = 'breach' | 'charge' | 'arrive';

export interface SsrSynthHelpers {
  tone: (
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    endFreq?: number,
    attackSec?: number
  ) => void;
  noise: (
    duration: number,
    centerFreq: number,
    q: number,
    peakGain: number,
    startOffset?: number
  ) => void;
}

/**
 * Four refined procedural Web Audio motifs for the 4 SSR Hall-of-Fame domains.
 * Intentionally brisker and lighter than UR's 4-act symphonic compositions while
 * delivering unmistakable tactile surprise and domain identity.
 */
export function playSsrDomainAudioCue(
  domain: SsrDomainTemplate,
  cue: SsrAudioCue,
  finish: CardFinish,
  s: SsrSynthHelpers
): void {
  if (cue === 'breach') {
    s.noise(0.14, domain === 'math' ? 4800 : domain === 'science' ? 4200 : 3200, 3.2, 0.16, 0);
    if (domain === 'math') {
      s.tone(587.33, 0, 0.42, 'sine', 0.1, undefined, 0.01);
      s.tone(880, 0.04, 0.38, 'triangle', 0.075, undefined, 0.01);
    } else if (domain === 'science') {
      s.tone(523.25, 0, 0.46, 'sine', 0.1, 659.25, 0.02);
      s.tone(1046.5, 0.05, 0.4, 'sine', 0.06, undefined, 0.015);
    } else if (domain === 'arts') {
      s.tone(311.13, 0, 0.5, 'triangle', 0.11, undefined, 0.02);
      s.tone(466.16, 0.04, 0.46, 'sine', 0.08, undefined, 0.02);
    } else {
      s.tone(130.81, 0, 0.55, 'sine', 0.17, 98, 0.02);
      s.tone(392, 0.03, 0.44, 'triangle', 0.085, undefined, 0.015);
    }
    return;
  }

  if (cue === 'charge') {
    if (domain === 'math') {
      // Crystalline geometric celesta arpeggio (D Lydian)
      [293.66, 369.99, 440, 554.37, 587.33, 739.99].forEach((f, idx) => {
        s.tone(f, idx * 0.12, 0.72, idx % 2 === 0 ? 'sine' : 'triangle', 0.078, undefined, 0.02);
      });
      s.tone(146.83, 0.05, 1.05, 'sine', 0.14, 146.83, 0.18);
    } else if (domain === 'science') {
      // Resonant orbital glass-harmonics (F major 9)
      s.tone(174.61, 0, 1.15, 'sine', 0.15, 174.61, 0.22);
      [349.23, 440, 523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        s.tone(f, 0.04 + idx * 0.13, 0.78, 'sine', 0.072, undefined, 0.04);
      });
    } else if (domain === 'arts') {
      // Warm romantic chamber harp sweep (Eb major 9)
      s.tone(155.56, 0, 1.15, 'triangle', 0.13, 155.56, 0.2);
      [311.13, 392, 466.16, 587.33, 622.25, 783.99].forEach((f, idx) => {
        s.tone(f, idx * 0.13, 0.82, 'triangle', 0.075, undefined, 0.03);
      });
    } else {
      // Solemn antique bronze chimes & historical fifths (C major / G)
      s.tone(130.81, 0, 1.2, 'sine', 0.18, 130.81, 0.15);
      [261.63, 392, 440, 523.25, 659.25].forEach((f, idx) => {
        s.tone(f, 0.06 + idx * 0.15, 0.85, 'triangle', 0.08, undefined, 0.025);
      });
    }
    return;
  }

  // cue === 'arrive': Dignified gallery triumph bloom (clearly lighter than UR's cathedral climax)
  s.noise(0.24, 2800, 1.7, 0.11, 0);
  if (domain === 'math') {
    s.tone(146.83, 0, 1.45, 'sine', 0.18, 146.83, 0.04);
    [293.66, 440, 587.33, 739.99, 880].forEach((f, idx) => {
      s.tone(f, 0.02 + idx * 0.055, 1.25, 'triangle', 0.082, undefined, 0.03);
    });
  } else if (domain === 'science') {
    s.tone(174.61, 0, 1.5, 'sine', 0.18, 174.61, 0.04);
    [349.23, 523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      s.tone(f, 0.02 + idx * 0.055, 1.3, 'sine', 0.08, undefined, 0.035);
    });
  } else if (domain === 'arts') {
    s.tone(155.56, 0, 1.55, 'sine', 0.19, 155.56, 0.04);
    [311.13, 392, 466.16, 622.25, 783.99].forEach((f, idx) => {
      s.tone(f, 0.02 + idx * 0.06, 1.35, 'triangle', 0.082, undefined, 0.04);
    });
  } else {
    s.tone(130.81, 0, 1.55, 'sine', 0.2, 130.81, 0.04);
    [261.63, 329.63, 392, 523.25, 783.99].forEach((f, idx) => {
      s.tone(f, 0.02 + idx * 0.06, 1.35, 'triangle', 0.084, undefined, 0.035);
    });
  }

  // Distinct acoustic embellishment for Holo & 24K Gilded finishes
  if (finish === 'holo') {
    s.tone(1567.98, 0.22, 0.65, 'sine', 0.055, 2093, 0.03);
  } else if (finish === 'gilded' || finish === 'anomaly') {
    s.tone(1174.66, 0.18, 0.9, 'sine', 0.068, undefined, 0.02);
    s.tone(1760, 0.3, 0.85, 'sine', 0.055, undefined, 0.03);
  }
}
