/**
 * Pure Web Audio API poolroom soundscape (0 KB external assets).
 * Starts strictly muted and initializes AudioContext only on user gesture.
 */
export class PoolAmbientAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private convolver: ConvolverNode | null = null;
  private enabled = false;
  private suspendTimer: number | null = null;
  private readonly handleVisibility: () => void;

  constructor() {
    this.handleVisibility = () => {
      if (!this.ctx) return;
      if (document.hidden) {
        void this.ctx.suspend();
      } else if (this.enabled) {
        void this.ctx.resume();
      }
    };
    document.addEventListener('visibilitychange', this.handleVisibility);
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public async toggle(): Promise<boolean> {
    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }

    if (!this.ctx) {
      const ok = this.initGraph();
      if (!ok) return false;
    }

    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return false;

    const now = ctx.currentTime;
    if (!this.enabled) {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0.36, now + 0.5);
      this.enabled = true;
    } else {
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(0.0001, now + 0.45);
      this.enabled = false;
      this.suspendTimer = window.setTimeout(() => {
        if (!this.enabled && this.ctx && this.ctx.state === 'running') {
          void this.ctx.suspend();
        }
      }, 500);
    }

    return this.enabled;
  }

  /**
   * Delicate Minnaert water-droplet ping routed through the tiled-hall reverb.
   */
  public playRipple(worldX = 0): void {
    if (!this.enabled || !this.ctx || !this.masterGain || !this.convolver) return;
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const baseFreq = 390 + Math.random() * 140;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.92, now + 0.085);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.095, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);

    const panValue = Math.max(-0.75, Math.min(0.75, worldX / 3.2));
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(panValue, now);
      osc.connect(env);
      env.connect(panner);
      panner.connect(this.masterGain);
      panner.connect(this.convolver);
    } else {
      osc.connect(env);
      env.connect(this.masterGain);
      env.connect(this.convolver);
    }

    osc.start(now);
    osc.stop(now + 0.22);
  }

  private initGraph(): boolean {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return false;

    try {
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);
      this.masterGain = master;

      // Procedural tiled-hall impulse response (2.4s warm ceramic reverb)
      const convolver = ctx.createConvolver();
      convolver.buffer = this.createHallImpulse(ctx, 2.4, 2.9);
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.34;
      convolver.connect(wetGain);
      wetGain.connect(master);
      this.convolver = convolver;

      // 1. Soft filtered pink-noise pool water bed
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = this.createPinkNoiseBuffer(ctx, 3.0);
      noiseSource.loop = true;

      const waterFilter = ctx.createBiquadFilter();
      waterFilter.type = 'bandpass';
      waterFilter.frequency.value = 340;
      waterFilter.Q.value = 0.65;

      // Slow breathing LFO on water filter cutoff
      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.11;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 65;
      lfo.connect(lfoGain);
      lfoGain.connect(waterFilter.frequency);
      lfo.start();

      const waterGain = ctx.createGain();
      waterGain.gain.value = 0.16;

      noiseSource.connect(waterFilter);
      waterFilter.connect(waterGain);
      waterGain.connect(master);
      waterGain.connect(convolver);
      noiseSource.start();

      // 2. Quiet enclosed natatorium room resonance (pure fifth harmonic bed)
      const humFilter = ctx.createBiquadFilter();
      humFilter.type = 'lowpass';
      humFilter.frequency.value = 240;

      const humGain = ctx.createGain();
      humGain.gain.value = 0.022;
      humFilter.connect(humGain);
      humGain.connect(master);
      humGain.connect(convolver);

      const oscA = ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.value = 110;
      oscA.connect(humFilter);
      oscA.start();

      const oscB = ctx.createOscillator();
      oscB.type = 'sine';
      oscB.frequency.value = 164.81;
      oscB.connect(humFilter);
      oscB.start();

      return true;
    } catch {
      this.ctx = null;
      return false;
    }
  }

  private createPinkNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  private createHallImpulse(ctx: AudioContext, durationSec: number, decayPower: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decayPower);
        const white = (Math.random() * 2 - 1) * env;
        // One-pole lowpass softens high-frequency ceramic reflections
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp;
      }
    }
    return buffer;
  }

  public dispose(): void {
    document.removeEventListener('visibilitychange', this.handleVisibility);
    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
