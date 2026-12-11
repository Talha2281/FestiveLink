import type { MusicTrackId } from '../types';

interface NoteStep {
  freq: number;
  durationSec: number;
}

const MELODIES: Record<Exclude<MusicTrackId, 'none'>, NoteStep[]> = {
  'silent-night': [
    { freq: 392.0, durationSec: 0.55 },
    { freq: 440.0, durationSec: 0.25 },
    { freq: 392.0, durationSec: 0.45 },
    { freq: 329.63, durationSec: 0.9 },
    { freq: 392.0, durationSec: 0.55 },
    { freq: 440.0, durationSec: 0.25 },
    { freq: 392.0, durationSec: 0.45 },
    { freq: 329.63, durationSec: 0.9 },
    { freq: 587.33, durationSec: 0.65 },
    { freq: 587.33, durationSec: 0.35 },
    { freq: 493.88, durationSec: 0.9 },
    { freq: 523.25, durationSec: 0.65 },
    { freq: 523.25, durationSec: 0.35 },
    { freq: 392.0, durationSec: 0.9 },
  ],
  'jingle-chimes': [
    { freq: 659.25, durationSec: 0.3 },
    { freq: 659.25, durationSec: 0.3 },
    { freq: 659.25, durationSec: 0.6 },
    { freq: 659.25, durationSec: 0.3 },
    { freq: 659.25, durationSec: 0.3 },
    { freq: 659.25, durationSec: 0.6 },
    { freq: 659.25, durationSec: 0.3 },
    { freq: 783.99, durationSec: 0.3 },
    { freq: 523.25, durationSec: 0.45 },
    { freq: 587.33, durationSec: 0.25 },
    { freq: 659.25, durationSec: 0.9 },
  ],
  'winter-waltz': [
    { freq: 523.25, durationSec: 0.45 },
    { freq: 659.25, durationSec: 0.45 },
    { freq: 783.99, durationSec: 0.45 },
    { freq: 698.46, durationSec: 0.45 },
    { freq: 659.25, durationSec: 0.45 },
    { freq: 587.33, durationSec: 0.45 },
    { freq: 523.25, durationSec: 0.9 },
    { freq: 493.88, durationSec: 0.45 },
    { freq: 587.33, durationSec: 0.9 },
  ],
  'happy-birthday': [
    { freq: 392.0, durationSec: 0.32 },
    { freq: 392.0, durationSec: 0.22 },
    { freq: 440.0, durationSec: 0.5 },
    { freq: 392.0, durationSec: 0.5 },
    { freq: 523.25, durationSec: 0.5 },
    { freq: 493.88, durationSec: 0.9 },
    { freq: 392.0, durationSec: 0.32 },
    { freq: 392.0, durationSec: 0.22 },
    { freq: 440.0, durationSec: 0.5 },
    { freq: 392.0, durationSec: 0.5 },
    { freq: 587.33, durationSec: 0.5 },
    { freq: 523.25, durationSec: 0.9 },
  ],
  'bridal-chimes': [
    { freq: 523.25, durationSec: 0.6 },
    { freq: 659.25, durationSec: 0.45 },
    { freq: 783.99, durationSec: 0.7 },
    { freq: 659.25, durationSec: 0.45 },
    { freq: 698.46, durationSec: 0.5 },
    { freq: 880.0, durationSec: 0.55 },
    { freq: 783.99, durationSec: 0.95 },
  ],
  'romantic-serenade': [
    { freq: 440.0, durationSec: 0.55 },
    { freq: 523.25, durationSec: 0.45 },
    { freq: 659.25, durationSec: 0.65 },
    { freq: 587.33, durationSec: 0.45 },
    { freq: 523.25, durationSec: 0.55 },
    { freq: 493.88, durationSec: 0.45 },
    { freq: 440.0, durationSec: 0.95 },
  ],
  'eid-oud-chimes': [
    { freq: 440.0, durationSec: 0.5 },
    { freq: 466.16, durationSec: 0.35 },
    { freq: 554.37, durationSec: 0.55 },
    { freq: 587.33, durationSec: 0.55 },
    { freq: 554.37, durationSec: 0.4 },
    { freq: 466.16, durationSec: 0.4 },
    { freq: 440.0, durationSec: 0.85 },
  ],
};

export class HolidayMusicPlayer {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private stepIdx = 0;
  private isPlaying = false;
  private track: MusicTrackId = 'silent-night';

  public start(track: MusicTrackId): void {
    if (track === 'none') return;
    this.stop();
    this.track = track;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.isPlaying = true;
    this.stepIdx = 0;
    this.scheduleNext();
  }

  private scheduleNext(): void {
    if (!this.isPlaying || !this.ctx || this.track === 'none') return;
    const notes = MELODIES[this.track];
    const note = notes[this.stepIdx % notes.length];
    this.stepIdx += 1;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const harmonic = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(note.freq, now);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(note.freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + note.durationSec * 0.92);

    const harmonicGain = this.ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.015, now);

    osc.connect(gain);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + note.durationSec);
    harmonic.stop(now + note.durationSec);

    this.timer = window.setTimeout(() => {
      this.scheduleNext();
    }, note.durationSec * 1000);
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
  }
}

export const MUSIC_TRACK_LABELS: Record<MusicTrackId, string> = {
  none: 'No Music',
  'silent-night': 'Silent Night Chimes',
  'jingle-chimes': 'Jingle Music Box',
  'winter-waltz': 'Winter Waltz',
  'happy-birthday': 'Birthday Music Box',
  'bridal-chimes': 'Wedding Processional Chimes',
  'romantic-serenade': 'Romantic Harp Chimes',
  'eid-oud-chimes': 'Crescent Night Chimes',
};
