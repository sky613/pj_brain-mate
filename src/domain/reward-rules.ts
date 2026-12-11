import type { SessionStatus } from "./session";

export const rewardRules = {
  reset: 30,
  breath: { 60: 10, 180: 15, 300: 20 },
  reflect: 15,
  story: 15,
  walk: 20,
  stand: 10,
  stretch: 10,
  focus: 20,
  firstActivity: 10,
  dailyLimit: 3,
} as const;

export type ActivityType = "reset" | "breath" | "reflect" | "story" | "move" | "focus";
export type Movement = "walk" | "stand" | "stretch";
export type BreathDuration = keyof typeof rewardRules.breath;

export interface ActivityReward {
  id: string;
  userId: string;
  type: ActivityType;
  status: SessionStatus;
  finishedAt: string;
  plannedSeconds: number;
  activeSeconds: number;
  answeredCount?: number;
  movement?: Movement;
}

export interface XpTransaction {
  userId: string;
  sourceType: ActivityType | "first_activity";
  sourceId: string;
  day: string;
  amount: number;
}

export function dayAt(instant: string, timezone: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(instant));
}

function baseReward(activity: ActivityReward) {
  switch (activity.type) {
    case "reset": return rewardRules.reset;
    case "breath": return rewardRules.breath[activity.plannedSeconds as BreathDuration] ?? 0;
    case "reflect": return (activity.answeredCount ?? 0) >= 1 ? rewardRules.reflect : 0;
    case "story": return activity.activeSeconds * 2 >= activity.plannedSeconds ? rewardRules.story : 0;
    case "move":
      if (activity.movement === "walk") return activity.activeSeconds >= 180 ? rewardRules.walk : 0;
      return activity.movement ? rewardRules[activity.movement] : 0;
    case "focus": return activity.activeSeconds >= 600 ? rewardRules.focus : 0;
  }
}

export function calculateXp(activity: ActivityReward, ledger: readonly XpTransaction[], timezone: string) {
  const transactions: XpTransaction[] = [];
  const amount = activity.status === "completed" ? baseReward(activity) : 0;
  if (!amount) return { transactions, dailyLimitReached: false };

  const { userId, type, id } = activity;
  const mine = ledger.filter((entry) => entry.userId === userId);
  if (mine.some((entry) => entry.sourceType === type && entry.sourceId === id)) {
    return { transactions, dailyLimitReached: false };
  }

  const day = dayAt(activity.finishedAt, timezone);
  const dailyLimitReached = mine.filter((entry) => entry.sourceType === type && entry.day === day).length >= rewardRules.dailyLimit;
  if (dailyLimitReached) return { transactions, dailyLimitReached };

  transactions.push({ userId, sourceType: type, sourceId: id, day, amount });
  if (!mine.some((entry) => entry.sourceType === "first_activity" && entry.sourceId === day)) {
    transactions.push({ userId, sourceType: "first_activity", sourceId: day, day, amount: rewardRules.firstActivity });
  }
  return { transactions, dailyLimitReached };
}

export function levelFromTotalXp(totalXp: number) {
  if (!Number.isFinite(totalXp) || totalXp < 0) return 1;
  // The cumulative cost of n level-ups is 100n + 25n(n - 1)/2.
  return Math.floor((Math.sqrt(49 + 0.32 * totalXp) - 7) / 2) + 1;
}
