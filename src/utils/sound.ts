let sharedAudioCtx: AudioContext | null = null;
let winAudioBuffer: AudioBuffer | null = null;
let winOnsetSec = 0.295;
let winBufferPromise: Promise<AudioBuffer | null> | null = null;
let winAudioEl: HTMLAudioElement | null = null;

export const WIN_SOUND_URL = './assets/aistudio/Vine_boom_sound_effect_b51a22ba.mp4';
const DEFAULT_BOOM_OFFSET_SEC = 0.295;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    return null;
  }
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function getWinAudioElement(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') {
    return null;
  }
  if (!winAudioEl) {
    winAudioEl = new Audio(WIN_SOUND_URL);
    winAudioEl.preload = 'auto';
  }
  return winAudioEl;
}

/**
 * Finds the exact timestamp where the boom transient begins so there is zero dead silence
 * between the wheel stopping and the boom impact.
 */
function detectAudioOnsetSeconds(buffer: AudioBuffer): number {
  const channel = buffer.getChannelData(0);
  const threshold = 0.02;
  const preRollSamples = Math.floor(buffer.sampleRate * 0.005);
  for (let i = 0; i < channel.length; i++) {
    if (Math.abs(channel[i]) >= threshold) {
      return Math.max(0, (i - preRollSamples) / buffer.sampleRate);
    }
  }
  return DEFAULT_BOOM_OFFSET_SEC;
}

/**
 * Unlocks audio context and preloads/decodes the winner sound on user interaction
 * so playback 5 seconds later is never blocked by browser autoplay rules.
 */
export function prepareWinSound(): void {
  const ctx = getAudioContext();
  getWinAudioElement()?.load();

  if (!ctx || winAudioBuffer || winBufferPromise) {
    return;
  }

  winBufferPromise = fetch(WIN_SOUND_URL)
    .then((res) => {
      if (!res.ok) {
        throw new Error(`Failed to fetch sound: ${res.status}`);
      }
      return res.arrayBuffer();
    })
    .then((buf) => ctx.decodeAudioData(buf))
    .then((decoded) => {
      winAudioBuffer = decoded;
      winOnsetSec = detectAudioOnsetSeconds(decoded);
      return decoded;
    })
    .catch(() => null);
}

/**
 * Plays a short, crisp wooden/plastic peg tick when a slice divider passes the pointer.
 */
export function playTickSound(muted: boolean): void {
  if (muted) {
    return;
  }
  const ctx = getAudioContext();
  if (!ctx) {
    return;
  }
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.035);

    gain.gain.setValueAtTime(0.03, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.04);
  } catch {
    // Ignore audio errors if blocked by autoplay policy
  }
}

const WIN_SOUND_VOLUME = 0.048;

/**
 * Plays the Vine boom sound effect aligned cleanly at the boom transient when a name is selected.
 */
export function playWinChime(muted: boolean): void {
  if (muted) {
    return;
  }

  const ctx = getAudioContext();
  if (ctx && winAudioBuffer) {
    try {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = winAudioBuffer;
      gain.gain.setValueAtTime(WIN_SOUND_VOLUME, ctx.currentTime);
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0, winOnsetSec);
      return;
    } catch {
      // Fall through to HTMLAudioElement fallback
    }
  }

  const audio = getWinAudioElement();
  if (audio) {
    try {
      audio.volume = WIN_SOUND_VOLUME;
      audio.currentTime = DEFAULT_BOOM_OFFSET_SEC;
      void audio.play().catch(() => {});
    } catch {
      // Ignore audio errors
    }
  }
}
