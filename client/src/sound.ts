import { useEffect, useRef, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'ttg_sound_muted';

let muted = false;
try {
  muted = localStorage.getItem(STORAGE_KEY) === '1';
} catch {
  muted = false;
}

const listeners = new Set<() => void>();

function notifyListeners() {
  for (const l of listeners) l();
}

export function isSoundMuted(): boolean {
  return muted;
}

export function setSoundMuted(next: boolean): void {
  muted = next;
  try {
    localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
  } catch {
    // ignore storage failures
  }
  notifyListeners();
}

export function toggleSoundMuted(): boolean {
  const next = !muted;
  setSoundMuted(next);
  if (!next) {
    playClick();
  }
  return next;
}

export function useSoundMuted(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => muted,
    () => false
  );
}

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;

  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

type WaveType = OscillatorType;

interface ToneOptions {
  freq: number;
  endFreq?: number;
  duration: number;
  delay?: number;
  type?: WaveType;
  volume?: number;
}

function playTone({
  freq,
  endFreq,
  duration,
  delay = 0,
  type = 'sine',
  volume = 0.14,
}: ToneOptions): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const start = ctx.currentTime + delay;
  const stop = start + duration;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), stop);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.012, duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0001, stop);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(start);
  osc.stop(stop + 0.01);
}

/**
 * Subtle tactile click for UI buttons and controls.
 */
export function playClick(): void {
  playTone({
    freq: 520,
    endFreq: 240,
    duration: 0.04,
    type: 'triangle',
    volume: 0.09,
  });
}

/**
 * Extra-light tap for in-app keyboard keys.
 */
export function playKeyTick(): void {
  playTone({
    freq: 680,
    endFreq: 420,
    duration: 0.025,
    type: 'sine',
    volume: 0.06,
  });
}

/**
 * Uplifting chime for solving a riddle/prompt or answering trivia correctly.
 */
export function playWin(): void {
  const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
  notes.forEach((freq, i) => {
    playTone({
      freq,
      duration: i === notes.length - 1 ? 0.28 : 0.14,
      delay: i * 0.065,
      type: 'triangle',
      volume: 0.15,
    });
  });
}

/**
 * Classic trivia fail buzzer for wrong answers or invalid guesses.
 */
export function playWrong(): void {
  playTone({
    freq: 185,
    endFreq: 165,
    duration: 0.14,
    delay: 0,
    type: 'sawtooth',
    volume: 0.1,
  });
  playTone({
    freq: 185,
    endFreq: 165,
    duration: 0.14,
    delay: 0,
    type: 'triangle',
    volume: 0.08,
  });
  playTone({
    freq: 140,
    endFreq: 98,
    duration: 0.32,
    delay: 0.13,
    type: 'sawtooth',
    volume: 0.11,
  });
  playTone({
    freq: 140,
    endFreq: 98,
    duration: 0.32,
    delay: 0.13,
    type: 'triangle',
    volume: 0.09,
  });
}

/**
 * Crisp countdown tick for the final seconds of a round timer.
 */
export function playTick(urgent = false): void {
  playTone({
    freq: urgent ? 980 : 820,
    endFreq: urgent ? 720 : 620,
    duration: 0.04,
    type: 'sine',
    volume: urgent ? 0.12 : 0.08,
  });
}

/**
 * Double-tone chime when the round timer expires.
 */
export function playTimeUp(): void {
  playTone({
    freq: 440,
    endFreq: 392,
    duration: 0.16,
    delay: 0,
    type: 'triangle',
    volume: 0.13,
  });
  playTone({
    freq: 330,
    endFreq: 262,
    duration: 0.26,
    delay: 0.14,
    type: 'triangle',
    volume: 0.13,
  });
}

/**
 * Sparkly ascending chime when activating a trivia power-up.
 */
export function playPowerUp(): void {
  const notes = [440, 587.33, 880, 1174.66];
  notes.forEach((freq, i) => {
    playTone({
      freq,
      duration: 0.12,
      delay: i * 0.045,
      type: 'sine',
      volume: 0.12,
    });
  });
}

/**
 * Soft bell when a new riddle clue or word hint is revealed.
 */
export function playClue(): void {
  playTone({
    freq: 698.46, // F5
    duration: 0.18,
    delay: 0,
    type: 'sine',
    volume: 0.11,
  });
  playTone({
    freq: 880, // A5
    duration: 0.22,
    delay: 0.08,
    type: 'sine',
    volume: 0.1,
  });
}

/**
 * Playful pop for lobby emoji reactions.
 */
export function playReaction(): void {
  playTone({
    freq: 460,
    endFreq: 920,
    duration: 0.09,
    type: 'sine',
    volume: 0.09,
  });
}

/**
 * Friendly chime when a round or game starts.
 */
export function playJoin(): void {
  playTone({ freq: 523.25, duration: 0.12, delay: 0, type: 'triangle', volume: 0.11 });
  playTone({ freq: 659.25, duration: 0.18, delay: 0.08, type: 'triangle', volume: 0.11 });
}

/**
 * Celebratory fanfare for final podium standings.
 */
export function playVictory(): void {
  const fanfare = [
    { freq: 523.25, delay: 0, duration: 0.14 },
    { freq: 659.25, delay: 0.1, duration: 0.14 },
    { freq: 783.99, delay: 0.2, duration: 0.14 },
    { freq: 1046.5, delay: 0.32, duration: 0.42 },
    { freq: 783.99, delay: 0.32, duration: 0.42 },
  ];
  for (const n of fanfare) {
    playTone({
      freq: n.freq,
      duration: n.duration,
      delay: n.delay,
      type: 'triangle',
      volume: 0.13,
    });
  }
}

/**
 * Installs listeners to unlock Web Audio on first gesture and play a subtle
 * click only when an actual button is clicked (skipping the in-app keyboard,
 * which plays its own key ticks).
 */
export function initGlobalClickSound(): () => void {
  if (typeof window === 'undefined') return () => {};

  const unlockAudio = () => {
    if (!muted) getAudioContext();
  };

  const onClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    // Skip in-app keyboard (handles its own key ticks)
    if (target.closest('[data-sound-keyboard="true"]')) {
      return;
    }

    const button = target.closest(
      'button, input[type="submit"], input[type="button"]'
    ) as HTMLButtonElement | HTMLInputElement | null;

    if (!button) return;
    if (button.disabled) return;
    if (button.getAttribute('aria-disabled') === 'true') return;
    if (button.dataset.noClickSound === 'true') return;

    playClick();
  };

  window.addEventListener('pointerdown', unlockAudio, { passive: true, capture: true });
  window.addEventListener('click', onClick, { passive: true, capture: true });
  return () => {
    window.removeEventListener('pointerdown', unlockAudio, { capture: true });
    window.removeEventListener('click', onClick, { capture: true });
  };
}

/**
 * Plays countdown ticks during the final 5 seconds and a time-up chime at 0.
 */
export function useCountdownAudio(
  secondsLeft: number,
  active: boolean,
  resetKey: unknown
): void {
  const lastTickRef = useRef<number | null>(null);
  const timeUpPlayedRef = useRef(false);

  useEffect(() => {
    lastTickRef.current = null;
    timeUpPlayedRef.current = false;
  }, [resetKey]);

  useEffect(() => {
    if (!active) return;
    if (secondsLeft > 0 && secondsLeft <= 5 && lastTickRef.current !== secondsLeft) {
      lastTickRef.current = secondsLeft;
      playTick(secondsLeft <= 2);
    } else if (
      secondsLeft === 0 &&
      lastTickRef.current !== null &&
      !timeUpPlayedRef.current
    ) {
      timeUpPlayedRef.current = true;
      playTimeUp();
    }
  }, [secondsLeft, active]);
}
