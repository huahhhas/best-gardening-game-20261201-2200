// Sprout & Season: all sound, made on the spot with WebAudio oscillators.
// No audio files, no network: every effect is a short original blip.

export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  /** Play one short tone: frequency slides from `from` to `to` over `seconds`. */
  function tone(from, to, seconds, kind, volume) {
    if (muted) return;
    const audio = ensure();
    if (audio === null) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = kind;
    oscillator.frequency.setValueAtTime(from, audio.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), audio.currentTime + seconds);
    gain.gain.setValueAtTime(volume, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + seconds);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + seconds);
  }

  return {
    plant() { tone(420, 640, 0.12, 'sine', 0.16); },
    water() {
      tone(900, 500, 0.18, 'sine', 0.1);
      tone(1200, 700, 0.14, 'triangle', 0.06);
    },
    harvest() {
      tone(523, 523, 0.09, 'triangle', 0.16);
      tone(784, 784, 0.14, 'triangle', 0.16);
    },
    coin() {
      tone(880, 880, 0.07, 'square', 0.07);
      tone(1318, 1318, 0.12, 'square', 0.07);
    },
    day() {
      tone(262, 392, 0.2, 'sine', 0.12);
      tone(392, 523, 0.25, 'sine', 0.1);
    },
    error() { tone(220, 160, 0.15, 'sawtooth', 0.07); },
    festival() {
      tone(523, 523, 0.12, 'triangle', 0.14);
      tone(659, 659, 0.12, 'triangle', 0.14);
      tone(784, 784, 0.2, 'triangle', 0.14);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },
  };
}
