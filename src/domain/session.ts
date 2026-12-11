export const abandonmentMs = 24 * 60 * 60 * 1000;
export type SessionStatus = "in_progress" | "completed" | "partial" | "abandoned";
export type Score = 1 | 2 | 3 | 4 | 5;
export type Readiness = "ready" | "unsure" | "not_ready";

interface SessionProgress {
  startedAt: number;
  now: number;
  plannedSeconds: number;
  activeSeconds: number;
  ending: "running" | "reached_last_step" | "ended_early";
}

export function sessionStatus(progress: SessionProgress): SessionStatus {
  if (progress.now - progress.startedAt >= abandonmentMs) return "abandoned";
  if (progress.ending === "running") return "in_progress";
  if (progress.ending === "reached_last_step" && progress.activeSeconds * 2 >= progress.plannedSeconds) {
    return "completed";
  }
  return "partial";
}
