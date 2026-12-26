/**
 * Web Audio API synthesizer for Compass Abacus.
 * Generates crisp nautical UI chimes, wooden/brass clicks, and soft ocean ambience
 * without requiring external sound files.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.sfxEnabled = true;
    this.ambientEnabled = true;
    this._ambientNodes = null;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock() {
    this._ensureContext();
    if (this.ambientEnabled && this.sfxEnabled) {
      this.startAmbient();
    }
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = Boolean(enabled);
    if (!this.sfxEnabled) {
      this.stopAmbient();
    } else if (this.ambientEnabled) {
      this.startAmbient();
    }
  }

  setAmbientEnabled(enabled) {
    this.ambientEnabled = Boolean(enabled);
    if (this.ambientEnabled && this.sfxEnabled) {
      this.startAmbient();
    } else {
      this.stopAmbient();
    }
  }

  /**
   * Soft brass tick for button hover / bead highlight.
   */
  playHover() {
    if (!this.sfxEnabled) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.035, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /**
   * Crisp nautical brass chime for menu clicks & selections.
   */
  playClick() {
    if (!this.sfxEnabled) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(523.25, now); // C5
    osc.frequency.exponentialRampToValueAtTime(392, now + 0.09);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1046.5, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.15);
    osc2.stop(now + 0.15);
  }

  /**
   * Gentle filtered ocean surf ambience.
   */
  startAmbient() {
    if (!this.sfxEnabled || !this.ambientEnabled || this._ambientNodes) return;
    const ctx = this._ensureContext();
    if (!ctx) return;

    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    filter.Q.value = 0.7;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.value = 0.12;
    lfoGain.gain.value = 95;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(0.025, ctx.currentTime + 1.2);

    noise.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    noise.start();
    lfo.start();

    this._ambientNodes = { noise, lfo, masterGain };
  }

  stopAmbient() {
    if (!this._ambientNodes || !this.ctx) return;
    const { noise, lfo, masterGain } = this._ambientNodes;
    const now = this.ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(masterGain.gain.value, now);
    masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.25);

    setTimeout(() => {
      try {
        noise.stop();
        lfo.stop();
      } catch {
        // Ignore already stopped
      }
    }, 300);

    this._ambientNodes = null;
  }
}
