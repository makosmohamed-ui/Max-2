// Lightweight Web Audio API synthesizer for subtle industrial panel sound effects.
// Zero external audio assets; safely unlocks on the first user gesture.

class IndustrialAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private noiseBuf: AudioBuffer | null = null;
  private buzzerTimer: number | null = null;
  private buzzerActive = false;
  private lastRelayAt = 0;

  // Continuous induction motor + VFD inverter hum state
  private motorMasterGain: GainNode | null = null;
  private motorOscMain: OscillatorNode | null = null;
  private motorOscSub: OscillatorNode | null = null;
  private motorOscVfd: OscillatorNode | null = null;
  private motorVfdGain: GainNode | null = null;
  private motorFilter: BiquadFilterNode | null = null;
  private motorFanSource: AudioBufferSourceNode | null = null;
  private motorFanFilter: BiquadFilterNode | null = null;
  private motorFanGain: GainNode | null = null;
  private motorActive = false;

  setEnabled(on: boolean): void {
    this.enabled = on;
    if (!on) {
      this.stopBuzzer();
      this.stopMotor();
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  unlock(): void {
    if (!this.enabled) return;
    try {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
    } catch {
      // Ignore audio errors in restricted environments
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    return this.ctx;
  }

  private getReadyContext(): AudioContext | null {
    if (!this.enabled) return null;
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
      return null;
    }
    return ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuf && this.noiseBuf.sampleRate === ctx.sampleRate) {
      return this.noiseBuf;
    }
    const len = Math.floor(ctx.sampleRate * 0.5);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuf = buf;
    return buf;
  }

  private playFilteredNoise(
    ctx: AudioContext,
    startTime: number,
    duration: number,
    freq: number,
    q: number,
    gainPeak: number,
  ): void {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, startTime);
    filter.Q.setValueAtTime(q, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(gainPeak, startTime + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(startTime);
    src.stop(startTime + duration + 0.01);
  }

  private ensureMotorNodes(ctx: AudioContext): void {
    if (this.motorMasterGain) return;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);

    // Main stator hum (sawtooth smoothed by lowpass for warm mechanical gearbox rumble)
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(220, ctx.currentTime);
    lp.Q.setValueAtTime(1.4, ctx.currentTime);

    const oscMain = ctx.createOscillator();
    oscMain.type = 'sawtooth';
    oscMain.frequency.setValueAtTime(60, ctx.currentTime);
    const mainGain = ctx.createGain();
    mainGain.gain.setValueAtTime(0.45, ctx.currentTime);
    oscMain.connect(mainGain);
    mainGain.connect(lp);

    // Sub-harmonic body (gearbox + frame resonance)
    const oscSub = ctx.createOscillator();
    oscSub.type = 'triangle';
    oscSub.frequency.setValueAtTime(30, ctx.currentTime);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.55, ctx.currentTime);
    oscSub.connect(subGain);
    subGain.connect(lp);

    // Subtle VFD inverter carrier hum
    const oscVfd = ctx.createOscillator();
    oscVfd.type = 'sine';
    oscVfd.frequency.setValueAtTime(420, ctx.currentTime);
    const vfdGain = ctx.createGain();
    vfdGain.gain.setValueAtTime(0.08, ctx.currentTime);
    oscVfd.connect(vfdGain);
    vfdGain.connect(master);

    // Soft cooling fan air swoosh
    const fanSrc = ctx.createBufferSource();
    fanSrc.buffer = this.getNoiseBuffer(ctx);
    fanSrc.loop = true;
    const fanFilter = ctx.createBiquadFilter();
    fanFilter.type = 'bandpass';
    fanFilter.frequency.setValueAtTime(420, ctx.currentTime);
    fanFilter.Q.setValueAtTime(0.9, ctx.currentTime);
    const fanGain = ctx.createGain();
    fanGain.gain.setValueAtTime(0.18, ctx.currentTime);
    fanSrc.connect(fanFilter);
    fanFilter.connect(fanGain);
    fanGain.connect(master);

    lp.connect(master);
    master.connect(ctx.destination);

    oscMain.start();
    oscSub.start();
    oscVfd.start();
    fanSrc.start();

    this.motorMasterGain = master;
    this.motorOscMain = oscMain;
    this.motorOscSub = oscSub;
    this.motorOscVfd = oscVfd;
    this.motorVfdGain = vfdGain;
    this.motorFilter = lp;
    this.motorFanSource = fanSrc;
    this.motorFanFilter = fanFilter;
    this.motorFanGain = fanGain;
  }

  // Smoothly tracks motor frequency (Hz) to produce realistic 3-phase induction hum & fan swoosh
  setMotorHz(hz: number, paused = false, isVfd = true): void {
    try {
      const clamped = Math.max(0, Math.min(60, hz));
      if (!this.enabled || paused || clamped <= 0.3) {
        if (this.motorActive) this.stopMotor();
        return;
      }
      const ctx = this.getReadyContext();
      if (!ctx) return;

      this.ensureMotorNodes(ctx);
      if (
        !this.motorMasterGain ||
        !this.motorOscMain ||
        !this.motorOscSub ||
        !this.motorOscVfd ||
        !this.motorVfdGain ||
        !this.motorFilter ||
        !this.motorFanFilter ||
        !this.motorFanGain
      ) {
        return;
      }

      const now = ctx.currentTime;
      const ratio = clamped / 50; // 0..1.2
      // Direct 50Hz mains 4-pole induction motor (~100Hz magnetic hum + 50Hz rotor body + cooling fan);
      // VFD-driven motor tracks inverter frequency smoothly with subtle carrier whine.
      const baseFreq = isVfd ? 42 + clamped * 2.15 : 100;
      const targetGain = isVfd
        ? Math.min(0.068, 0.018 + ratio * 0.042)
        : 0.056;

      this.motorActive = true;
      this.motorOscMain.frequency.setTargetAtTime(baseFreq, now, 0.09);
      this.motorOscSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.09);
      this.motorOscVfd.frequency.setTargetAtTime(340 + clamped * 15, now, 0.1);
      this.motorVfdGain.gain.setTargetAtTime(isVfd ? 0.08 : 0.0001, now, 0.08);
      this.motorFilter.frequency.setTargetAtTime(isVfd ? 160 + ratio * 280 : 320, now, 0.1);
      this.motorFanFilter.frequency.setTargetAtTime(isVfd ? 280 + ratio * 460 : 620, now, 0.12);
      this.motorFanGain.gain.setTargetAtTime(isVfd ? 0.08 + ratio * 0.24 : 0.34, now, 0.12);
      this.motorMasterGain.gain.setTargetAtTime(targetGain, now, 0.11);
    } catch {
      // No-op
    }
  }

  stopMotor(): void {
    this.motorActive = false;
    try {
      if (this.ctx && this.motorMasterGain) {
        this.motorMasterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.07);
      }
    } catch {
      // No-op
    }
  }

  dispose(): void {
    this.stopBuzzer();
    this.stopMotor();
    try {
      this.motorOscMain?.stop();
      this.motorOscSub?.stop();
      this.motorOscVfd?.stop();
      this.motorFanSource?.stop();
    } catch {
      // Already stopped
    }
    this.motorMasterGain = null;
    this.motorOscMain = null;
    this.motorOscSub = null;
    this.motorOscVfd = null;
    this.motorVfdGain = null;
    this.motorFilter = null;
    this.motorFanSource = null;
    this.motorFanFilter = null;
    this.motorFanGain = null;
  }

  // Heavy industrial contactor K1 pull-in / drop-out clack
  playContactor(pullIn: boolean): void {
    try {
      const ctx = this.getReadyContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Solenoid iron-core thump
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      if (pullIn) {
        osc.frequency.setValueAtTime(145, t);
        osc.frequency.exponentialRampToValueAtTime(52, t + 0.065);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.24, t + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
      } else {
        osc.frequency.setValueAtTime(195, t);
        osc.frequency.exponentialRampToValueAtTime(80, t + 0.045);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.15, t + 0.003);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      }
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.095);

      // Metallic contact snap
      this.playFilteredNoise(ctx, t, pullIn ? 0.048 : 0.032, pullIn ? 1900 : 2500, 1.8, pullIn ? 0.16 : 0.1);
      if (pullIn) {
        // Tiny secondary bounce typical of AC/DC contactor armatures
        this.playFilteredNoise(ctx, t + 0.019, 0.025, 2900, 2.4, 0.065);
      }
    } catch {
      // No-op
    }
  }

  // Subtle relay tick (R1 / R2)
  playRelayClick(on: boolean): void {
    try {
      const now = performance.now();
      if (now - this.lastRelayAt < 75) return;
      this.lastRelayAt = now;
      const ctx = this.getReadyContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      this.playFilteredNoise(ctx, t, 0.022, on ? 3200 : 2600, 3.0, on ? 0.065 : 0.045);
    } catch {
      // No-op
    }
  }

  // Mushroom E-stop snap / twist-release
  playEstop(engaged: boolean): void {
    try {
      const ctx = this.getReadyContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(engaged ? 220 : 310, t);
      osc.frequency.exponentialRampToValueAtTime(engaged ? 68 : 130, t + 0.055);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(engaged ? 0.2 : 0.12, t + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.075);

      this.playFilteredNoise(ctx, t, 0.036, engaged ? 1400 : 2400, 2.0, engaged ? 0.17 : 0.09);
      if (engaged) {
        this.playFilteredNoise(ctx, t + 0.028, 0.02, 3400, 3.2, 0.09);
      }
    } catch {
      // No-op
    }
  }

  // Pull-cord safety switch mechanical latch
  playPullCord(engaged: boolean): void {
    try {
      const ctx = this.getReadyContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      this.playFilteredNoise(ctx, t, 0.045, engaged ? 1150 : 1850, 1.6, engaged ? 0.18 : 0.1);
      this.playFilteredNoise(ctx, t + 0.022, 0.024, engaged ? 2700 : 3300, 2.6, 0.08);
    } catch {
      // No-op
    }
  }

  // Main rotary isolator snap
  playSwitchSnap(): void {
    try {
      const ctx = this.getReadyContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      this.playFilteredNoise(ctx, t, 0.035, 1650, 2.1, 0.14);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, t);
      osc.frequency.exponentialRampToValueAtTime(95, t + 0.04);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.11, t + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.055);
    } catch {
      // No-op
    }
  }

  // Momentary green Start button press
  playButtonClick(): void {
    try {
      const ctx = this.getReadyContext();
      if (!ctx) return;
      this.playFilteredNoise(ctx, ctx.currentTime, 0.02, 2700, 2.8, 0.08);
    } catch {
      // No-op
    }
  }

  // Short crisp digital multimeter continuity beep (2400 Hz)
  playContinuityBeep(): void {
    try {
      const ctx = this.getReadyContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(2420, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.065, t + 0.008);
      gain.gain.setValueAtTime(0.06, t + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    } catch {
      // No-op
    }
  }

  // Urgent industrial overvoltage / burn-danger alarm (electric crackle + 3 alternating siren pulses)
  playOvervoltageAlarm(): void {
    try {
      const ctx = this.getReadyContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      // Brief electrical arc / spark crackle
      this.playFilteredNoise(ctx, t, 0.09, 2600, 1.4, 0.14);

      const pulses: Array<[number, number, number]> = [
        [0.03, 0.16, 1480],
        [0.21, 0.16, 980],
        [0.39, 0.22, 1480],
      ];
      for (const [offset, dur, freq] of pulses) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t + offset);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(3200, t + offset);
        gain.gain.setValueAtTime(0.0001, t + offset);
        gain.gain.linearRampToValueAtTime(0.09, t + offset + 0.012);
        gain.gain.setValueAtTime(0.085, t + offset + dur - 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + offset + dur);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t + offset);
        osc.stop(t + offset + dur + 0.02);
      }
    } catch {
      // No-op
    }
  }

  // Soft two-note caution chime for non-destructive undervoltage / wrong voltage warnings
  playWarningTone(): void {
    try {
      const ctx = this.getReadyContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const notes: Array<[number, number, number]> = [
        [0, 0.13, 880],
        [0.15, 0.16, 660],
      ];
      for (const [offset, dur, freq] of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t + offset);
        gain.gain.setValueAtTime(0.0001, t + offset);
        gain.gain.linearRampToValueAtTime(0.075, t + offset + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + offset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t + offset);
        osc.stop(t + offset + dur + 0.02);
      }
    } catch {
      // No-op
    }
  }

  private activeBuzzerGain: GainNode | null = null;

  private playBuzzerPulse(): void {
    try {
      const ctx = this.getReadyContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const dur = 0.5; // Exact 500 ms ON measured from real Koosha tower buzzer

      // Core 3105 Hz piezo fundamental + subtle diaphragm shimmer + 3rd harmonic bite (9315 Hz)
      const oscMain = ctx.createOscillator();
      const oscShimmer = ctx.createOscillator();
      const oscHarm3 = ctx.createOscillator();
      const mainMix = ctx.createGain();
      const shimmerMix = ctx.createGain();
      const harm3Mix = ctx.createGain();

      oscMain.type = 'sine';
      oscMain.frequency.setValueAtTime(3126, t);
      oscMain.frequency.exponentialRampToValueAtTime(3105, t + 0.012);

      oscShimmer.type = 'sine';
      oscShimmer.frequency.setValueAtTime(3111, t);

      oscHarm3.type = 'sine';
      oscHarm3.frequency.setValueAtTime(9315, t);

      mainMix.gain.setValueAtTime(1.0, t);
      shimmerMix.gain.setValueAtTime(0.16, t);
      harm3Mix.gain.setValueAtTime(0.026, t);

      // Signal-tower housing resonance contour (warm piezo dome without mobile harshness)
      const domePeak = ctx.createBiquadFilter();
      domePeak.type = 'peaking';
      domePeak.frequency.setValueAtTime(3105, t);
      domePeak.Q.setValueAtTime(3.0, t);
      domePeak.gain.setValueAtTime(3.2, t);

      const softLp = ctx.createBiquadFilter();
      softLp.type = 'lowpass';
      softLp.frequency.setValueAtTime(9800, t);
      softLp.Q.setValueAtTime(0.7, t);

      // Smooth envelope (soft 10 ms rise & 22 ms release to avoid clicks)
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.068, t + 0.011);
      env.gain.setValueAtTime(0.064, t + dur - 0.024);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      // Master gate so stopBuzzer() silences immediately if Q0.7 drops or audio is muted
      const gate = ctx.createGain();
      gate.gain.setValueAtTime(1.0, t);
      this.activeBuzzerGain = gate;

      // Subtle factory-hall early reflections for realistic overhead signal-tower ambience
      const echo1 = ctx.createDelay(0.15);
      echo1.delayTime.setValueAtTime(0.042, t);
      const echo1Filter = ctx.createBiquadFilter();
      echo1Filter.type = 'lowpass';
      echo1Filter.frequency.setValueAtTime(3800, t);
      const echo1Gain = ctx.createGain();
      echo1Gain.gain.setValueAtTime(0.18, t);

      const echo2 = ctx.createDelay(0.15);
      echo2.delayTime.setValueAtTime(0.095, t);
      const echo2Gain = ctx.createGain();
      echo2Gain.gain.setValueAtTime(0.075, t);

      oscMain.connect(mainMix);
      oscShimmer.connect(shimmerMix);
      oscHarm3.connect(harm3Mix);
      mainMix.connect(domePeak);
      shimmerMix.connect(domePeak);
      harm3Mix.connect(domePeak);

      domePeak.connect(softLp);
      softLp.connect(env);
      env.connect(gate);

      // Dry path
      gate.connect(ctx.destination);

      // Subtle room/tower reflection tails
      gate.connect(echo1);
      echo1.connect(echo1Filter);
      echo1Filter.connect(echo1Gain);
      echo1Gain.connect(ctx.destination);

      echo1Filter.connect(echo2);
      echo2.connect(echo2Gain);
      echo2Gain.connect(ctx.destination);

      const stopAt = t + dur + 0.14;
      oscMain.start(t);
      oscShimmer.start(t);
      oscHarm3.start(t);
      oscMain.stop(stopAt);
      oscShimmer.stop(stopAt);
      oscHarm3.stop(stopAt);
    } catch {
      // No-op
    }
  }

  setBuzzer(active: boolean): void {
    const shouldPlay = active && this.enabled;
    if (shouldPlay && !this.buzzerActive) {
      this.buzzerActive = true;
      this.playBuzzerPulse();
      // Exact 1000 ms cycle: 500 ms ON / 500 ms OFF (3 crisp pulses per 3s T2_BELL)
      this.buzzerTimer = window.setInterval(() => {
        if (!this.enabled || !this.buzzerActive) {
          this.stopBuzzer();
          return;
        }
        this.playBuzzerPulse();
      }, 1000);
    } else if (!shouldPlay && this.buzzerActive) {
      this.stopBuzzer();
    }
  }

  stopBuzzer(): void {
    this.buzzerActive = false;
    if (this.buzzerTimer !== null) {
      window.clearInterval(this.buzzerTimer);
      this.buzzerTimer = null;
    }
    try {
      if (this.ctx && this.activeBuzzerGain) {
        const now = this.ctx.currentTime;
        this.activeBuzzerGain.gain.cancelScheduledValues(now);
        this.activeBuzzerGain.gain.setTargetAtTime(0.0001, now, 0.015);
      }
    } catch {
      // No-op
    }
    this.activeBuzzerGain = null;
  }

  /** Realistic mechanical Siemens S7-1200 backplane slide-bus snap-lock / release click */
  playDockSnap(locked: boolean): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      // Plastic slide scrape + snap click
      this.playFilteredNoise(ctx, now, locked ? 0.048 : 0.036, locked ? 1950 : 1450, 2.2, locked ? 0.12 : 0.08);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      if (locked) {
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(1380, now + 0.022);
        osc.frequency.exponentialRampToValueAtTime(280, now + 0.075);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.16, now + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      } else {
        osc.frequency.setValueAtTime(760, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.055);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.11, now + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      }
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.095);
    } catch {
      // No-op
    }
  }
}

export const industrialAudio = new IndustrialAudioEngine();
