/**
 * Audio controller: plays user-uploaded click.wav on UI clicks
 * and Web Audio API frequency tones in the Objects & Frequencies exhibit.
 */
(function () {
  class ExhibitionAudio {
    constructor() {
      this.enabled = true;
      this.clipLevel = 0.25;
      this.ctx = null;

      // Pool of Audio elements so rapid button clicks overlap cleanly
      // and work reliably on both GitHub Pages (HTTPS) and local files.
      this.clickPool = [];
      this.poolIdx = 0;
      for (let i = 0; i < 5; i++) {
        const a = new Audio("./assets/audio/click.wav");
        a.preload = "auto";
        a.volume = 0.65;
        this.clickPool.push(a);
      }
    }

    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.playClick();
      }
      return this.enabled;
    }

    setClipLevel(norm) {
      this.clipLevel = Math.max(0, Math.min(1, norm));
    }

    playClick() {
      if (!this.enabled || this.clickPool.length === 0) return;
      const audio = this.clickPool[this.poolIdx];
      this.poolIdx = (this.poolIdx + 1) % this.clickPool.length;
      try {
        audio.currentTime = 0;
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => {});
        }
      } catch (_) {
        // Ignore blocked playback before first user gesture
      }
    }

    playFrequency(baseFreq = 440) {
      if (!this.enabled) return;
      try {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return;
          this.ctx = new AudioCtx();
        }
        if (this.ctx.state === "suspended") {
          this.ctx.resume();
        }
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type = this.clipLevel > 0.65 ? "sawtooth" : "sine";
        osc.frequency.setValueAtTime(baseFreq, now);

        filter.type = "lowpass";
        const cutoff = Math.max(220, 2800 * (1 - this.clipLevel * 0.85));
        filter.frequency.setValueAtTime(cutoff, now);

        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.16);
      } catch (_) {
        // Ignore if AudioContext is unavailable
      }
    }
  }

  window.exhibitionAudio = new ExhibitionAudio();
})();
