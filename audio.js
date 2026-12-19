// Procedural Web Audio API SFX synthesizer for Shadow Protocol
(function () {
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.master = null;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.35;
      this.master.connect(this.ctx.destination);
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.master && this.ctx) {
        this.master.gain.setValueAtTime(this.muted ? 0 : 0.35, this.ctx.currentTime);
      }
      return this.muted;
    }

    _noiseBuffer(duration) {
      const length = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buffer;
    }

    playWeapon(id) {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;

      if (id === 'viper') {
        // Crisp silenced pistol "thwip"
        const noise = this.ctx.createBufferSource();
        noise.buffer = this._noiseBuffer(0.07);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1600, t);
        filter.frequency.exponentialRampToValueAtTime(420, t + 0.065);
        filter.Q.value = 1.6;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.35, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        noise.connect(filter).connect(g).connect(this.master);
        noise.start(t);

        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(240, t);
        osc.frequency.exponentialRampToValueAtTime(75, t + 0.06);
        const og = this.ctx.createGain();
        og.gain.setValueAtTime(0.28, t);
        og.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
        osc.connect(og).connect(this.master);
        osc.start(t);
        osc.stop(t + 0.07);
      } else if (id === 'jackal') {
        // Snappy tactical SMG pop
        const noise = this.ctx.createBufferSource();
        noise.buffer = this._noiseBuffer(0.065);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2600, t);
        filter.frequency.exponentialRampToValueAtTime(600, t + 0.06);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.36, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
        noise.connect(filter).connect(g).connect(this.master);
        noise.start(t);

        const osc = this.ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(190, t);
        osc.frequency.exponentialRampToValueAtTime(60, t + 0.05);
        const og = this.ctx.createGain();
        og.gain.setValueAtTime(0.18, t);
        og.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
        osc.connect(og).connect(this.master);
        osc.start(t);
        osc.stop(t + 0.06);
      } else if (id === 'ghost') {
        // Suppressed rail sniper crack + resonant tail
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(980, t);
        osc.frequency.exponentialRampToValueAtTime(85, t + 0.24);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1100, t);
        filter.frequency.exponentialRampToValueAtTime(220, t + 0.24);
        const og = this.ctx.createGain();
        og.gain.setValueAtTime(0.38, t);
        og.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(filter).connect(og).connect(this.master);
        osc.start(t);
        osc.stop(t + 0.26);

        const noise = this.ctx.createBufferSource();
        noise.buffer = this._noiseBuffer(0.16);
        const nf = this.ctx.createBiquadFilter();
        nf.type = 'highpass';
        nf.frequency.value = 1200;
        const ng = this.ctx.createGain();
        ng.gain.setValueAtTime(0.25, t);
        ng.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
        noise.connect(nf).connect(ng).connect(this.master);
        noise.start(t);
      } else if (id === 'breacher') {
        // Heavy combat shotgun boom
        const noise = this.ctx.createBufferSource();
        noise.buffer = this._noiseBuffer(0.22);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, t);
        filter.frequency.exponentialRampToValueAtTime(180, t + 0.21);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.58, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        noise.connect(filter).connect(g).connect(this.master);
        noise.start(t);

        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.exponentialRampToValueAtTime(34, t + 0.18);
        const og = this.ctx.createGain();
        og.gain.setValueAtTime(0.55, t);
        og.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        osc.connect(og).connect(this.master);
        osc.start(t);
        osc.stop(t + 0.2);
      } else if (id === 'specter') {
        // Silent blade throw swoosh
        const noise = this.ctx.createBufferSource();
        noise.buffer = this._noiseBuffer(0.09);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(2800, t);
        filter.frequency.exponentialRampToValueAtTime(900, t + 0.085);
        filter.Q.value = 3.2;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.22, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
        noise.connect(filter).connect(g).connect(this.master);
        noise.start(t);
      }
    }

    playEnemyShot(heavy) {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const dur = heavy ? 0.16 : 0.09;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this._noiseBuffer(dur);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(heavy ? 1100 : 1800, t);
      filter.frequency.exponentialRampToValueAtTime(260, t + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(heavy ? 0.34 : 0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      noise.connect(filter).connect(g).connect(this.master);
      noise.start(t);
    }

    playHit(kill) {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = kill ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(kill ? 520 : 320, t);
      osc.frequency.exponentialRampToValueAtTime(kill ? 140 : 160, t + (kill ? 0.11 : 0.05));
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(kill ? 0.28 : 0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (kill ? 0.12 : 0.055));
      osc.connect(g).connect(this.master);
      osc.start(t);
      osc.stop(t + 0.13);
    }

    playPlayerHurt() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.16);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      osc.connect(g).connect(this.master);
      osc.start(t);
      osc.stop(t + 0.18);
    }

    playReload() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      [0, 0.12].forEach((offset, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(idx === 0 ? 420 : 620, t + offset);
        osc.frequency.exponentialRampToValueAtTime(220, t + offset + 0.045);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.11, t + offset);
        g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.05);
        osc.connect(g).connect(this.master);
        osc.start(t + offset);
        osc.stop(t + offset + 0.055);
      });
    }

    playGadget(type) {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      if (type === 'smoke') {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this._noiseBuffer(0.35);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(900, t);
        filter.frequency.exponentialRampToValueAtTime(260, t + 0.35);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.35, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        noise.connect(filter).connect(g).connect(this.master);
        noise.start(t);
      } else if (type === 'emp') {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(1200, t);
        osc.frequency.exponentialRampToValueAtTime(55, t + 0.38);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
        osc.connect(g).connect(this.master);
        osc.start(t);
        osc.stop(t + 0.42);
      } else if (type === 'cloak') {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(260, t);
        osc.frequency.exponentialRampToValueAtTime(880, t + 0.22);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.18, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(g).connect(this.master);
        osc.start(t);
        osc.stop(t + 0.26);
      } else if (type === 'dash') {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this._noiseBuffer(0.14);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.setValueAtTime(600, t);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.26, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        noise.connect(filter).connect(g).connect(this.master);
        noise.start(t);
      } else if (type === 'decoy') {
        [0, 0.08].forEach((offset) => {
          const osc = this.ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(980, t + offset);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.16, t + offset);
          g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.06);
          osc.connect(g).connect(this.master);
          osc.start(t + offset);
          osc.stop(t + offset + 0.065);
        });
      }
    }

    playAlert() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.setValueAtTime(640, t + 0.07);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.22, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(filter).connect(g).connect(this.master);
      osc.start(t);
      osc.stop(t + 0.3);
    }

    playMotionAlert() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      [0, 0.11].forEach((offset, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(idx === 0 ? 820 : 1080, t + offset);
        osc.frequency.exponentialRampToValueAtTime(idx === 0 ? 520 : 680, t + offset + 0.09);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.18, t + offset);
        g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.12);
        osc.connect(g).connect(this.master);
        osc.start(t + offset);
        osc.stop(t + offset + 0.13);
      });
    }

    playObjective() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t + idx * 0.075);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.2, t + idx * 0.075);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.075 + 0.22);
        osc.connect(g).connect(this.master);
        osc.start(t + idx * 0.075);
        osc.stop(t + idx * 0.075 + 0.24);
      });
    }

    playExplosion() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this._noiseBuffer(0.45);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(700, t);
      filter.frequency.exponentialRampToValueAtTime(90, t + 0.44);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.55, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      noise.connect(filter).connect(g).connect(this.master);
      noise.start(t);

      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110, t);
      osc.frequency.exponentialRampToValueAtTime(28, t + 0.35);
      const og = this.ctx.createGain();
      og.gain.setValueAtTime(0.48, t);
      og.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(og).connect(this.master);
      osc.start(t);
      osc.stop(t + 0.4);
    }

    playTakedown() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(180, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.14);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.42, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      osc.connect(g).connect(this.master);
      osc.start(t);
      osc.stop(t + 0.16);
    }

    playMissionComplete() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const notes = [392, 493.88, 587.33, 783.99];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t + idx * 0.1);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.22, t + idx * 0.1);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.1 + 0.4);
        osc.connect(g).connect(this.master);
        osc.start(t + idx * 0.1);
        osc.stop(t + idx * 0.1 + 0.42);
      });
    }

    playMissionFail() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const notes = [311.13, 277.18, 220];
      notes.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t + idx * 0.14);
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 900;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.18, t + idx * 0.14);
        g.gain.exponentialRampToValueAtTime(0.001, t + idx * 0.14 + 0.32);
        osc.connect(filter).connect(g).connect(this.master);
        osc.start(t + idx * 0.14);
        osc.stop(t + idx * 0.14 + 0.34);
      });
    }
  }

  window.Sound = new SoundEngine();
})();
