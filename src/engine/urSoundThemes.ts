export type UrAudioThemeId =
  | 'euclid'
  | 'einstein'
  | 'darwin'
  | 'aristotle'
  | 'plato'
  | 'confucius'
  | 'marx'
  | 'buddha'
  | 'jesus'
  | 'muhammad'
  | 'davinci'
  | 'bach'
  | 'shakespeare'
  | 'gutenberg'
  | 'turing'
  | 'qinshihuang'
  | 'genghiskhan';

export type UrAudioCue = 'breach' | 'act1' | 'act2' | 'act3' | 'act4';

export interface UrAudioSynthApi {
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
 * Bespoke procedural Web Audio scores for all 17 newly crafted UR flagship cinematics.
 * Each figure owns a distinct musical scale, timbre, rhythmic grammar, and foley texture
 * synchronized tightly with its 4-act visual narrative.
 */
export function playUrThemeAudioCue(
  theme: UrAudioThemeId,
  cue: UrAudioCue,
  api: UrAudioSynthApi
): void {
  const { tone, noise } = api;

  switch (theme) {
    // -----------------------------------------------------------------------
    // 1. EUCLID — Pure Pythagorean ratios (1:1, 4:3, 3:2, 2:1) & crystalline marble harp
    // -----------------------------------------------------------------------
    case 'euclid': {
      if (cue === 'breach') {
        noise(0.14, 5800, 4.5, 0.16, 0);
        tone(528, 0, 0.55, 'sine', 0.12, undefined, 0.008);
        tone(792, 0.03, 0.52, 'sine', 0.09, undefined, 0.01);
        tone(132, 0.02, 0.6, 'sine', 0.24, 66, 0.02);
      } else if (cue === 'act1') {
        // Dimensionless point ping -> compass arc sweep in pure Pythagorean fifths
        tone(1056, 0.12, 0.85, 'sine', 0.11, undefined, 0.006);
        noise(0.55, 3400, 3.8, 0.08, 0.32);
        tone(264, 0.35, 1.35, 'triangle', 0.1, undefined, 0.28);
        tone(396, 0.72, 1.05, 'sine', 0.09, undefined, 0.06);
      } else if (cue === 'act2') {
        // Compass & straightedge construction: crisp geometric harmonics (1 : 5/4 : 3/2 : 2)
        const ratios = [264, 330, 396, 528, 660, 792, 1056];
        ratios.forEach((f, i) => {
          tone(f, i * 0.19, 0.95, 'sine', 0.095, undefined, 0.015);
          tone(f * 2, i * 0.19 + 0.02, 0.45, 'sine', 0.032, undefined, 0.01);
        });
        tone(132, 0.04, 1.65, 'triangle', 0.16, undefined, 0.2);
      } else if (cue === 'act3') {
        // Golden proportion convergence
        noise(0.18, 6800, 5.2, 0.12, 0);
        [396, 528, 660, 792, 990, 1320].forEach((f, i) => {
          tone(f, i * 0.13, 1.15, 'sine', 0.085, undefined, 0.025);
        });
        tone(132, 0.45, 1.1, 'sine', 0.19, 198, 0.4);
      } else {
        // Q.E.D. Aegean sunlit marble triad resolution
        tone(132, 0, 2.7, 'sine', 0.26, undefined, 0.04);
        tone(264, 0.03, 2.4, 'triangle', 0.13, undefined, 0.08);
        [396, 528, 660, 792, 1056, 1320].forEach((f, i) => {
          tone(f, 0.05 + i * 0.07, 2.3, 'sine', 0.088, undefined, 0.05);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 2. EINSTEIN — Relativistic time-dilation ticking + gravitational Doppler bend
    // -----------------------------------------------------------------------
    case 'einstein': {
      if (cue === 'breach') {
        tone(880, 0, 0.45, 'sine', 0.1, 440, 0.01);
        tone(110, 0.02, 0.72, 'sine', 0.28, 41.2, 0.02);
        noise(0.16, 4600, 3.2, 0.15, 0);
      } else if (cue === 'act1') {
        // Regular Bern clock ticks that begin subtly slowing
        const tickTimes = [0.15, 0.48, 0.86, 1.32];
        tickTimes.forEach((t) => {
          noise(0.025, 4200, 7.5, 0.16, t);
          tone(1480, t, 0.04, 'triangle', 0.07, 920, 0.003);
        });
        tone(82.41, 0.1, 1.5, 'sine', 0.2, 73.42, 0.35);
      } else if (cue === 'act2') {
        // Deep spacetime gravity well bend + dramatic time-dilation slow tick + lensing hum
        tone(98, 0, 1.85, 'sine', 0.28, 55, 0.22);
        tone(196, 0.06, 1.75, 'triangle', 0.12, 110, 0.35);
        tone(587.33, 0.18, 1.45, 'sine', 0.08, 440, 0.45);
        // Ultra-slow dilated pendulum echo
        noise(0.035, 2800, 6.0, 0.14, 0.42);
        noise(0.045, 1900, 5.0, 0.12, 1.18);
        tone(880, 0.55, 1.1, 'sine', 0.065, 987.77, 0.3);
      } else if (cue === 'act3') {
        // Einstein Ring & E=mc² ascending harmonic convergence
        tone(110, 0, 1.45, 'sine', 0.22, 220, 0.5);
        [329.63, 440, 554.37, 659.25, 880, 1108.73, 1318.51].forEach((f, i) => {
          tone(f, i * 0.12, 1.15, 'sine', 0.082, f * 1.06, 0.05);
        });
        noise(0.32, 5400, 2.2, 0.14, 0.72);
      } else {
        // Luminous relativistic E-major cosmic dawn
        tone(82.41, 0, 2.8, 'sine', 0.29, undefined, 0.04);
        tone(164.81, 0.03, 2.6, 'triangle', 0.14, undefined, 0.08);
        [246.94, 329.63, 415.3, 493.88, 659.25, 830.61, 1244.51].forEach((f, i) => {
          tone(f, 0.04 + i * 0.075, 2.45, 'sine', 0.085, undefined, 0.07);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 3. DARWIN — Organic primordial droplet pulse -> branching marimba & verdant chord
    // -----------------------------------------------------------------------
    case 'darwin': {
      if (cue === 'breach') {
        noise(0.18, 2200, 2.5, 0.16, 0);
        tone(293.66, 0, 0.5, 'sine', 0.12, 440, 0.02);
        tone(98, 0.02, 0.65, 'sine', 0.24, 58, 0.03);
      } else if (cue === 'act1') {
        // Deep oceanic pulse & cellular mitosis water-droplet plucks
        tone(65.41, 0.05, 1.5, 'sine', 0.21, undefined, 0.35);
        [392, 440, 523.25, 659.25].forEach((f, i) => {
          tone(f, 0.18 + i * 0.31, 0.36, 'sine', 0.095, f * 1.12, 0.008);
        });
      } else if (cue === 'act2') {
        // Tree of Life branching wooden marimba polyrhythm (growing clade harmonies)
        const branches = [261.63, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880];
        branches.forEach((f, i) => {
          tone(f, i * 0.155, 0.68, 'triangle', 0.095, undefined, 0.01);
          if (i % 2 === 1) tone(f * 1.5, i * 0.155 + 0.07, 0.52, 'sine', 0.055, undefined, 0.012);
        });
        tone(130.81, 0.05, 1.7, 'sine', 0.19, undefined, 0.25);
      } else if (cue === 'act3') {
        // Wingbeats & botanical canopy bloom
        noise(0.28, 1600, 1.8, 0.11, 0.1);
        [329.63, 392, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => {
          tone(f, i * 0.13, 1.1, 'triangle', 0.08, undefined, 0.04);
        });
      } else {
        // Warm Kew Gardens sunlit G-major natural harmony
        tone(98, 0, 2.75, 'sine', 0.27, undefined, 0.05);
        tone(196, 0.03, 2.5, 'triangle', 0.13, undefined, 0.08);
        [293.66, 392, 493.88, 587.33, 739.99, 880, 1174.66].forEach((f, i) => {
          tone(f, 0.05 + i * 0.07, 2.35, 'triangle', 0.082, undefined, 0.06);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 4. ARISTOTLE — Ancient Greek Kithara/Lyre fifths + 3-step syllogism cadence
    // -----------------------------------------------------------------------
    case 'aristotle': {
      if (cue === 'breach') {
        tone(440, 0, 0.52, 'triangle', 0.12, undefined, 0.008);
        tone(659.25, 0.04, 0.48, 'triangle', 0.09, undefined, 0.01);
        tone(110, 0.02, 0.62, 'sine', 0.24, 55, 0.02);
      } else if (cue === 'act1') {
        // Dawn breeze through Lyceum marble colonnade + solo kithara pluck
        noise(0.55, 1100, 1.8, 0.09, 0.05);
        [220, 293.66, 329.63, 440].forEach((f, i) => {
          tone(f, 0.18 + i * 0.28, 0.85, 'triangle', 0.1, undefined, 0.01);
        });
      } else if (cue === 'act2') {
        // 3-step syllogism cadence (Major -> Minor -> Conclusion) + taxonomy rings
        const steps = [293.66, 329.63, 392, 440, 523.25, 587.33, 659.25];
        steps.forEach((f, i) => {
          tone(f, i * 0.21, 0.92, 'triangle', 0.095, undefined, 0.014);
        });
        tone(110, 0.04, 1.65, 'sine', 0.21, undefined, 0.18);
      } else if (cue === 'act3') {
        // Peripatetic order locking into golden mean symmetry
        [329.63, 440, 523.25, 659.25, 880].forEach((f, i) => {
          tone(f, i * 0.16, 1.2, 'sine', 0.09, undefined, 0.03);
        });
        tone(146.83, 0.35, 1.15, 'triangle', 0.16, 220, 0.45);
      } else {
        // Athenian A-major sunlit lyre & brass resolution
        tone(110, 0, 2.8, 'sine', 0.27, undefined, 0.04);
        tone(220, 0.03, 2.5, 'triangle', 0.14, undefined, 0.07);
        [277.18, 329.63, 440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
          tone(f, 0.04 + i * 0.068, 2.35, 'triangle', 0.088, undefined, 0.05);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 5. PLATO — Cave ember crackle & hollow bass -> ascending Lydian ascent into pure sun
    // -----------------------------------------------------------------------
    case 'plato': {
      if (cue === 'breach') {
        noise(0.24, 900, 1.6, 0.2, 0);
        tone(98, 0.02, 0.7, 'sine', 0.26, 49, 0.02);
      } else if (cue === 'act1') {
        // Subterranean cave firelight crackle & hollow cavernous fifth drone
        [0.14, 0.42, 0.78, 1.08, 1.32].forEach((t, i) => {
          noise(0.05, 1900 + i * 320, 4.2, 0.09, t);
        });
        tone(65.41, 0.1, 1.55, 'sine', 0.24, 65.41, 0.4);
        tone(196, 0.35, 1.2, 'sine', 0.07, 185, 0.45);
      } else if (cue === 'act2') {
        // Ascending OUT of the cave tunnel — Lydian scale rising from darkness into sunlight!
        const lydian = [261.63, 293.66, 329.63, 369.99, 392, 440, 493.88, 523.25, 739.99];
        lydian.forEach((f, i) => {
          tone(f, i * 0.17, 1.15, 'sine', 0.088, undefined, 0.04);
        });
        tone(130.81, 0.04, 1.7, 'triangle', 0.16, 196, 0.5);
      } else if (cue === 'act3') {
        // Five Platonic Solids harmonic bell choir in pure crystalline ratios
        [523.25, 659.25, 739.99, 783.99, 1046.5, 1318.51].forEach((f, i) => {
          tone(f, i * 0.14, 1.25, 'sine', 0.085, undefined, 0.02);
        });
        tone(196, 0.4, 1.1, 'sine', 0.17, 261.63, 0.42);
      } else {
        // Radiant Form of the Good — luminous C-Lydian (C–G–B–D–F#) cathedral bloom
        tone(65.41, 0, 2.9, 'sine', 0.28, undefined, 0.05);
        tone(130.81, 0.03, 2.7, 'triangle', 0.14, undefined, 0.08);
        [261.63, 329.63, 392, 493.88, 587.33, 739.99, 1046.5].forEach((f, i) => {
          tone(f, 0.05 + i * 0.07, 2.45, 'sine', 0.085, undefined, 0.07);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 6. CONFUCIUS — Authentic Pentatonic Bianzhong (编钟) Bronze Bells & Guqin Harmonics
    // -----------------------------------------------------------------------
    case 'confucius': {
      if (cue === 'breach') {
        // Crisp jade chime (玉磬) + deep bronze resonance
        tone(1046.5, 0, 0.7, 'sine', 0.11, undefined, 0.005);
        tone(1567.98, 0.02, 0.55, 'sine', 0.06, undefined, 0.006);
        tone(110, 0.04, 0.68, 'sine', 0.24, 65.41, 0.02);
      } else if (cue === 'act1') {
        // Bamboo scroll unrolling + solitary Guqin overtone slide (宫-徵-羽)
        noise(0.45, 2200, 2.2, 0.12, 0.05);
        tone(196, 0.22, 1.35, 'triangle', 0.11, 220, 0.02);
        tone(293.66, 0.62, 1.05, 'sine', 0.1, undefined, 0.015);
        tone(392, 1.02, 0.95, 'sine', 0.085, undefined, 0.015);
      } else if (cue === 'act2') {
        // Ceremonial Warring-States Bianzhong pentatonic suite (宫D 商E 角F# 徵A 羽B)
        const bianzhong = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 739.99, 880];
        bianzhong.forEach((f, i) => {
          const t = i * 0.2;
          tone(f, t, 1.25, 'sine', 0.1, undefined, 0.006);
          // Bronze bell characteristic secondary partial
          tone(f * 2.42, t, 0.42, 'sine', 0.035, undefined, 0.004);
        });
        tone(73.42, 0.02, 1.8, 'sine', 0.22, undefined, 0.04);
      } else if (cue === 'act3') {
        // Apricot-altar calm ascending jade-and-bronze cadence
        [440, 493.88, 587.33, 659.25, 880, 1174.66].forEach((f, i) => {
          tone(f, i * 0.15, 1.15, 'sine', 0.085, undefined, 0.012);
        });
      } else {
        // Solemn Yayue (雅乐) pentatonic bell & silk chord
        tone(73.42, 0, 2.9, 'sine', 0.28, undefined, 0.03);
        tone(146.83, 0.02, 2.6, 'triangle', 0.14, undefined, 0.06);
        [293.66, 369.99, 440, 493.88, 587.33, 880, 1174.66].forEach((f, i) => {
          tone(f, 0.05 + i * 0.08, 2.4, 'sine', 0.086, undefined, 0.03);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 7. MARX — Industrial forge pulse, steam pistons & heroic dialectical brass chorale
    // -----------------------------------------------------------------------
    case 'marx': {
      if (cue === 'breach') {
        // Cast-iron anvil strike + deep forge drop
        noise(0.16, 3100, 3.8, 0.22, 0);
        tone(820, 0, 0.35, 'triangle', 0.11, 640, 0.005);
        tone(92.5, 0.02, 0.68, 'sawtooth', 0.14, 46.25, 0.02);
      } else if (cue === 'act1') {
        // Steady Victorian foundry gear/piston cadence (4 rhythmic strikes)
        [0.15, 0.5, 0.85, 1.2].forEach((t, idx) => {
          noise(0.08, 1800 + idx * 240, 2.6, 0.16, t);
          tone(65.41, t, 0.26, 'triangle', 0.16, 48, 0.008);
        });
        tone(65.41, 0.12, 1.45, 'sine', 0.2, undefined, 0.25);
      } else if (cue === 'act2') {
        // Accelerating tide of history: rhythmic march + climbing brass fifths
        const pulseTimes = [0.05, 0.3, 0.55, 0.78, 1.0, 1.2, 1.4];
        pulseTimes.forEach((t) => {
          noise(0.06, 2400, 2.4, 0.13, t);
        });
        [130.81, 146.83, 164.81, 196, 220, 261.63, 329.63].forEach((f, i) => {
          tone(f, i * 0.21, 0.95, 'triangle', 0.11, undefined, 0.03);
        });
        tone(65.41, 0, 1.75, 'sawtooth', 0.09, 98, 0.3);
      } else if (cue === 'act3') {
        // Constructivist synthesis crescendo
        [196, 261.63, 329.63, 392, 523.25, 659.25].forEach((f, i) => {
          tone(f, i * 0.13, 1.1, 'triangle', 0.1, undefined, 0.04);
        });
        tone(98, 0.3, 1.15, 'sine', 0.22, 130.81, 0.4);
      } else {
        // Monumental C-major / D-minor heroic brass & chime resolution
        tone(65.41, 0, 2.85, 'sine', 0.3, undefined, 0.03);
        tone(130.81, 0.02, 2.6, 'sawtooth', 0.085, undefined, 0.08);
        [196, 261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach((f, i) => {
          tone(f, 0.04 + i * 0.065, 2.35, 'triangle', 0.095, undefined, 0.06);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 8. BUDDHA — Resonant bronze singing bowl, temple bell & tranquil stillness
    // -----------------------------------------------------------------------
    case 'buddha': {
      if (cue === 'breach') {
        // Pure Himalayan singing bowl strike
        tone(528, 0, 1.1, 'sine', 0.12, undefined, 0.01);
        tone(1468, 0.01, 0.72, 'sine', 0.045, undefined, 0.008);
        tone(108, 0.03, 0.85, 'sine', 0.22, 81, 0.05);
      } else if (cue === 'act1') {
        // Quiet mirror water droplet + sustained deep temple bell hum
        tone(108, 0.08, 1.7, 'sine', 0.22, undefined, 0.22);
        tone(216, 0.16, 1.6, 'sine', 0.09, undefined, 0.32);
        tone(648, 0.55, 0.75, 'sine', 0.06, 654, 0.02);
      } else if (cue === 'act2') {
        // Singing bowl overtone bloom as Lotus & Dharmachakra unfold
        const bowl = [216, 324, 432, 540, 648, 864];
        bowl.forEach((f, i) => {
          tone(f, i * 0.23, 1.55, 'sine', 0.085, f * 1.004, 0.08);
        });
        tone(108, 0, 1.9, 'sine', 0.24, undefined, 0.12);
      } else if (cue === 'act3') {
        // Gentle golden bell harmonics ascending in pure stillness
        [432, 540, 648, 864, 1080, 1296].forEach((f, i) => {
          tone(f, i * 0.17, 1.4, 'sine', 0.075, undefined, 0.05);
        });
      } else {
        // Serene transcendent 432Hz resonant temple chime resolution
        tone(108, 0, 3.2, 'sine', 0.26, undefined, 0.06);
        tone(216, 0.04, 2.9, 'sine', 0.14, undefined, 0.12);
        [324, 432, 540, 648, 864, 1296].forEach((f, i) => {
          tone(f, 0.08 + i * 0.1, 2.6, 'sine', 0.076, undefined, 0.12);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 9. JESUS — Warm cathedral pipe-organ fifths & luminous harmonic halo
    // -----------------------------------------------------------------------
    case 'jesus': {
      if (cue === 'breach') {
        tone(659.25, 0, 0.85, 'sine', 0.11, undefined, 0.02);
        tone(987.77, 0.04, 0.75, 'sine', 0.07, undefined, 0.03);
        tone(98, 0.02, 0.75, 'sine', 0.24, 65.41, 0.04);
      } else if (cue === 'act1') {
        // Quiet sanctuary dusk -> pure warm organ pedal & open fifth
        tone(73.42, 0.08, 1.65, 'sine', 0.22, undefined, 0.42);
        tone(220, 0.28, 1.45, 'sine', 0.09, undefined, 0.48);
        tone(329.63, 0.58, 1.25, 'triangle', 0.06, undefined, 0.45);
      } else if (cue === 'act2') {
        // Stained-glass rose window unfurling — warm choral harmonic progression (Fmaj7 -> C/G)
        const choir = [174.61, 261.63, 329.63, 392, 440, 523.25, 659.25];
        choir.forEach((f, i) => {
          tone(f, i * 0.19, 1.55, 'sine', 0.082, undefined, 0.22);
        });
        tone(87.31, 0.04, 1.85, 'triangle', 0.15, 98, 0.5);
      } else if (cue === 'act3') {
        // Ascending cathedral sanctuary bells & warm shimmer
        [392, 493.88, 587.33, 783.99, 987.77, 1174.66].forEach((f, i) => {
          tone(f, i * 0.15, 1.35, 'sine', 0.078, undefined, 0.06);
        });
      } else {
        // Eternal Light — serene warm C-major cathedral organ & choir swell
        tone(65.41, 0, 3.1, 'sine', 0.28, undefined, 0.08);
        tone(130.81, 0.04, 2.9, 'triangle', 0.14, undefined, 0.14);
        [196, 261.63, 329.63, 392, 523.25, 659.25, 1046.5].forEach((f, i) => {
          tone(f, 0.06 + i * 0.08, 2.7, 'sine', 0.084, undefined, 0.16);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 10. MUHAMMAD — Meditative Oud Hijaz modal pluck, Ney breath & sanctuary lantern chime
    // -----------------------------------------------------------------------
    case 'muhammad': {
      if (cue === 'breach') {
        // Delicate brass sanctuary chime & soft modal fifth
        tone(880, 0, 0.72, 'sine', 0.1, undefined, 0.008);
        tone(1318.51, 0.03, 0.62, 'sine', 0.06, undefined, 0.01);
        tone(110, 0.02, 0.72, 'sine', 0.24, 73.42, 0.03);
      } else if (cue === 'act1') {
        // Desert night wind + breathy Ney flute harmonic drone on D
        noise(0.65, 1350, 3.2, 0.08, 0.08);
        tone(73.42, 0.1, 1.6, 'sine', 0.21, undefined, 0.35);
        tone(293.66, 0.32, 1.35, 'sine', 0.085, 311.13, 0.25); // D -> Eb Hijaz flavor
      } else if (cue === 'act2') {
        // Oud-like plucked Hijaz maqam (D - Eb - F# - G - A - Bb - C - D) as Girih rosette blooms
        const hijaz = [293.66, 311.13, 369.99, 392, 440, 466.16, 523.25, 587.33];
        hijaz.forEach((f, i) => {
          tone(f, i * 0.19, 0.88, 'triangle', 0.095, undefined, 0.01);
          tone(f * 2, i * 0.19 + 0.02, 0.45, 'sine', 0.038, undefined, 0.01);
        });
        tone(73.42, 0.02, 1.8, 'sine', 0.22, undefined, 0.15);
      } else if (cue === 'act3') {
        // Shimmering geometric starlight lantern chimes
        [440, 587.33, 739.99, 880, 1174.66].forEach((f, i) => {
          tone(f, i * 0.16, 1.3, 'sine', 0.082, undefined, 0.025);
        });
      } else {
        // Radiant luminous D-Hijaz-to-D-major golden sanctuary chord
        tone(73.42, 0, 3.0, 'sine', 0.28, undefined, 0.05);
        tone(146.83, 0.03, 2.8, 'triangle', 0.14, undefined, 0.1);
        [220, 293.66, 369.99, 440, 587.33, 739.99, 1174.66].forEach((f, i) => {
          tone(f, 0.06 + i * 0.075, 2.55, 'sine', 0.084, undefined, 0.08);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 11. DA VINCI — Red-chalk parchment stroke + wooden escapement gears + Florentine lute
    // -----------------------------------------------------------------------
    case 'davinci': {
      if (cue === 'breach') {
        noise(0.18, 2600, 2.8, 0.18, 0);
        tone(587.33, 0, 0.55, 'triangle', 0.11, undefined, 0.01);
        tone(98, 0.02, 0.65, 'sine', 0.24, 55, 0.02);
      } else if (cue === 'act1') {
        // Dry sanguine chalk & quill sketching strokes across vellum
        [0.14, 0.36, 0.64, 0.94, 1.24].forEach((t, i) => {
          noise(0.12, 2900 + i * 260, 3.6, 0.11, t);
        });
        tone(146.83, 0.2, 1.35, 'triangle', 0.1, undefined, 0.25);
        tone(220, 0.65, 1.0, 'sine', 0.08, undefined, 0.15);
      } else if (cue === 'act2') {
        // Wooden clockwork escapement clicks + Renaissance lute golden-ratio arpeggio
        for (let k = 0; k < 7; k++) {
          noise(0.03, 2100 + (k % 2) * 550, 6.5, 0.11, k * 0.19);
        }
        const lute = [293.66, 349.23, 440, 523.25, 587.33, 698.46, 880];
        lute.forEach((f, i) => {
          tone(f, 0.08 + i * 0.2, 0.95, 'triangle', 0.095, undefined, 0.008);
        });
        tone(110, 0.04, 1.65, 'sine', 0.19, undefined, 0.2);
      } else if (cue === 'act3') {
        // Ornithopter wings unfurling + Tuscan strings rise
        noise(0.32, 1400, 1.6, 0.12, 0.05);
        [349.23, 440, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          tone(f, i * 0.14, 1.15, 'sine', 0.085, undefined, 0.04);
        });
      } else {
        // Warm Florentine F-major Renaissance chord
        tone(87.31, 0, 2.85, 'sine', 0.27, undefined, 0.04);
        tone(174.61, 0.03, 2.6, 'triangle', 0.14, undefined, 0.07);
        [261.63, 349.23, 440, 523.25, 659.25, 880, 1046.5].forEach((f, i) => {
          tone(f, 0.05 + i * 0.068, 2.45, 'triangle', 0.086, undefined, 0.06);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 12. BACH — Actual 4-Voice Baroque Fugue Exposition (B-A-C-H motif + Pipe Organ!)
    // -----------------------------------------------------------------------
    case 'bach': {
      if (cue === 'breach') {
        // Dramatic organ pedal + crisp harpsichord fifth
        tone(73.42, 0, 0.72, 'sawtooth', 0.12, undefined, 0.015);
        tone(587.33, 0, 0.45, 'triangle', 0.12, undefined, 0.005);
        tone(880, 0.03, 0.42, 'triangle', 0.09, undefined, 0.005);
      } else if (cue === 'act1') {
        // Voice 1 solo subject: iconic B-A-C-H (Bb4 - A4 - C5 - B4) + Baroque cadence
        const subject: [number, number][] = [
          [466.16, 0.12], // B-flat (German B)
          [440.0, 0.44],  // A
          [523.25, 0.76], // C
          [493.88, 1.08], // B-natural (German H)
        ];
        subject.forEach(([f, t]) => {
          tone(f, t, 0.44, 'triangle', 0.12, undefined, 0.012);
          tone(f * 2, t, 0.32, 'sine', 0.045, undefined, 0.01);
        });
      } else if (cue === 'act2') {
        // Polyphonic 3-voice fugue stretti (Answer at the 5th + bass pedal + upper counterpoint!)
        const voice2: [number, number][] = [
          [698.46, 0.04], // F5
          [659.25, 0.3],  // E5
          [783.99, 0.56], // G5
          [739.99, 0.82], // F#5
          [880.0, 1.1],   // A5
        ];
        const voice3: [number, number][] = [
          [233.08, 0.22], // Bb3
          [220.0, 0.52],  // A3
          [261.63, 0.82], // C4
          [246.94, 1.12], // B3
          [293.66, 1.4],  // D4
        ];
        voice2.forEach(([f, t]) => {
          tone(f, t, 0.42, 'triangle', 0.1, undefined, 0.01);
          tone(f * 2, t, 0.28, 'sine', 0.038, undefined, 0.01);
        });
        voice3.forEach(([f, t]) => {
          tone(f, t, 0.46, 'sawtooth', 0.055, undefined, 0.02);
          tone(f, t, 0.48, 'triangle', 0.095, undefined, 0.015);
        });
        // Deep St. Thomas organ pedal D2 -> A1 -> D2
        tone(73.42, 0.05, 0.9, 'sine', 0.24, undefined, 0.05);
        tone(110, 0.95, 0.78, 'sine', 0.22, undefined, 0.05);
      } else if (cue === 'act3') {
        // Grand cathedral pipe-organ contrapuntal ascent to Picardy dominant
        [293.66, 369.99, 440, 587.33, 659.25, 739.99, 880, 1174.66].forEach((f, i) => {
          tone(f, i * 0.13, 1.15, 'triangle', 0.09, undefined, 0.02);
        });
        tone(110, 0.2, 1.25, 'sawtooth', 0.08, 146.83, 0.35);
      } else {
        // Monumental Picardy D-major Full Organ Tutti (Soli Deo Gloria!)
        tone(73.42, 0, 3.0, 'sine', 0.3, undefined, 0.03);
        tone(73.42, 0.02, 2.8, 'sawtooth', 0.075, undefined, 0.06);
        tone(146.83, 0.02, 2.7, 'triangle', 0.15, undefined, 0.05);
        [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66].forEach((f, i) => {
          tone(f, 0.03 + i * 0.05, 2.55, 'triangle', 0.092, undefined, 0.04);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 13. SHAKESPEARE — Velvet curtain swish + Elizabethan lute + Globe Theatre fanfare
    // -----------------------------------------------------------------------
    case 'shakespeare': {
      if (cue === 'breach') {
        // Heavy crimson velvet theatre curtain swish + golden bell cue
        noise(0.35, 1150, 1.3, 0.2, 0);
        tone(523.25, 0.02, 0.52, 'triangle', 0.11, undefined, 0.01);
        tone(98, 0.04, 0.6, 'sine', 0.22, 65.41, 0.02);
      } else if (cue === 'act1') {
        // Curtain parting rustle + melancholic Elizabethan lute solo (Greensleeves/Dorian tint)
        noise(0.5, 950, 1.4, 0.12, 0.04);
        [220, 261.63, 293.66, 329.63, 392].forEach((f, i) => {
          tone(f, 0.16 + i * 0.25, 0.72, 'triangle', 0.1, undefined, 0.008);
        });
      } else if (cue === 'act2') {
        // Dramatic theatrical timpani roll + quill flourish + tragedy-to-wonder chord
        [0.08, 0.34, 0.6, 0.84, 1.06].forEach((t, i) => {
          tone(82.41 + i * 4, t, 0.24, 'sine', 0.18, 62, 0.01);
        });
        [329.63, 392, 440, 523.25, 659.25, 783.99].forEach((f, i) => {
          tone(f, 0.15 + i * 0.2, 0.95, 'triangle', 0.092, undefined, 0.012);
        });
      } else if (cue === 'act3') {
        // Elizabethan brass & recorder curtain-call buildup
        [392, 493.88, 587.33, 659.25, 783.99, 987.77].forEach((f, i) => {
          tone(f, i * 0.14, 1.15, 'triangle', 0.09, undefined, 0.025);
        });
      } else {
        // Grand Globe Theatre spotlight ovation chord (G-major warm brass & strings)
        tone(98, 0, 2.85, 'sine', 0.28, undefined, 0.04);
        tone(196, 0.03, 2.6, 'triangle', 0.14, undefined, 0.06);
        [246.94, 293.66, 392, 493.88, 587.33, 783.99, 987.77].forEach((f, i) => {
          tone(f, 0.04 + i * 0.065, 2.45, 'triangle', 0.088, undefined, 0.05);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 14. GUTENBERG — Crisp lead-type clacks -> heavy screw-press thump -> fluttering pages
    // -----------------------------------------------------------------------
    case 'gutenberg': {
      if (cue === 'breach') {
        // Lead type metallic snap
        noise(0.12, 4800, 4.4, 0.2, 0);
        tone(987.77, 0, 0.42, 'triangle', 0.1, 740, 0.005);
        tone(110, 0.03, 0.62, 'sine', 0.24, 58, 0.02);
      } else if (cue === 'act1') {
        // Lead movable-type blocks clicking into the composing stick in crisp cadence
        [0.12, 0.28, 0.44, 0.62, 0.8, 0.96, 1.14, 1.32].forEach((t, i) => {
          noise(0.032, 3600 + (i % 3) * 750, 6.2, 0.15, t);
          tone(720 + (i % 4) * 95, t, 0.045, 'triangle', 0.065, undefined, 0.003);
        });
        tone(130.81, 0.18, 1.35, 'sine', 0.16, undefined, 0.25);
      } else if (cue === 'act2') {
        // Heavy oak screw-press descent -> solid ink impression thud -> pages lifting off!
        tone(110, 0.08, 0.42, 'sine', 0.28, 48, 0.015);
        noise(0.15, 780, 1.8, 0.22, 0.1);
        // Fluttering newly printed sheets spreading outward
        [0.48, 0.66, 0.84, 1.02, 1.22].forEach((t, i) => {
          noise(0.14, 2100 + i * 340, 2.2, 0.12, t);
          tone(329.63 + i * 65, t, 0.65, 'sine', 0.08, undefined, 0.02);
        });
      } else if (cue === 'act3') {
        // Illuminated knowledge radiating globally
        [293.66, 369.99, 440, 587.33, 739.99, 987.77].forEach((f, i) => {
          tone(f, i * 0.14, 1.15, 'triangle', 0.088, undefined, 0.025);
        });
      } else {
        // Mainz Renaissance parchment dawn chord
        tone(87.31, 0, 2.8, 'sine', 0.27, undefined, 0.04);
        tone(174.61, 0.02, 2.55, 'triangle', 0.14, undefined, 0.06);
        [261.63, 349.23, 440, 523.25, 698.46, 880, 1174.66].forEach((f, i) => {
          tone(f, 0.05 + i * 0.065, 2.4, 'triangle', 0.086, undefined, 0.05);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 15. TURING — Perforated tape & Bombe relay clicks -> binary pulse -> digital cosmos
    // -----------------------------------------------------------------------
    case 'turing': {
      if (cue === 'breach') {
        // Crisp relay switch & phosphor harmonic ping
        noise(0.08, 5600, 5.0, 0.18, 0);
        tone(1046.5, 0, 0.36, 'square', 0.045, 1318.51, 0.004);
        tone(1046.5, 0, 0.55, 'sine', 0.11, undefined, 0.008);
        tone(98, 0.02, 0.62, 'sine', 0.24, 52, 0.02);
      } else if (cue === 'act1') {
        // Turing paper tape stepping cleanly (0/1 quantized ticks & subtle binary pings)
        const bits = [0, 1, 1, 0, 1, 0, 1, 1];
        bits.forEach((bit, i) => {
          const t = 0.12 + i * 0.165;
          noise(0.022, 4800, 7.2, 0.12, t);
          tone(bit ? 659.25 : 440, t, 0.11, 'sine', 0.085, undefined, 0.004);
        });
        tone(110, 0.1, 1.45, 'sine', 0.16, undefined, 0.25);
      } else if (cue === 'act2') {
        // Enigma Bombe rotors locking into synchronization -> state machine ignition
        const states = [329.63, 392, 493.88, 587.33, 659.25, 783.99, 987.77, 1318.51];
        states.forEach((f, i) => {
          const t = i * 0.175;
          noise(0.026, 3800, 6.0, 0.1, t);
          tone(f, t, 0.55, 'sine', 0.09, undefined, 0.006);
          tone(f * 0.5, t, 0.4, 'triangle', 0.055, undefined, 0.008);
        });
        tone(82.41, 0.04, 1.7, 'sine', 0.21, 110, 0.35);
      } else if (cue === 'act3') {
        // Digital universe lattice convergence (pure crystalline sine octaves)
        [440, 554.37, 659.25, 880, 1108.73, 1318.51, 1760].forEach((f, i) => {
          tone(f, i * 0.11, 1.1, 'sine', 0.08, undefined, 0.012);
        });
      } else {
        // Pure luminous A-major-9 digital dawn
        tone(110, 0, 2.8, 'sine', 0.27, undefined, 0.04);
        tone(220, 0.02, 2.55, 'triangle', 0.13, undefined, 0.06);
        [329.63, 440, 554.37, 659.25, 880, 987.77, 1318.51].forEach((f, i) => {
          tone(f, 0.04 + i * 0.065, 2.4, 'sine', 0.084, undefined, 0.05);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 16. QIN SHI HUANG — Imperial war-drum heartbeat, bronze bell & seal impact
    // -----------------------------------------------------------------------
    case 'qinshihuang': {
      if (cue === 'breach') {
        // Deep Qin war-drum strike + archaic bronze ring
        tone(78, 0, 0.65, 'sine', 0.32, 36, 0.012);
        noise(0.22, 650, 1.8, 0.24, 0);
        tone(523.25, 0.02, 0.62, 'triangle', 0.1, undefined, 0.008);
      } else if (cue === 'act1') {
        // Six warring kingdoms tension: solemn ritual stone-chime (石磬) + slow war-drum
        [0.18, 0.72, 1.24].forEach((t) => {
          tone(72, t, 0.36, 'sine', 0.24, 40, 0.012);
          noise(0.09, 520, 2.0, 0.16, t);
        });
        [293.66, 349.23, 440].forEach((f, i) => {
          tone(f, 0.24 + i * 0.42, 0.75, 'sine', 0.085, undefined, 0.008);
        });
      } else if (cue === 'act2') {
        // Monumental Imperial Seal descent & unification of weights, script & realm!
        tone(65.41, 0.02, 1.25, 'sine', 0.34, 42, 0.015);
        noise(0.26, 950, 1.5, 0.24, 0.02);
        // Resonant Qin imperial bronze Bianzhong in mighty D-pentatonic unison
        const imperial = [146.83, 220, 293.66, 329.63, 440, 587.33];
        imperial.forEach((f, i) => {
          tone(f, 0.18 + i * 0.22, 1.25, 'triangle', 0.11, undefined, 0.015);
          tone(f * 2.38, 0.18 + i * 0.22, 0.4, 'sine', 0.036, undefined, 0.006);
        });
      } else if (cue === 'act3') {
        // Imperial bronze dragon-border locking into sovereign symmetry
        tone(73.42, 0.1, 1.3, 'sawtooth', 0.075, 110, 0.35);
        [293.66, 440, 587.33, 659.25, 880].forEach((f, i) => {
          tone(f, i * 0.16, 1.15, 'triangle', 0.095, undefined, 0.02);
        });
      } else {
        // Sovereign Qin Empire bronze-horn & ceremonial bell chord
        tone(73.42, 0, 3.0, 'sine', 0.32, undefined, 0.03);
        tone(146.83, 0.02, 2.75, 'sawtooth', 0.075, undefined, 0.06);
        [220, 293.66, 440, 587.33, 659.25, 880, 1174.66].forEach((f, i) => {
          tone(f, 0.04 + i * 0.065, 2.5, 'triangle', 0.095, undefined, 0.04);
        });
      }
      return;
    }

    // -----------------------------------------------------------------------
    // 17. GENGHIS KHAN — Steppe wind, throat-singing overtone drone & galloping cavalry
    // -----------------------------------------------------------------------
    case 'genghiskhan': {
      if (cue === 'breach') {
        // Steppe storm wind gust + deep horse-head fiddle (Morin Khuur) fifth
        noise(0.42, 820, 1.5, 0.22, 0);
        tone(98, 0.02, 0.72, 'sawtooth', 0.1, 65.41, 0.03);
        tone(146.83, 0.04, 0.68, 'triangle', 0.11, undefined, 0.02);
      } else if (cue === 'act1') {
        // Vast steppe wind + Khoomei-inspired low fundamental & singing overtone harmonic
        noise(1.15, 760, 2.1, 0.12, 0.04);
        tone(65.41, 0.08, 1.65, 'sawtooth', 0.08, undefined, 0.35);
        tone(65.41, 0.08, 1.65, 'sine', 0.22, undefined, 0.3);
        // Sweeping vocal overtone harmonic whistle
        tone(523.25, 0.32, 1.25, 'sine', 0.07, 659.25, 0.35);
      } else if (cue === 'act2') {
        // Galloping hoofbeat rhythm across Eurasia + Morin Khuur heroic steppe melody!
        for (let g = 0; g < 5; g++) {
          const base = 0.06 + g * 0.31;
          tone(86, base, 0.09, 'sine', 0.2, 52, 0.005);
          tone(96, base + 0.09, 0.08, 'sine', 0.16, 56, 0.005);
          noise(0.05, 1100, 1.8, 0.11, base + 0.17);
        }
        const steppe = [196, 220, 261.63, 293.66, 392, 440, 587.33];
        steppe.forEach((f, i) => {
          tone(f, 0.12 + i * 0.2, 0.95, 'triangle', 0.1, undefined, 0.02);
        });
      } else if (cue === 'act3') {
        // Eurasian horizon wind & soaring open-fifth war horn
        noise(0.45, 1300, 1.6, 0.12, 0);
        [196, 293.66, 392, 587.33, 783.99].forEach((f, i) => {
          tone(f, i * 0.16, 1.25, 'triangle', 0.095, undefined, 0.04);
        });
      } else {
        // Eternal Blue Sky (Tengri) vast open-fifth nomadic sunrise fanfare
        tone(65.41, 0, 3.0, 'sine', 0.3, undefined, 0.04);
        tone(130.81, 0.02, 2.75, 'sawtooth', 0.075, undefined, 0.08);
        [196, 261.63, 293.66, 392, 523.25, 587.33, 783.99].forEach((f, i) => {
          tone(f, 0.04 + i * 0.07, 2.55, 'triangle', 0.092, undefined, 0.05);
        });
      }
      return;
    }
  }
}
