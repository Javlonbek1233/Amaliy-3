// Realtime Web Audio API Cozy Ambient Sound Synthesizer
// Generates:
// 1. Warm espresso/steam hum (filtered brownian noise)
// 2. Relaxing rain on skylight (bandpassed white noise cracklets)
// 3. Cozy lounge chimes (soft sine-wave resonant bells at slow intervals)

class CoffeeAmbience {
  private ctx: AudioContext | null = null;
  private masterVolume: GainNode | null = null;
  private steamGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private bellGain: GainNode | null = null;
  private streamNodes: AudioNode[] = [];
  private bellInterval: any = null;
  private isRunning: boolean = false;

  public init() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    this.ctx = new AudioContextClass();
    
    // Safety check check
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    this.masterVolume = this.ctx.createGain();
    this.masterVolume.gain.setValueAtTime(0.4, this.ctx.currentTime);
    this.masterVolume.connect(this.ctx.destination);

    // 1. Sound of boiling/steaming espresso machine (Filtered Brownian noise)
    this.setupSteamSound();

    // 2. Gentle rain on window glass
    this.setupRainSound();

    // 3. Ambient bell synthesizers
    this.setupChimeSequencer();
  }

  private createBrownianNoiseBuffer(): AudioBuffer {
    const bufferSize = 2 * this.ctx!.sampleRate;
    const noiseBuffer = this.ctx!.createBuffer(1, bufferSize, this.ctx!.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + (0.02 * white)) / 1.02;
      lastOut = output[i];
      output[i] *= 4.5; // Gain multiplier
    }
    return noiseBuffer;
  }

  private createWhiteNoiseBuffer(): AudioBuffer {
    const bufferSize = this.ctx!.sampleRate;
    const noiseBuffer = this.ctx!.createBuffer(1, bufferSize, this.ctx!.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  private setupSteamSound() {
    if (!this.ctx || !this.masterVolume) return;

    const noiseBuffer = this.createBrownianNoiseBuffer();
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(320, this.ctx.currentTime); // Deep warm boiling hum

    this.steamGain = this.ctx.createGain();
    this.steamGain.gain.setValueAtTime(0.3, this.ctx.currentTime);

    noiseSource.connect(lowpass);
    lowpass.connect(this.steamGain);
    this.steamGain.connect(this.masterVolume);

    noiseSource.start();
    this.streamNodes.push(noiseSource);
  }

  private setupRainSound() {
    if (!this.ctx || !this.masterVolume) return;

    const noiseBuffer = this.createWhiteNoiseBuffer();
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1000, this.ctx.currentTime);
    bandpass.Q.setValueAtTime(2.0, this.ctx.currentTime); // Rain pitter patter spectrum

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.setValueAtTime(0.12, this.ctx.currentTime);

    noiseSource.connect(bandpass);
    bandpass.connect(this.rainGain);
    this.rainGain.connect(this.masterVolume);

    noiseSource.start();
    this.streamNodes.push(noiseSource);
  }

  private setupChimeSequencer() {
    if (!this.ctx || !this.masterVolume) return;

    this.bellGain = this.ctx.createGain();
    this.bellGain.gain.setValueAtTime(0.06, this.ctx.currentTime);
    this.bellGain.connect(this.masterVolume);

    const playBell = () => {
      if (!this.ctx || !this.bellGain || !this.isRunning) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const oscCosyHarmonic = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();

      // Soft cozy pentatonic bell chords: C, D, E, G, A
      const notes = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99];
      const randomNote = notes[Math.floor(Math.random() * notes.length)];

      osc.type = 'sine';
      osc.frequency.setValueAtTime(randomNote, now);

      oscCosyHarmonic.type = 'sine';
      oscCosyHarmonic.frequency.setValueAtTime(randomNote * 1.5, now); // Beautiful fifth overtone

      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(0.4, now + 0.1); // Slow strike
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 6.0); // Extreme long release

      osc.connect(gainNode);
      oscCosyHarmonic.connect(gainNode);
      gainNode.connect(this.bellGain);

      osc.start();
      oscCosyHarmonic.start();

      osc.stop(now + 6.5);
      oscCosyHarmonic.stop(now + 6.5);
    };

    // Stagger bell interval
    const triggerNext = () => {
      playBell();
      const nextDelay = 4000 + Math.random() * 8000; // 4 to 12 seconds
      this.bellInterval = setTimeout(triggerNext, nextDelay);
    };

    this.bellInterval = setTimeout(triggerNext, 3000);
  }

  public setVolume(volume: number) {
    if (!this.ctx || !this.masterVolume) return;
    this.masterVolume.gain.setValueAtTime(volume, this.ctx.currentTime);
  }

  public setMix(steam: number, rain: number, bells: number) {
    if (!this.ctx) return;
    if (this.steamGain) this.steamGain.gain.setValueAtTime(steam, this.ctx.currentTime);
    if (this.rainGain) this.rainGain.gain.setValueAtTime(rain, this.ctx.currentTime);
    if (this.bellGain) this.bellGain.gain.setValueAtTime(bells, this.ctx.currentTime);
  }

  public start() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.isRunning = true;
  }

  public stop() {
    this.isRunning = false;
    if (this.bellInterval) {
      clearTimeout(this.bellInterval);
      this.bellInterval = null;
    }
  }

  public destroy() {
    this.stop();
    this.streamNodes.forEach(node => {
      try {
        (node as any).stop();
      } catch (e) {}
    });
    this.streamNodes = [];
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }
}

export const soundManager = new CoffeeAmbience();
export default soundManager;
