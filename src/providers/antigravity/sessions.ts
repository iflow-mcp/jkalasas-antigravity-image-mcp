import * as fs from "fs/promises";
import { existsSync, mkdirSync } from "fs";
import * as path from "path";
import { SESSIONS_DIR } from "./constants.js";
import type { Content } from "./api/types.js";

export interface Session {
  id: string;
  createdAt: number;
  updatedAt: number;
  history: Content[];
}

function getSessionPath(sessionId: string): string {
  const safeId = sessionId.replace(/[^a-zA-Z0-9_-]/g, "_");
  return path.join(SESSIONS_DIR, `${safeId}.json`);
}

function ensureSessionsDir(): void {
  if (!existsSync(SESSIONS_DIR)) {
    mkdirSync(SESSIONS_DIR, { recursive: true });
  }
}

export async function loadSession(sessionId: string): Promise<Session | null> {
  const sessionPath = getSessionPath(sessionId);

  if (!existsSync(sessionPath)) {
    return null;
  }

  try {
    const content = await fs.readFile(sessionPath, "utf-8");
    return JSON.parse(content) as Session;
  } catch {
    return null;
  }
}

export async function saveSession(session: Session): Promise<void> {
  ensureSessionsDir();
  const sessionPath = getSessionPath(session.id);
  session.updatedAt = Date.now();
  await fs.writeFile(sessionPath, JSON.stringify(session, null, 2), "utf-8");
}

export function createSession(sessionId: string): Session {
  return {
    id: sessionId,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    history: [],
  };
}

export function addMessageToSession(
  session: Session,
  role: "user" | "model",
  parts: Content["parts"]
): void {
  session.history.push({ role, parts });
  session.updatedAt = Date.now();
}

export function getSessionHistory(session: Session): Content[] {
  return session.history;
}

export async function listSessions(): Promise<string[]> {
  if (!existsSync(SESSIONS_DIR)) {
    return [];
  }

  try {
    const files = await fs.readdir(SESSIONS_DIR);
    return files
      .filter((f) => f.endsWith(".json"))
      .map((f) => f.replace(".json", ""));
  } catch {
    return [];
  }
}

export async function deleteSession(sessionId: string): Promise<boolean> {
  const sessionPath = getSessionPath(sessionId);

  if (!existsSync(sessionPath)) {
    return false;
  }

  try {
    await fs.unlink(sessionPath);
    return true;
  } catch {
    return false;
  }
}
