import type { WeaponId } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this.noiseBuffer) {
      const bufferSize = this.ctx.sampleRate * 0.6;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public playChug(intensity: number) {
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(220 + intensity * 180, now);
    filter.Q.setValueAtTime(1.6, now);

    const gain = ctx.createGain();
    const vol = Math.min(0.11, 0.03 + intensity * 0.06);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.14);
  }

  public playSteamWhistleBlast() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Classic British E2 twin-chime brass whistle (two harmonious tones)
    const freqs = [587.33, 739.99];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f * 0.96, now);
      osc.frequency.linearRampToValueAtTime(f, now + 0.06);
      osc.frequency.setValueAtTime(f, now + 0.36);
      osc.frequency.linearRampToValueAtTime(f * 0.93, now + 0.55);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.11 : 0.08, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.6);
    });

    // Pressurized steam burst hiss
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(900, now);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.46);
    }
  }

  public playWeaponFire(weapon: WeaponId) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (weapon === 'pistol') {
      this.noiseBurst(ctx, now, 0.08, 1200, 'bandpass', 0.14);
      this.tonePunch(ctx, now, 260, 75, 0.07, 'triangle', 0.14);
    } else if (weapon === 'shotgun') {
      this.noiseBurst(ctx, now, 0.22, 620, 'lowpass', 0.26);
      this.tonePunch(ctx, now, 150, 38, 0.16, 'sawtooth', 0.2);
    } else if (weapon === 'smg') {
      this.noiseBurst(ctx, now, 0.055, 1650, 'bandpass', 0.1);
      this.tonePunch(ctx, now, 320, 110, 0.045, 'square', 0.08);
    } else if (weapon === 'rifle') {
      this.noiseBurst(ctx, now, 0.15, 2200, 'highpass', 0.16);
      this.tonePunch(ctx, now, 480, 90, 0.13, 'sawtooth', 0.16);
    } else if (weapon === 'launcher') {
      this.tonePunch(ctx, now, 190, 52, 0.22, 'sine', 0.24);
      this.noiseBurst(ctx, now, 0.16, 400, 'lowpass', 0.15);
    }
  }

  public playTurretShot(heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (heavy) {
      this.tonePunch(ctx, now, 180, 55, 0.14, 'sawtooth', 0.13);
      this.noiseBurst(ctx, now, 0.11, 700, 'lowpass', 0.12);
    } else {
      this.tonePunch(ctx, now, 380, 150, 0.04, 'square', 0.055);
      this.noiseBurst(ctx, now, 0.04, 1700, 'bandpass', 0.05);
    }
  }

  public playExplosion() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.noiseBurst(ctx, now, 0.36, 360, 'lowpass', 0.28);
    this.tonePunch(ctx, now, 110, 26, 0.32, 'sine', 0.25);
  }

  public playCoinPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.setValueAtTime(1320, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playHullHit() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tonePunch(ctx, now, 130, 42, 0.14, 'sawtooth', 0.16);
    this.noiseBurst(ctx, now, 0.08, 480, 'bandpass', 0.12);
  }

  public playRamCrush() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tonePunch(ctx, now, 95, 34, 0.12, 'triangle', 0.18);
    this.noiseBurst(ctx, now, 0.09, 550, 'lowpass', 0.16);
  }

  public playUpgrade() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  public playReload() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.tonePunch(ctx, now, 520, 320, 0.05, 'triangle', 0.08);
    this.tonePunch(ctx, now + 0.08, 440, 680, 0.06, 'triangle', 0.08);
  }

  private tonePunch(
    ctx: AudioContext,
    start: number,
    startFreq: number,
    endFreq: number,
    dur: number,
    type: OscillatorType,
    vol: number
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + dur);
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.01);
  }

  private noiseBurst(
    ctx: AudioContext,
    start: number,
    dur: number,
    freq: number,
    filterType: BiquadFilterType,
    vol: number
  ) {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, start);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(start);
    src.stop(start + dur + 0.01);
  }
}

export const soundEngine = new SoundEngine();
