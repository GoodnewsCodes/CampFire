import confetti from 'canvas-confetti';

/**
 * Fires a compact confetti burst for winning or solving a single round.
 */
export function fireRoundWinConfetti() {
  confetti({
    particleCount: 32,
    spread: 55,
    startVelocity: 28,
    scalar: 0.8,
    origin: { y: 0.65 },
  });
}

/**
 * Fires a tiny confetti burst for dashboard stat count-ups.
 */
export function fireTinyConfetti(xOrigin = 0.65) {
  confetti({
    particleCount: 14,
    spread: 40,
    startVelocity: 22,
    scalar: 0.65,
    origin: { x: xOrigin, y: 0.12 },
  });
}
