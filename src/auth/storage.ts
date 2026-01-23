import * as fs from "fs";
import * as path from "path";
import { CONFIG_DIR, AUTH_FILE } from "../constants.js";
import type { StoredCredentials } from "../types.js";

function ensureConfigDir(): void {
  if (!fs.existsSync(CONFIG_DIR)) {
    fs.mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 });
  }
}

export function loadCredentials(): StoredCredentials | null {
  if (!fs.existsSync(AUTH_FILE)) {
    return null;
  }

  try {
    const content = fs.readFileSync(AUTH_FILE, "utf-8");
    const data = JSON.parse(content) as StoredCredentials;

    if (!data.refreshToken) {
      return null;
    }

    return data;
  } catch {
    return null;
  }
}

export function saveCredentials(credentials: StoredCredentials): void {
  ensureConfigDir();

  const content = JSON.stringify(credentials, null, 2);
  fs.writeFileSync(AUTH_FILE, content, { encoding: "utf-8", mode: 0o600 });
}

export function deleteCredentials(): boolean {
  if (!fs.existsSync(AUTH_FILE)) {
    return false;
  }

  try {
    fs.unlinkSync(AUTH_FILE);
    return true;
  } catch {
    return false;
  }
}

export function hasCredentials(): boolean {
  return loadCredentials() !== null;
}

export function getConfigDir(): string {
  return CONFIG_DIR;
}

export function getAuthFilePath(): string {
  return AUTH_FILE;
}
