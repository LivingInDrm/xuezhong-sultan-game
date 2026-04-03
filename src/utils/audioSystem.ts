/**
 * Audio System using Web Audio API
 * Ancient Chinese ink-wash game atmosphere: guqin, bamboo flute, gong
 */

type SoundEffect = 'dice' | 'success' | 'failure' | 'cardFlip' | 'gold' | 'eventStart' | 'urgency';

class AudioSystem {
  private audioContext: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmOscillators: OscillatorNode[] = [];
  private isMuted = false;
  private isPlaying = false;
  private volume = 0.4;
  private bgmVolume = 0.25;
  private bgmScheduled = false;
  private bgmStartTime = 0;

  private getContext(): AudioContext {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      this.masterGain = this.audioContext.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.audioContext.destination);

      this.bgmGain = this.audioContext.createGain();
      this.bgmGain.gain.value = this.bgmVolume;
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.audioContext.createGain();
      this.sfxGain.gain.value = 0.8;
      this.sfxGain.connect(this.masterGain);
    }
    return this.audioContext;
  }

  private createEnvelope(gainNode: GainNode, ctx: AudioContext, attack: number, decay: number, sustain: number, release: number, duration: number) {
    const now = ctx.currentTime;
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(1, now + attack);
    gainNode.gain.linearRampToValueAtTime(sustain, now + attack + decay);
    gainNode.gain.setValueAtTime(sustain, now + duration - release);
    gainNode.gain.linearRampToValueAtTime(0, now + duration);
  }

  // Ancient Chinese guqin-like pentatonic BGM
  startBGM() {
    if (this.bgmScheduled || this.isMuted) return;
    this.bgmScheduled = true;
    const ctx = this.getContext();
    if (ctx.state === 'suspended') ctx.resume();
    this.isPlaying = true;
    this.scheduleBGMLoop(ctx);
  }

  private scheduleBGMLoop(ctx: AudioContext) {
    if (!this.bgmGain || this.isMuted) return;

    // C pentatonic scale: C, D, E, G, A
    const pentatonic = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
    
    // A gentle, meditative sequence
    const melody = [
      { note: 4, dur: 1.2, vol: 0.3 },
      { note: 2, dur: 0.8, vol: 0.2 },
      { note: 0, dur: 1.5, vol: 0.25 },
      { note: 5, dur: 0.8, vol: 0.2 },
      { note: 3, dur: 1.2, vol: 0.3 },
      { note: 1, dur: 0.6, vol: 0.15 },
      { note: 4, dur: 1.0, vol: 0.25 },
      { note: 6, dur: 1.5, vol: 0.2 },
      { note: 5, dur: 0.8, vol: 0.15 },
      { note: 3, dur: 1.2, vol: 0.25 },
      { note: 4, dur: 0.6, vol: 0.2 },
      { note: 2, dur: 2.0, vol: 0.3 },
    ];

    const totalDuration = melody.reduce((sum, n) => sum + n.dur, 0);
    const startTime = this.bgmStartTime === 0 ? ctx.currentTime + 0.1 : this.bgmStartTime;
    this.bgmStartTime = startTime + totalDuration + 4.0; // gap before loop

    let offset = startTime;
    melody.forEach(({ note, dur, vol }) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.connect(gainNode);
      gainNode.connect(this.bgmGain!);
      
      // Guqin-like tone: mix of sine and triangle
      osc.type = 'triangle';
      osc.frequency.value = pentatonic[note];

      gainNode.gain.setValueAtTime(0, offset);
      gainNode.gain.linearRampToValueAtTime(vol, offset + 0.05);
      gainNode.gain.exponentialRampToValueAtTime(vol * 0.3, offset + dur * 0.3);
      gainNode.gain.exponentialRampToValueAtTime(0.001, offset + dur - 0.05);

      osc.start(offset);
      osc.stop(offset + dur);
      this.bgmOscillators.push(osc);
      offset += dur;
    });

    // Schedule next loop
    const loopTimeout = (totalDuration + 4.0) * 1000;
    setTimeout(() => {
      if (this.isPlaying && !this.isMuted) {
        this.scheduleBGMLoop(ctx);
      }
    }, loopTimeout);
  }

  stopBGM() {
    this.isPlaying = false;
    this.bgmScheduled = false;
    this.bgmStartTime = 0;
    this.bgmOscillators.forEach(osc => {
      try { osc.stop(); } catch (_) { /* already stopped */ }
    });
    this.bgmOscillators = [];
  }

  playSFX(effect: SoundEffect) {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (ctx.state === 'suspended') ctx.resume();

    switch (effect) {
      case 'dice': this.playDiceSound(ctx); break;
      case 'success': this.playSuccessSound(ctx); break;
      case 'failure': this.playFailureSound(ctx); break;
      case 'cardFlip': this.playCardFlipSound(ctx); break;
      case 'gold': this.playGoldSound(ctx); break;
      case 'eventStart': this.playEventStartSound(ctx); break;
      case 'urgency': this.playUrgencySound(ctx); break;
    }
  }

  private playDiceSound(ctx: AudioContext) {
    // Multiple short percussive clicks
    [0, 0.06, 0.12, 0.18].forEach((delay, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.sfxGain!);

      const freq = 200 + Math.random() * 300;
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.3, ctx.currentTime + delay + 0.08);

      gain.gain.setValueAtTime(0.3 - i * 0.05, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.1);

      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.12);
    });
  }

  private playSuccessSound(ctx: AudioContext) {
    // Ascending pentatonic: C-E-G-C
    const notes = [261.63, 329.63, 392.00, 523.25];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.type = 'sine';
      osc.frequency.value = freq;

      const start = ctx.currentTime + i * 0.12;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.4, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.5);

      osc.start(start);
      osc.stop(start + 0.55);
    });
  }

  private playFailureSound(ctx: AudioContext) {
    // Descending dissonant
    const notes = [440, 392, 349.23, 293.66];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.type = 'sawtooth';
      osc.frequency.value = freq;

      const start = ctx.currentTime + i * 0.1;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.25, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);

      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  private playCardFlipSound(ctx: AudioContext) {
    // Paper whoosh
    const bufferSize = ctx.sampleRate * 0.15;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    source.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.value = 3000;
    filter.Q.value = 0.5;

    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain!);

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);

    source.start(ctx.currentTime);
  }

  private playGoldSound(ctx: AudioContext) {
    // Coin clink
    const freqs = [1047, 1318.5];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.07);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.7, ctx.currentTime + i * 0.07 + 0.3);

      gain.gain.setValueAtTime(0.35, ctx.currentTime + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.07 + 0.4);

      osc.start(ctx.currentTime + i * 0.07);
      osc.stop(ctx.currentTime + i * 0.07 + 0.45);
    });
  }

  private playEventStartSound(ctx: AudioContext) {
    // Gong-like resonant strike
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(this.sfxGain!);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.8);

    this.createEnvelope(gain, ctx, 0.01, 0.05, 0.6, 0.5, 1.0);
    gain.gain.setValueAtTime(0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 1.3);
  }

  private playUrgencySound(ctx: AudioContext) {
    // Fast pulse for urgency
    [0, 0.15, 0.30].forEach(delay => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(this.sfxGain!);

      osc.type = 'square';
      osc.frequency.value = 880;

      gain.gain.setValueAtTime(0.2, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.12);

      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + 0.15);
    });
  }

  setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain) {
      this.masterGain.gain.value = muted ? 0 : this.volume;
    }
    if (muted) {
      this.stopBGM();
    } else {
      this.bgmStartTime = 0;
      this.startBGM();
    }
  }

  setVolume(vol: number) {
    this.volume = vol;
    if (this.masterGain) {
      this.masterGain.gain.value = this.isMuted ? 0 : vol;
    }
  }

  setBGMVolume(vol: number) {
    this.bgmVolume = vol;
    if (this.bgmGain) {
      this.bgmGain.gain.value = vol;
    }
  }

  getIsMuted() { return this.isMuted; }
  getVolume() { return this.volume; }
  getBGMVolume() { return this.bgmVolume; }
  getIsPlaying() { return this.isPlaying; }
}

export const audioSystem = new AudioSystem();
export type { SoundEffect };
