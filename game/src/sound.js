// Kebun Mentari — every sound is synthesized with WebAudio: short beeps and
// little arpeggios per action. No audio files, no network.
export function createSound() {
  const sound = {
    ctx: null,
    muted: false,
    ensure() {
      if (!this.ctx) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          this.ctx = new AC();
        } catch {
          this.ctx = null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
      if (this.muted) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const t0 = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    play(name) {
      if (this.muted) return;
      switch (name) {
        case 'plant':   this.tone(520, 0.09, 'triangle'); break;
        case 'water':   this.tone(880, 0.07, 'sine'); this.tone(660, 0.1, 'sine', 0.1, 0.07); break;
        case 'harvest': this.tone(660, 0.08, 'triangle'); this.tone(880, 0.12, 'triangle', 0.12, 0.08); break;
        case 'buy':     this.tone(740, 0.06, 'square', 0.06); this.tone(990, 0.09, 'square', 0.06, 0.06); break;
        case 'sell':    this.tone(523, 0.08, 'triangle'); this.tone(659, 0.08, 'triangle', 0.12, 0.08); this.tone(784, 0.14, 'triangle', 0.12, 0.16); break;
        case 'snail':   this.tone(220, 0.16, 'sawtooth', 0.07); break;
        case 'hoe':     this.tone(180, 0.12, 'sawtooth', 0.08); break;
        case 'refill':  this.tone(440, 0.07, 'sine'); this.tone(554, 0.07, 'sine', 0.1, 0.07); this.tone(659, 0.1, 'sine', 0.1, 0.14); break;
        case 'day':     this.tone(392, 0.1, 'triangle'); this.tone(523, 0.14, 'triangle', 0.12, 0.1); break;
        case 'error':   this.tone(160, 0.14, 'square', 0.06); break;
        case 'festival': this.tone(523, 0.1, 'triangle'); this.tone(659, 0.1, 'triangle', 0.12, 0.1); this.tone(784, 0.1, 'triangle', 0.12, 0.2); this.tone(1047, 0.2, 'triangle', 0.12, 0.3); break;
        case 'start':   this.tone(523, 0.1, 'triangle'); this.tone(659, 0.1, 'triangle', 0.12, 0.1); this.tone(784, 0.16, 'triangle', 0.12, 0.2); break;
        default:        this.tone(440, 0.06, 'sine');
      }
    },
    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    },
  };
  return sound;
}
