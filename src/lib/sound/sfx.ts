"use client";

/**
 * Procedural Web Audio micro-SFX engine (Arwes-inspired).
 * Zero external audio files. Respects user mute toggle stored in localStorage.
 */

const SFX_KEY = "calyx_sfx_enabled_v1";

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!isSfxEnabled()) return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSfxEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const val = localStorage.getItem(SFX_KEY);
    return val === null ? true : val === "true";
  } catch {
    return true;
  }
}

export function setSfxEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SFX_KEY, String(enabled));
  } catch {
    // ignore
  }
}

/** Crisp mechanical keycap tick */
export function playClick(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(680, now);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.032);
  gain.gain.setValueAtTime(0.045, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.04);
}

/** Physical rubber-stamp thud + crisp confirmation harmonic */
export function playStamp(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  // Low tactile thud
  const thud = ctx.createOscillator();
  const thudGain = ctx.createGain();
  thud.type = "sine";
  thud.frequency.setValueAtTime(160, now);
  thud.frequency.exponentialRampToValueAtTime(48, now + 0.09);
  thudGain.gain.setValueAtTime(0.11, now);
  thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
  thud.connect(thudGain);
  thudGain.connect(ctx.destination);
  thud.start(now);
  thud.stop(now + 0.11);

  // Subtle confirmation shimmer
  const chime = ctx.createOscillator();
  const chimeGain = ctx.createGain();
  chime.type = "sine";
  chime.frequency.setValueAtTime(587.33, now + 0.03);
  chime.frequency.setValueAtTime(880, now + 0.085);
  chimeGain.gain.setValueAtTime(0.035, now + 0.03);
  chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
  chime.connect(chimeGain);
  chimeGain.connect(ctx.destination);
  chime.start(now + 0.03);
  chime.stop(now + 0.24);
}

/** Subtle HUD hover blip */
export function playHover(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(920, now);
  osc.frequency.exponentialRampToValueAtTime(1180, now + 0.02);
  gain.gain.setValueAtTime(0.014, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.025);
}
