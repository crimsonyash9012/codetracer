/**
 * Short-term memory for the AI coach: one session per user and problem.
 *
 * LLM APIs are stateless, so whatever the model should know has to be in every
 * request. Remembering things here keeps that small, and lets repeated questions
 * be answered without calling the model at all. In-memory only, like presence
 * tracking: a restart simply starts a fresh conversation.
 */

export interface CoachTurn {
  role: "user" | "assistant";
  content: string;
}

export type Heat = 1 | 2 | 3;

const SESSION_TTL_MS = 2 * 60 * 60 * 1000;
const MAX_SESSIONS = 5000;
const MAX_CACHED_REPLIES = 30;
// History grows to the maximum and is then cut back in one go. Dropping one turn per
// message would change the start of the prompt every time and defeat Groq's prefix cache.
const HISTORY_MAX = 10;
const HISTORY_KEEP = 4;

export class CoachSession {
  history: CoachTurn[] = [];
  replies = new Map<string, string>();
  /** Goes up with begging, hints and wrong attempts, down with progress. */
  annoyance = 0;
  codeHash = "";
  helpOnThisCode = 0;
  /** Code version that already got a visualization. */
  visualizedHash = "";
  cannedCount = 0;
  busy = false;
  lastUsed = Date.now();

  get heat(): Heat {
    if (this.annoyance >= 6) return 3;
    return this.annoyance >= 3 ? 2 : 1;
  }

  /** New code earns a fresh set of hints. */
  noteCode(hash: string): void {
    if (hash === this.codeHash) return;
    this.codeHash = hash;
    this.helpOnThisCode = 0;
  }

  annoy(amount: number): void {
    this.annoyance = Math.max(0, Math.min(10, this.annoyance + amount));
  }

  remember(question: string, reply: string): void {
    this.history.push({ role: "user", content: question }, { role: "assistant", content: reply });
    if (this.history.length > HISTORY_MAX) this.history = this.history.slice(-HISTORY_KEEP);
  }

  cacheReply(key: string, reply: string): void {
    this.replies.set(key, reply);
    if (this.replies.size > MAX_CACHED_REPLIES) {
      this.replies.delete(this.replies.keys().next().value as string);
    }
  }

  /** Clearing the chat forgets the conversation, not how often the user begged. */
  clearConversation(): void {
    this.history = [];
    this.replies.clear();
  }
}

const sessions = new Map<string, CoachSession>();

const sessionKey = (userId: number, problemId: string) => `${userId}:${problemId}`;

export function getCoachSession(userId: number, problemId: string): CoachSession {
  const key = sessionKey(userId, problemId);
  const now = Date.now();
  let session = sessions.get(key);
  if (!session || now - session.lastUsed > SESSION_TTL_MS) session = new CoachSession();
  session.lastUsed = now;

  // Re-inserting keeps the map ordered from least to most recently used.
  sessions.delete(key);
  sessions.set(key, session);
  for (const [oldKey, old] of sessions) {
    if (sessions.size <= MAX_SESSIONS && now - old.lastUsed <= SESSION_TTL_MS) break;
    sessions.delete(oldKey);
  }
  return session;
}

export function clearCoachConversation(userId: number, problemId: string): void {
  sessions.get(sessionKey(userId, problemId))?.clearConversation();
}

// --------------------------------------------------------------- rate limit

const WINDOW_MS = 60 * 1000;
const MAX_MESSAGES_PER_WINDOW = 8;
const recentMessages = new Map<number, number[]>();

/** Counts one message for the user and says whether it is still within the limit. */
export function takeMessageSlot(userId: number): boolean {
  const cutoff = Date.now() - WINDOW_MS;
  const recent = (recentMessages.get(userId) ?? []).filter((time) => time > cutoff);
  const allowed = recent.length < MAX_MESSAGES_PER_WINDOW;
  if (allowed) recent.push(Date.now());

  recentMessages.delete(userId);
  recentMessages.set(userId, recent);
  for (const [id, times] of recentMessages) {
    if (times.length > 0 && times[times.length - 1] > cutoff) break;
    recentMessages.delete(id);
  }
  return allowed;
}
