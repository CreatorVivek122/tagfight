/* Chhāyā Yuddh — Procedural Web Audio Engine (Zero External Files) */
window.CY = window.CY || {};

(function (CY) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.musicDuck = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.ambGain = null;
      this.noiseBuf = null;
      this.droneNodes = [];
      this.beatTimer = null;
      this.beatStep = 0;
      this.intensity = 0; // 0 calm, 1 battle, 2 climax/shadow
      this.musicActive = false;
      this.unlocked = false;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;

      this.ctx = new AC();
      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 12;
      limiter.ratio.value = 8;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.14;

      this.master = this.ctx.createGain();
      this.musicDuck = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ambGain = this.ctx.createGain();

      this.musicGain.connect(this.musicDuck);
      this.musicDuck.connect(this.master);
      this.sfxGain.connect(this.master);
      this.ambGain.connect(this.master);
      this.master.connect(limiter);
      limiter.connect(this.ctx.destination);

      // Shared white noise buffer for wind, swoosh, percussion
      const sr = this.ctx.sampleRate;
      const len = sr * 1.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, sr);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

      this.unlocked = true;
      this.applyVolumes();
      this._startDrone();
      this._startBeatLoop();
    }

    applyVolumes() {
      if (!this.ctx) return;
      const s = CY.settings;
      const t = this.ctx.currentTime;
      const sq = (v) => (v <= 0 ? 0.0001 : v * v);
      this.master.gain.setTargetAtTime(s.muted ? 0 : sq(s.master), t, 0.03);
      this.musicGain.gain.setTargetAtTime(sq(s.music) * 0.42, t, 0.04);
      this.sfxGain.gain.setTargetAtTime(sq(s.sfx) * 0.85, t, 0.02);
      this.ambGain.gain.setTargetAtTime(sq(s.music) * 0.16, t, 0.08);
    }

    duck(active) {
      if (!this.ctx || !this.musicDuck) return;
      this.musicDuck.gain.setTargetAtTime(active ? 0.34 : 1.0, this.ctx.currentTime, 0.08);
    }

    setMusicState(active, intensity) {
      this.musicActive = active;
      this.intensity = intensity;
    }

    suspend(paused) {
      if (!this.ctx) return;
      if (paused && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      } else if (!paused && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    /* Tanpura-style harmonic drone in D (Sa = D2 ~73.4Hz, Pa = A2 ~110Hz) */
    _startDrone() {
      const ctx = this.ctx;
      const freqs = [73.42, 110.0, 146.83, 147.2];
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      filter.Q.value = 2.4;
      filter.connect(this.musicGain);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.09;
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i % 2 === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.value = f;
        g.gain.value = i === 0 ? 0.18 : 0.09;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        this.droneNodes.push(osc);
      });

      // Soft wind bed
      const wind = ctx.createBufferSource();
      wind.buffer = this.noiseBuf;
      wind.loop = true;
      const wf = ctx.createBiquadFilter();
      wf.type = 'bandpass';
      wf.frequency.value = 280;
      wf.Q.value = 0.8;
      wind.connect(wf);
      wf.connect(this.ambGain);
      wind.start();
    }

    /* Adaptive Indian percussion (Dholak/Tabla pattern) */
    _startBeatLoop() {
      if (this.beatTimer) clearInterval(this.beatTimer);
      // 8-step teental-inspired pulse (~118 BPM eighth-notes)
      this.beatTimer = setInterval(() => {
        if (!this.ctx || !this.musicActive || this.ctx.state !== 'running') return;
        const step = this.beatStep % 16;
        this.beatStep++;
        const now = this.ctx.currentTime;
        const int = this.intensity;

        // Low bayan (dha/ge)
        if (step === 0 || step === 6 || (int >= 1 && step === 8) || (int >= 2 && (step === 3 || step === 12 || step === 14))) {
          this._tablaHit(now, 88, 52, 0.24, int >= 2 ? 0.34 : 0.24);
        }
        // Crisp dayan (na/tin)
        if (int >= 1 && (step === 2 || step === 4 || step === 10 || step === 12)) {
          this._tablaHit(now, 290, 210, 0.11, 0.15);
        }
        if (int >= 2 && step % 2 === 1) {
          this._noiseBurst(now, 1400, 0.035, 0.06);
        }
        // Occasional moody modal pluck
        if (int >= 1 && (step === 0 || step === 11)) {
          const notes = [293.66, 329.63, 349.23, 440.0, 293.66 * 1.189];
          const f = notes[(step === 0 ? 0 : Math.floor(Math.random() * notes.length))];
          this._pluck(now, f, 0.45, 0.07);
        }
      }, 240);
    }

    _tablaHit(t, fStart, fEnd, dur, vol) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(fStart, t);
      osc.frequency.exponentialRampToValueAtTime(fEnd, t + dur * 0.65);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    _pluck(t, freq, dur, vol) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const flt = this.ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(1600, t);
      flt.frequency.exponentialRampToValueAtTime(320, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(flt);
      flt.connect(g);
      g.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    _noiseBurst(t, freq, dur, vol, dest) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(freq, t);
      f.Q.value = 1.4;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f);
      f.connect(g);
      g.connect(dest || this.musicGain);
      src.start(t);
      src.stop(t + dur + 0.02);
    }

    /* Varied pitch factor to prevent machine-gun repetition */
    _jitter(amt) {
      return 1 + (Math.random() * 2 - 1) * (amt || 0.07);
    }

    play(name) {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const t = this.ctx.currentTime;
      const j = this._jitter(0.08);
      switch (name) {
        case 'ui':
          this._tone(t, 520 * j, 660 * j, 0.07, 'triangle', 0.14);
          break;
        case 'whoosh':
          this._sweepNoise(t, 380 * j, 1100 * j, 0.14, 0.18);
          break;
        case 'blade':
          this._sweepNoise(t, 1200 * j, 420 * j, 0.13, 0.30);
          this._tone(t, 920 * j, 260 * j, 0.11, 'sawtooth', 0.14);
          break;
        case 'bladeHeavy':
          this._sweepNoise(t, 1400 * j, 260 * j, 0.22, 0.36);
          this._tone(t, 190 * j, 58, 0.22, 'sawtooth', 0.26);
          this._metalRing(t, 760 * j, 0.24, 0.16);
          break;
        case 'mace':
          this._tone(t, 150 * j, 46, 0.19, 'triangle', 0.42);
          this._noiseBurst(t, 420 * j, 0.11, 0.28, this.sfxGain);
          break;
        case 'maceHeavy':
          this._tone(t, 120 * j, 34, 0.34, 'triangle', 0.56);
          this._tone(t, 64, 28, 0.38, 'sine', 0.5);
          this._noiseBurst(t, 280 * j, 0.22, 0.34, this.sfxGain);
          break;
        case 'staff':
          this._tone(t, 360 * j, 140, 0.10, 'square', 0.16);
          this._noiseBurst(t, 820 * j, 0.08, 0.22, this.sfxGain);
          break;
        case 'staffHeavy':
          this._tone(t, 280 * j, 82, 0.22, 'sawtooth', 0.28);
          this._metalRing(t, 520 * j, 0.22, 0.12);
          break;
        case 'kick':
          this._tone(t, 185 * j, 56, 0.13, 'sine', 0.34);
          this._noiseBurst(t, 500 * j, 0.07, 0.18, this.sfxGain);
          break;
        case 'block':
          this._metalRing(t, 640 * j, 0.15, 0.22);
          this._noiseBurst(t, 1800 * j, 0.06, 0.16, this.sfxGain);
          break;
        case 'parry':
          // Golden temple bell / ghanta harmonic!
          this._metalRing(t, 880, 0.55, 0.30);
          this._metalRing(t, 1320, 0.45, 0.20);
          this._metalRing(t, 2110, 0.32, 0.10);
          break;
        case 'bow':
          this._tone(t, 440 * j, 180, 0.16, 'triangle', 0.25);
          this._sweepNoise(t, 1600, 620, 0.15, 0.18);
          break;
        case 'chakram':
          this._metalRing(t, 1140 * j, 0.26, 0.16);
          this._sweepNoise(t, 1800, 900, 0.18, 0.16);
          break;
        case 'roar':
          this._tone(t, 140 * j, 62, 0.36, 'sawtooth', 0.28);
          this._sweepNoise(t, 520, 190, 0.34, 0.26);
          break;
        case 'throw':
          this._tone(t, 130, 38, 0.32, 'sine', 0.48);
          this._noiseBurst(t, 340, 0.2, 0.32, this.sfxGain);
          break;
        case 'crit':
          this._metalRing(t, 980 * j, 0.30, 0.26);
          this._tone(t, 140, 40, 0.26, 'sine', 0.45);
          break;
        case 'shadowStart':
          this.duck(true);
          setTimeout(() => this.duck(false), 950);
          this._tone(t, 72, 220, 0.48, 'sawtooth', 0.28);
          this._tone(t, 146.8, 293.6, 0.55, 'triangle', 0.28);
          this._sweepNoise(t, 220, 1900, 0.50, 0.26);
          break;
        case 'astraHit':
          this._tone(t, 160, 32, 0.48, 'sine', 0.6);
          this._metalRing(t, 587, 0.65, 0.28);
          this._sweepNoise(t, 1800, 180, 0.45, 0.36);
          break;
        case 'ko':
          this.duck(true);
          setTimeout(() => this.duck(false), 1200);
          this._tone(t, 110, 32, 0.72, 'sine', 0.58);
          this._metalRing(t, 220, 1.1, 0.26);
          this._metalRing(t, 440, 0.85, 0.14);
          break;
        case 'shankh':
          // Sacred conch shell call for round start & victory!
          this._conch(t, 293.66, 0.95, 0.26);
          break;
        case 'hitImpact':
          // Meaty body impact sub-thump + crisp high crack so hits feel unmistakable!
          this._tone(t, 165 * j, 42, 0.16, 'sine', 0.42);
          this._noiseBurst(t, 1150 * j, 0.08, 0.28, this.sfxGain);
          this._tone(t, 640 * j, 180, 0.06, 'square', 0.10);
          break;
        case 'crowdCheer':
          // Layered arena roar swell on KO / Victory!
          this._sweepNoise(t, 420, 920, 0.65, 0.26);
          this._sweepNoise(t + 0.12, 680, 380, 1.35, 0.20);
          this._conch(t + 0.08, 293.66, 1.1, 0.18);
          break;
        case 'defeatBell':
          // Deep somber temple bell toll on player defeat
          this._metalRing(t, 146.83, 1.8, 0.30);
          this._metalRing(t, 220.0, 1.4, 0.16);
          this._tone(t, 92, 54, 1.1, 'sine', 0.26);
          break;
        case 'shadowBoom':
          this._tone(t, 98, 28, 0.55, 'sine', 0.52);
          this._sweepNoise(t, 1800, 260, 0.45, 0.26);
          break;
        case 'dash':
          this._sweepNoise(t, 700 * j, 220, 0.11, 0.14);
          break;
        case 'land':
          this._tone(t, 95 * j, 42, 0.08, 'sine', 0.18);
          break;
        default:
          break;
      }
    }

    _tone(t, f1, f2, dur, type, vol) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, f1), t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    _sweepNoise(t, f1, f2, dur, vol) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(f1, t);
      flt.frequency.exponentialRampToValueAtTime(Math.max(80, f2), t + dur);
      flt.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.sfxGain);
      src.start(t);
      src.stop(t + dur + 0.02);
    }

    _metalRing(t, freq, dur, vol) {
      const freqs = [freq, freq * 2.01, freq * 2.76];
      freqs.forEach((f, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(vol / (idx + 1), t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + dur / (idx * 0.4 + 1));
        osc.connect(g);
        g.connect(this.sfxGain);
        osc.start(t);
        osc.stop(t + dur + 0.03);
      });
    }

    _conch(t, freq, dur, vol) {
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc2.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 0.94, t);
      osc.frequency.exponentialRampToValueAtTime(freq, t + 0.18);
      osc2.frequency.setValueAtTime(freq * 2 * 0.94, t);
      osc2.frequency.exponentialRampToValueAtTime(freq * 2, t + 0.18);
      flt.type = 'bandpass';
      flt.frequency.value = freq * 2.2;
      flt.Q.value = 2.6;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.15);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(flt);
      osc2.connect(flt);
      flt.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc2.start(t);
      osc.stop(t + dur + 0.05);
      osc2.stop(t + dur + 0.05);
    }
  }

  CY.QUOTES = {
    arjun:     { win: 'My arrow never misses its dharma.', lose: 'The bow rests... only for now.', pitch: 1.0, rate: 0.95 },
    bheem:     { win: "Vayu's wrath cannot be stopped!", lose: 'Even mountains tremble once.', pitch: 0.62, rate: 0.88 },
    duryodhan: { win: 'Kneel before the crown of Hastinapur!', lose: 'This throne is not yours to claim!', pitch: 0.70, rate: 0.90 },
    // Temporarily disabled until Nakul's 3D rigged GLB is ready:
    // nakul:     { win: 'Too slow to even see my twin blades.', lose: 'A rare scratch... remember it.', pitch: 1.05, rate: 1.02 },
    sahadev:   { win: 'I saw your defeat before the first strike.', lose: 'Even fate hides a twist.', pitch: 0.96, rate: 0.94 },
    bali:      { win: 'Half your strength was already mine!', lose: 'You struck harder than the storm.', pitch: 0.66, rate: 0.92 },
    karna:     { win: 'Sun-born honor never bows!', lose: 'Fate took my armor, never my pride.', pitch: 0.84, rate: 0.92 },
    wukong:    { win: 'Ha ha! Try keeping up with the Great Sage!', lose: 'Ooh, nice swing! Rematch right now!', pitch: 1.24, rate: 1.08 }
  };

  SoundEngine.prototype.speakLine = function (fighterId, outcome) {
    const q = CY.QUOTES[fighterId];
    if (!q) return '';
    const line = outcome === 'lose' ? q.lose : q.win;
    try {
      if (!CY.settings.muted && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utt = new SpeechSynthesisUtterance(line);
        utt.pitch = q.pitch || 1.0;
        utt.rate = q.rate || 0.95;
        utt.volume = Math.min(1, Math.max(0.2, (CY.settings.master ?? 0.8) * 1.0));
        // Prefer an expressive English voice if available
        const voices = window.speechSynthesis.getVoices() || [];
        const pick = voices.find((v) => /en[-_]IN/i.test(v.lang)) || voices.find((v) => /en/i.test(v.lang));
        if (pick) utt.voice = pick;
        window.speechSynthesis.speak(utt);
      }
    } catch (_) {
      /* Silent fallback if speech synthesis is blocked or unsupported */
    }
    return line;
  };

  CY.audio = new SoundEngine();
})(window.CY);

