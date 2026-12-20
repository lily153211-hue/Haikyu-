import type { ThemeId } from '../types';

const THEME_CHORDS: Record<ThemeId, number[]> = {
  snow: [1046.5, 1318.5, 1568.0, 2093.0], // crisp crystalline C major bells
  autumn: [440.0, 523.25, 659.25, 783.99], // warm Am7 wood-chime
  sakura: [587.33, 659.25, 880.0, 1174.66], // soft koto-like pentatonic
  forest: [392.0, 493.88, 587.33, 783.99], // serene G major dewdrop
  midnight: [523.25, 783.99, 987.77, 1318.5], // dreamy cosmic shimmer
  ocean: [349.23, 440.0, 523.25, 698.46], // breezy aqua harp
  lantern: [523.25, 587.33, 659.25, 783.99, 1046.5], // warm festive pentatonic
};

export function playThemeChime(theme: ThemeId, enabled: boolean): void {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = THEME_CHORDS[theme];
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = theme === 'snow' || theme === 'midnight' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.065);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.065 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.065 + 0.55);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.065);
      osc.stop(now + idx * 0.065 + 0.6);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // ignore audio restrictions
  }
}
