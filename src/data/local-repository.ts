import { calculateXp, type XpTransaction } from "@/domain/reward-rules";
import type { ActivitySession, Profile, Reflection, Repository } from "./repository";

const stores = ["profile", "sessions", "xp", "reflections"] as const;
type Store = (typeof stores)[number];
const profileKey = "current";

function result<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function transactionFinished(transaction: IDBTransaction) {
  return new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error("Storage transaction aborted."));
  });
}

export class LocalRepository implements Repository {
  private open() {
    const request = indexedDB.open("brain-mate", 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore("profile");
      request.result.createObjectStore("sessions", { keyPath: "id" });
      request.result.createObjectStore("xp", { keyPath: ["userId", "sourceType", "sourceId"] });
      request.result.createObjectStore("reflections", { keyPath: "id" });
    };
    return result(request);
  }

  private async transact<T>(
    storeNames: readonly Store[],
    mode: IDBTransactionMode,
    operation: (transaction: IDBTransaction) => Promise<T>,
  ) {
    const database = await this.open();
    try {
      const transaction = database.transaction([...storeNames], mode);
      const finished = transactionFinished(transaction);
      try {
        const value = await operation(transaction);
        await finished;
        return value;
      } catch (error) {
        try {
          transaction.abort();
        } catch {
          // The transaction may already have aborted.
        }
        await finished.catch(() => undefined);
        throw error;
      }
    } finally {
      database.close();
    }
  }

  getProfile() {
    return this.transact(["profile"], "readonly", async (transaction) =>
      (await result<Profile | undefined>(transaction.objectStore("profile").get(profileKey))) ?? null);
  }

  createProfile(input: Omit<Profile, "id">) {
    return this.transact(["profile"], "readwrite", async (transaction) => {
      const store = transaction.objectStore("profile");
      const existing = await result<Profile | undefined>(store.get(profileKey));
      if (existing) return existing;
      const profile = { ...input, id: crypto.randomUUID() };
      await result(store.add(profile, profileKey));
      return profile;
    });
  }

  async saveProfile(profile: Profile) {
    await this.transact(["profile"], "readwrite", (transaction) =>
      result(transaction.objectStore("profile").put(profile, profileKey)));
  }

  getSession(id: string) {
    return this.transact(["sessions"], "readonly", async (transaction) =>
      (await result<ActivitySession | undefined>(transaction.objectStore("sessions").get(id))) ?? null);
  }

  async createSession(input: Omit<ActivitySession, "id" | "status" | "finishedAt">) {
    const session: ActivitySession = {
      ...input,
      id: crypto.randomUUID(),
      status: "in_progress",
      finishedAt: null,
    };
    await this.transact(["sessions"], "readwrite", (transaction) =>
      result(transaction.objectStore("sessions").add(session)));
    return session;
  }

  async saveSession(session: ActivitySession) {
    await this.transact(["sessions"], "readwrite", async (transaction) => {
      const store = transaction.objectStore("sessions");
      const current = await result<ActivitySession | undefined>(store.get(session.id));
      if (!current || current.userId !== session.userId) throw new Error("Session owner mismatch.");
      if (current.status !== session.status || current.finishedAt !== session.finishedAt) {
        throw new Error("Use finishSession to change the final status of a session.");
      }
      await result(store.put(session));
    });
  }

  finishSession(session: ActivitySession & { finishedAt: string }, timezone: string) {
    return this.transact(["sessions", "xp"], "readwrite", async (transaction) => {
      const sessions = transaction.objectStore("sessions");
      const xp = transaction.objectStore("xp");
      const current = await result<ActivitySession | undefined>(sessions.get(session.id));
      if (!current || current.userId !== session.userId || session.status === "in_progress") {
        throw new Error("Cannot finalize this session.");
      }
      if (current.status !== "in_progress") return { transactions: [], dailyLimitReached: false };

      const ledger = await result<XpTransaction[]>(xp.getAll());
      const award = calculateXp(session, ledger, timezone);
      await Promise.all([
        result(sessions.put(session)),
        ...award.transactions.map((entry) => result(xp.add(entry))),
      ]);
      return award;
    });
  }

  getRecords() {
    return this.transact(["profile", "sessions", "xp"], "readonly", async (transaction) => {
      const [profile, sessions, xp] = await Promise.all([
        result<Profile | undefined>(transaction.objectStore("profile").get(profileKey)),
        result<ActivitySession[]>(transaction.objectStore("sessions").getAll()),
        result<XpTransaction[]>(transaction.objectStore("xp").getAll()),
      ]);
      return { profile: profile ?? null, sessions, xp };
    });
  }

  async addReflection(input: Omit<Reflection, "id">) {
    const reflection = { ...input, id: crypto.randomUUID() };
    await this.transact(["reflections"], "readwrite", (transaction) =>
      result(transaction.objectStore("reflections").add(reflection)));
    return reflection;
  }

  async exportData() {
    return this.transact(stores, "readonly", async (transaction) => {
      const [profile, sessions, xp, reflections] = await Promise.all([
        result<Profile | undefined>(transaction.objectStore("profile").get(profileKey)),
        result<ActivitySession[]>(transaction.objectStore("sessions").getAll()),
        result<XpTransaction[]>(transaction.objectStore("xp").getAll()),
        result<Reflection[]>(transaction.objectStore("reflections").getAll()),
      ]);
      return { profile: profile ?? null, sessions, xp, reflections };
    });
  }

  async clearData() {
    await this.transact(stores, "readwrite", (transaction) =>
      Promise.all(stores.map((store) => result(transaction.objectStore(store).clear()))));
  }
}

export const localRepository = new LocalRepository();
