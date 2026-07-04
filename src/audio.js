// Web Audio API Synthesizer with automatic fallback if AudioContext is blocked or unsupported
class SoundEffects {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
                this.ctx = new AudioContextClass();
                this.initialized = true;
            }
        } catch (e) {
            console.warn("Web Audio API not supported or blocked:", e);
        }
    }

    resume() {
        try {
            this.init();
            if (this.ctx && this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
        } catch (e) {
            console.warn("AudioContext resume failed:", e);
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        return this.muted;
    }

    playClick() {
        if (this.muted) return;
        this.resume();
        if (!this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.frequency.setValueAtTime(400, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.05);

            gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);

            osc.start();
            osc.stop(this.ctx.currentTime + 0.05);
        } catch (e) {
            console.warn("Error playing click sound:", e);
        }
    }

    playDeal() {
        if (this.muted) return;
        this.resume();
        if (!this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const filter = this.ctx.createBiquadFilter();
            const gain = this.ctx.createGain();

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(150, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(600, this.ctx.currentTime + 0.08);

            filter.type = 'lowpass';
            filter.Q.setValueAtTime(5, this.ctx.currentTime);
            filter.frequency.setValueAtTime(1000, this.ctx.currentTime);
            filter.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.08);

            gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

            osc.start();
            osc.stop(this.ctx.currentTime + 0.08);
        } catch (e) {
            console.warn("Error playing deal sound:", e);
        }
    }

    playSelect() {
        if (this.muted) return;
        this.resume();
        if (!this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.type = 'sine';
            osc.frequency.setValueAtTime(300, this.ctx.currentTime);
            osc.frequency.setValueAtTime(450, this.ctx.currentTime + 0.03);

            gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

            osc.start();
            osc.stop(this.ctx.currentTime + 0.08);
        } catch (e) {
            console.warn("Error playing select sound:", e);
        }
    }

    playDeselect() {
        if (this.muted) return;
        this.resume();
        if (!this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.type = 'sine';
            osc.frequency.setValueAtTime(450, this.ctx.currentTime);
            osc.frequency.setValueAtTime(300, this.ctx.currentTime + 0.03);

            gain.gain.setValueAtTime(0.04, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.08);

            osc.start();
            osc.stop(this.ctx.currentTime + 0.08);
        } catch (e) {
            console.warn("Error playing deselect sound:", e);
        }
    }

    playDiscard() {
        if (this.muted) return;
        this.resume();
        if (!this.ctx) return;
        try {
            // White-noise sweep
            const bufferSize = this.ctx.sampleRate * 0.15; // 0.15 seconds
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.Q.setValueAtTime(3, this.ctx.currentTime);
            filter.frequency.setValueAtTime(1200, this.ctx.currentTime);
            filter.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.15);

            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.15);

            noise.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);

            noise.start();
            noise.stop(this.ctx.currentTime + 0.15);
        } catch (e) {
            console.warn("Error playing discard sound:", e);
        }
    }

    playScoreTick(pitchScale = 1.0) {
        if (this.muted) return;
        this.resume();
        if (!this.ctx) return;
        try {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(200 * pitchScale, this.ctx.currentTime);
            
            gain.gain.setValueAtTime(0.03, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.04);

            osc.start();
            osc.stop(this.ctx.currentTime + 0.04);
        } catch (e) {
            console.warn("Error playing score tick sound:", e);
        }
    }

    playJokerTrigger() {
        if (this.muted) return;
        this.resume();
        if (!this.ctx) return;
        try {
            const time = this.ctx.currentTime;
            const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
            
            notes.forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.connect(gain);
                gain.connect(this.ctx.destination);

                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, time + idx * 0.05);

                gain.gain.setValueAtTime(0.05, time + idx * 0.05);
                gain.gain.setValueAtTime(0.05, time + idx * 0.05 + 0.05);
                gain.gain.exponentialRampToValueAtTime(0.001, time + idx * 0.05 + 0.15);

                osc.start(time + idx * 0.05);
                osc.stop(time + idx * 0.05 + 0.15);
            });
        } catch (e) {
            console.warn("Error playing joker trigger sound:", e);
        }
    }

    playTarotUse() {
        if (this.muted) return;
        this.resume();
        if (!this.ctx) return;
        try {
            const time = this.ctx.currentTime;
            
            // Synth pad swell
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.connect(gain);
            gain.connect(this.ctx.destination);

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(220, time);
            osc.frequency.linearRampToValueAtTime(440, time + 0.4);

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(200, time);
            filter.frequency.exponentialRampToValueAtTime(1500, time + 0.4);
            
            osc.disconnect(gain);
            osc.connect(filter);
            filter.connect(gain);

            gain.gain.setValueAtTime(0.01, time);
            gain.gain.linearRampToValueAtTime(0.08, time + 0.2);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.5);

            osc.start(time);
            osc.stop(time + 0.5);
        } catch (e) {
            console.warn("Error playing tarot use sound:", e);
        }
    }

    playBuy() {
        if (this.muted) return;
        this.resume();
        if (!this.ctx) return;
        try {
            const time = this.ctx.currentTime;
            
            // Cha-ching sound: metallic notes
            const osc1 = this.ctx.createOscillator();
            const osc2 = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc1.connect(gain);
            osc2.connect(gain);
            gain.connect(this.ctx.destination);

            osc1.type = 'sine';
            osc1.frequency.setValueAtTime(987.77, time); // B5
            osc1.frequency.setValueAtTime(1318.51, time + 0.08); // E6

            osc2.type = 'square';
            osc2.frequency.setValueAtTime(1975.53, time); // B6
            osc2.frequency.setValueAtTime(2637.02, time + 0.08); // E7

            gain.gain.setValueAtTime(0.04, time);
            gain.gain.exponentialRampToValueAtTime(0.001, time + 0.3);

            osc1.start(time);
            osc1.stop(time + 0.3);
            osc2.start(time);
            osc2.stop(time + 0.3);
        } catch (e) {
            console.warn("Error playing buy sound:", e);
        }
    }

    playWin() {
        if (this.muted) return;
        this.resume();
        if (!this.ctx) return;
        try {
            const time = this.ctx.currentTime;
            const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C Major scale arpeggio
            
            notes.forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.connect(gain);
                gain.connect(this.ctx.destination);

                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, time + idx * 0.08);

                gain.gain.setValueAtTime(0.06, time + idx * 0.08);
                gain.gain.exponentialRampToValueAtTime(0.001, time + idx * 0.08 + 0.3);

                osc.start(time + idx * 0.08);
                osc.stop(time + idx * 0.08 + 0.3);
            });
        } catch (e) {
            console.warn("Error playing win sound:", e);
        }
    }

    playLose() {
        if (this.muted) return;
        this.resume();
        if (!this.ctx) return;
        try {
            const time = this.ctx.currentTime;
            const notes = [293.66, 277.18, 261.63, 220.00, 196.00]; // Descending sad tone
            
            notes.forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.connect(gain);
                gain.connect(this.ctx.destination);

                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(freq, time + idx * 0.15);

                gain.gain.setValueAtTime(0.06, time + idx * 0.15);
                gain.gain.exponentialRampToValueAtTime(0.001, time + idx * 0.15 + 0.4);

                osc.start(time + idx * 0.15);
                osc.stop(time + idx * 0.15 + 0.4);
            });
        } catch (e) {
            console.warn("Error playing lose sound:", e);
        }
    }
}

export const sfx = new SoundEffects();
