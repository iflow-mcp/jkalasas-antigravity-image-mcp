import * as path from "path";
import * as os from "os";

export const ANTIGRAVITY_CLIENT_ID = "1071006060591-tmhssin2h21lcre235vtolojh4g403ep.apps.googleusercontent.com";
export const ANTIGRAVITY_CLIENT_SECRET = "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";
export const OAUTH_PORT = 51122;
export const ANTIGRAVITY_REDIRECT_URI = `http://127.0.0.1:${OAUTH_PORT}/oauth-callback`;
export const ANTIGRAVITY_SCOPES = [
  "https://www.googleapis.com/auth/cloud-platform",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
  "https://www.googleapis.com/auth/cclog",
  "https://www.googleapis.com/auth/experimentsandconfigs",
];
export const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
export const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v1/userinfo?alt=json";

export const ANTIGRAVITY_ENDPOINT_DAILY = "https://daily-cloudcode-pa.sandbox.googleapis.com";
export const ANTIGRAVITY_ENDPOINT_AUTOPUSH = "https://autopush-cloudcode-pa.sandbox.googleapis.com";
export const ANTIGRAVITY_ENDPOINT_PROD = "https://cloudcode-pa.googleapis.com";

export const LOAD_CODE_ASSIST_ENDPOINTS = [
  ANTIGRAVITY_ENDPOINT_PROD,
  ANTIGRAVITY_ENDPOINT_DAILY,
  ANTIGRAVITY_ENDPOINT_AUTOPUSH,
];

export const GENERATE_IMAGE_ENDPOINTS = [
  ANTIGRAVITY_ENDPOINT_DAILY,
  ANTIGRAVITY_ENDPOINT_AUTOPUSH,
];

export const ANTIGRAVITY_DEFAULT_PROJECT_ID = "rising-fact-p41fc";

export const ANTIGRAVITY_HEADERS = {
  "User-Agent": "antigravity/1.11.5 linux/amd64",
  "X-Goog-Api-Client": "google-cloud-sdk vscode_cloudshelleditor/0.1",
  "Client-Metadata": '{"ideType":"IDE_UNSPECIFIED","platform":"PLATFORM_UNSPECIFIED","pluginType":"GEMINI"}',
};

export const SUPPORTED_MODELS = ["gemini-3-pro-image"] as const;
export type SupportedModel = (typeof SUPPORTED_MODELS)[number];
export const DEFAULT_MODEL: SupportedModel = "gemini-3-pro-image";

export const FETCH_TIMEOUT_MS = 10000;
export const GENERATE_TIMEOUT_MS = 120000;

const isWindows = os.platform() === "win32";

export const CONFIG_DIR = isWindows
  ? path.join(os.homedir(), "AppData", "Roaming", "antigravity-image-mcp")
  : path.join(os.homedir(), ".config", "antigravity-image-mcp");

export const AUTH_FILE = path.join(CONFIG_DIR, "auth.json");

const xdgCache = process.env.XDG_CACHE_HOME || path.join(os.homedir(), ".cache");
export const CACHE_DIR = isWindows
  ? path.join(os.homedir(), "AppData", "Local", "antigravity-image-mcp")
  : path.join(xdgCache, "antigravity-image-mcp");

export const SESSIONS_DIR = path.join(CACHE_DIR, "sessions");
