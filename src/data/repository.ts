import type { ActivityReward, XpTransaction } from "@/domain/reward-rules";
import type { Readiness, Score } from "@/domain/session";
import type { Timer } from "@/domain/timer";

export type CharacterVariant = "pink" | "mint" | "yellow";

export interface Profile {
  id: string;
  characterName: string;
  characterVariant: CharacterVariant;
  purposes: string[];
  timezone: string;
  onboardedAt: string;
}

export interface ActivitySession extends Omit<ActivityReward, "finishedAt"> {
  label: string;
  startedAt: string;
  finishedAt: string | null;
  pausedSeconds: number;
  beforeScore: Score | null;
  afterScore: Score | null;
  readiness: Readiness | null;
  actualWorkStarted: boolean | null;
  workStartedSource: "focus" | "prompt" | null;
  workPromptShownAt?: string;
  origin: "guest" | "account";
  timer?: Timer;
  focusForId?: string;
}

export interface Reflection {
  id: string;
  sessionId: string;
  storyId?: string;
  kind: "self_talk" | "emotion_note" | "distraction_note" | "story_ending" | "idea_memo";
  text: string;
  createdAt: string;
}

export interface LocalRecords {
  profile: Profile | null;
  sessions: ActivitySession[];
  xp: XpTransaction[];
}

export interface Repository {
  getProfile(): Promise<Profile | null>;
  createProfile(profile: Omit<Profile, "id">): Promise<Profile>;
  saveProfile(profile: Profile): Promise<void>;
  getSession(id: string): Promise<ActivitySession | null>;
  createSession(session: Omit<ActivitySession, "id" | "status" | "finishedAt">): Promise<ActivitySession>;
  saveSession(session: ActivitySession): Promise<void>;
  finishSession(session: ActivitySession & { finishedAt: string }, timezone: string):
    Promise<{ transactions: XpTransaction[]; dailyLimitReached: boolean }>;
  getRecords(): Promise<LocalRecords>;
}
