/**
 * Zero-dependency Web Audio API Sound Synthesizer for PULSO Originals
 * Crisp, subtle, authentic casino sound effects (chips, cards, pegs, wins, explosions)
 */

class CasinoSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(val: boolean) {
    this.muted = val;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    slideToFreq?: number,
    delay = 0
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideToFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideToFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore browser autoplay restrictions
    }
  }

  public chip() {
    this.playTone(1450, 0.06, 'triangle', 0.07, 1950);
    this.playTone(2200, 0.04, 'sine', 0.04, 1800, 0.02);
  }

  public card() {
    this.playTone(320, 0.07, 'triangle', 0.06, 680);
  }

  public tick(pitchBoost = 0) {
    this.playTone(720 + pitchBoost * 45, 0.035, 'sine', 0.05, 520);
  }

  public pegBounce(rowRatio = 0.5) {
    this.playTone(580 + rowRatio * 460, 0.055, 'sine', 0.045, 920 + rowRatio * 300);
  }

  public pump(step = 1) {
    this.playTone(180 + step * 28, 0.14, 'sine', 0.08, 340 + step * 35);
  }

  public hop() {
    this.playTone(340, 0.09, 'sine', 0.07, 620);
  }

  public pop() {
    this.playTone(180, 0.22, 'sawtooth', 0.12, 35);
    this.playTone(95, 0.28, 'square', 0.09, 28, 0.02);
  }

  public win() {
    this.playTone(523.25, 0.14, 'triangle', 0.08, undefined, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.08, undefined, 0.08);
    this.playTone(783.99, 0.22, 'triangle', 0.09, undefined, 0.16);
  }

  public bigWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.22, 'triangle', 0.09, undefined, i * 0.075);
    });
  }

  public loss() {
    this.playTone(260, 0.16, 'sawtooth', 0.06, 120);
  }
}

export const casinoSounds = new CasinoSoundEngine();
