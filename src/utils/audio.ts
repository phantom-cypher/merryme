import type { MelodyId } from '../types/greeting';

interface NoteStep {
  freq: number;
  dur: number;
  delay: number;
}

// Frequencies in Hz
const N = {
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
  B5: 987.77,
  C6: 1046.5,
};

const MELODY_SEQUENCES: Record<Exclude<MelodyId, 'none'>, NoteStep[]> = {
  jingle: [
    { freq: N.E5, dur: 0.22, delay: 0.0 },
    { freq: N.E5, dur: 0.22, delay: 0.24 },
    { freq: N.E5, dur: 0.42, delay: 0.48 },
    { freq: N.E5, dur: 0.22, delay: 0.96 },
    { freq: N.E5, dur: 0.22, delay: 1.2 },
    { freq: N.E5, dur: 0.42, delay: 1.44 },
    { freq: N.E5, dur: 0.22, delay: 1.92 },
    { freq: N.G5, dur: 0.22, delay: 2.16 },
    { freq: N.C5, dur: 0.28, delay: 2.4 },
    { freq: N.D5, dur: 0.2, delay: 2.72 },
    { freq: N.E5, dur: 0.75, delay: 2.94 },
  ],
  celebration: [
    { freq: N.C5, dur: 0.18, delay: 0.0 },
    { freq: N.E5, dur: 0.18, delay: 0.18 },
    { freq: N.G5, dur: 0.18, delay: 0.36 },
    { freq: N.C6, dur: 0.4, delay: 0.56 },
    { freq: N.A5, dur: 0.22, delay: 1.0 },
    { freq: N.G5, dur: 0.22, delay: 1.24 },
    { freq: N.E5, dur: 0.2, delay: 1.5 },
    { freq: N.G5, dur: 0.24, delay: 1.72 },
    { freq: N.C6, dur: 0.7, delay: 2.0 },
  ],
  nocturne: [
    { freq: N.G4, dur: 0.45, delay: 0.0 },
    { freq: N.B4, dur: 0.45, delay: 0.42 },
    { freq: N.D5, dur: 0.5, delay: 0.84 },
    { freq: N.G5, dur: 0.65, delay: 1.32 },
    { freq: N.F5, dur: 0.45, delay: 1.96 },
    { freq: N.E5, dur: 0.55, delay: 2.42 },
    { freq: N.D5, dur: 0.85, delay: 2.98 },
  ],
  lullaby: [
    { freq: N.E5, dur: 0.35, delay: 0.0 },
    { freq: N.G5, dur: 0.35, delay: 0.36 },
    { freq: N.A5, dur: 0.55, delay: 0.74 },
    { freq: N.G5, dur: 0.4, delay: 1.32 },
    { freq: N.E5, dur: 0.35, delay: 1.76 },
    { freq: N.D5, dur: 0.35, delay: 2.14 },
    { freq: N.C5, dur: 0.8, delay: 2.52 },
  ],
};

class GreetingAudioPlayer {
  private ctx: AudioContext | null = null;
  private activeNodes: OscillatorNode[] = [];
  private stopTimer: number | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) this.stop();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public stop(): void {
    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
    for (const osc of this.activeNodes) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already stopped oscillators
      }
    }
    this.activeNodes = [];
  }

  public play(melody: MelodyId, onEnded?: () => void, loop = false): boolean {
    if (this.muted || melody === 'none' || typeof window === 'undefined') {
      onEnded?.();
      return false;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      onEnded?.();
      return false;
    }

    this.stop();

    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const notes = MELODY_SEQUENCES[melody];
    const startAt = this.ctx.currentTime + 0.05;
    let maxEnd = 0;

    for (const note of notes) {
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const overtoneGain = this.ctx.createGain();

      // Bell/music-box timbre: sine fundamental + soft 2nd harmonic
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.freq, startAt + note.delay);

      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(note.freq * 2, startAt + note.delay);

      const noteStart = startAt + note.delay;
      const noteEnd = noteStart + note.dur + 0.45;
      maxEnd = Math.max(maxEnd, note.delay + note.dur + 0.5);

      gain.gain.setValueAtTime(0.0001, noteStart);
      gain.gain.exponentialRampToValueAtTime(0.09, noteStart + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteEnd);

      overtoneGain.gain.setValueAtTime(0.0001, noteStart);
      overtoneGain.gain.exponentialRampToValueAtTime(0.02, noteStart + 0.015);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, noteStart + note.dur * 0.7);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(noteStart);
      osc.stop(noteEnd + 0.02);
      overtone.start(noteStart);
      overtone.stop(noteEnd + 0.02);

      this.activeNodes.push(osc, overtone);
    }

    this.stopTimer = window.setTimeout(() => {
      this.activeNodes = [];
      if (loop && !this.muted) {
        this.play(melody, onEnded, true);
      } else {
        onEnded?.();
      }
    }, Math.ceil((maxEnd + (loop ? 1.2 : 0)) * 1000));

    return true;
  }
}

export const greetingAudio = new GreetingAudioPlayer();
