export interface Timer {
  startedAt: number;
  plannedEndAt: number;
  pausedAt: number | null;
  pausedDurationMs: number;
}

export function startTimer(now: number, durationSeconds: number): Timer {
  if (!Number.isSafeInteger(durationSeconds) || durationSeconds < 0) {
    throw new RangeError("Duration must be a non-negative integer.");
  }
  return {
    startedAt: now,
    plannedEndAt: now + durationSeconds * 1000,
    pausedAt: null,
    pausedDurationMs: 0,
  };
}

export function remainingSeconds(timer: Timer, now: number) {
  const at = Math.max(timer.startedAt, timer.pausedAt ?? now);
  return Math.max(0, Math.ceil((timer.plannedEndAt - at) / 1000));
}

export function activeSeconds(timer: Timer, now: number) {
  const at = Math.min(timer.plannedEndAt, timer.pausedAt ?? now);
  return Math.max(0, Math.floor((at - timer.startedAt - timer.pausedDurationMs) / 1000));
}

export function pauseTimer(timer: Timer, now: number): Timer {
  if (timer.pausedAt !== null || remainingSeconds(timer, now) === 0) return timer;
  return { ...timer, pausedAt: Math.max(now, timer.startedAt) };
}

export function resumeTimer(timer: Timer, now: number): Timer {
  if (timer.pausedAt === null) return timer;
  const addedPause = Math.max(0, now - timer.pausedAt);
  return {
    ...timer,
    pausedAt: null,
    pausedDurationMs: timer.pausedDurationMs + addedPause,
    plannedEndAt: timer.plannedEndAt + addedPause,
  };
}
