import * as http from "http";
import * as crypto from "crypto";
import {
  ANTIGRAVITY_CLIENT_ID,
  ANTIGRAVITY_CLIENT_SECRET,
  ANTIGRAVITY_REDIRECT_URI,
  ANTIGRAVITY_SCOPES,
  OAUTH_PORT,
  GOOGLE_AUTH_URL,
  GOOGLE_TOKEN_URL,
  GOOGLE_USERINFO_URL,
  LOAD_CODE_ASSIST_ENDPOINTS,
  ANTIGRAVITY_HEADERS,
  ANTIGRAVITY_DEFAULT_PROJECT_ID,
  FETCH_TIMEOUT_MS,
} from "../constants.js";
import { saveCredentials } from "./storage.js";
import type { StoredCredentials, TokenResponse, UserInfo } from "../types.js";

function generatePKCE(): { verifier: string; challenge: string } {
  const verifier = crypto.randomBytes(32).toString("base64url");
  const challenge = crypto
    .createHash("sha256")
    .update(verifier)
    .digest("base64url");
  return { verifier, challenge };
}

function encodeState(payload: { verifier: string }): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodeState(state: string): { verifier: string } {
  const normalized = state.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized.padEnd(
    normalized.length + ((4 - (normalized.length % 4)) % 4),
    "="
  );
  const json = Buffer.from(padded, "base64").toString("utf8");
  const parsed = JSON.parse(json);
  if (typeof parsed.verifier !== "string") {
    throw new Error("Missing PKCE verifier in state");
  }
  return { verifier: parsed.verifier };
}

export function buildAuthorizationUrl(): { url: string; verifier: string } {
  const pkce = generatePKCE();
  const url = new URL(GOOGLE_AUTH_URL);
  url.searchParams.set("client_id", ANTIGRAVITY_CLIENT_ID);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", ANTIGRAVITY_REDIRECT_URI);
  url.searchParams.set("scope", ANTIGRAVITY_SCOPES.join(" "));
  url.searchParams.set("code_challenge", pkce.challenge);
  url.searchParams.set("code_challenge_method", "S256");
  url.searchParams.set("state", encodeState({ verifier: pkce.verifier }));
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");

  return { url: url.toString(), verifier: pkce.verifier };
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number = FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchProjectId(accessToken: string): Promise<string> {
  const loadHeaders = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
    "User-Agent": "google-api-nodejs-client/9.15.1",
    "X-Goog-Api-Client": "google-cloud-sdk vscode_cloudshelleditor/0.1",
    "Client-Metadata": ANTIGRAVITY_HEADERS["Client-Metadata"],
  };

  for (const baseEndpoint of LOAD_CODE_ASSIST_ENDPOINTS) {
    try {
      const url = `${baseEndpoint}/v1internal:loadCodeAssist`;
      const response = await fetchWithTimeout(url, {
        method: "POST",
        headers: loadHeaders,
        body: JSON.stringify({
          metadata: {
            ideType: "IDE_UNSPECIFIED",
            platform: "PLATFORM_UNSPECIFIED",
            pluginType: "GEMINI",
          },
        }),
      });

      if (!response.ok) {
        continue;
      }

      const data = (await response.json()) as {
        cloudaicompanionProject?: string | { id?: string };
      };

      if (
        typeof data.cloudaicompanionProject === "string" &&
        data.cloudaicompanionProject
      ) {
        return data.cloudaicompanionProject;
      }

      if (
        data.cloudaicompanionProject &&
        typeof data.cloudaicompanionProject === "object" &&
        typeof data.cloudaicompanionProject.id === "string"
      ) {
        return data.cloudaicompanionProject.id;
      }
    } catch {
      continue;
    }
  }

  return ANTIGRAVITY_DEFAULT_PROJECT_ID;
}

async function exchangeCodeForTokens(
  code: string,
  verifier: string
): Promise<{ refreshToken: string; accessToken: string }> {
  const response = await fetch(GOOGLE_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: ANTIGRAVITY_CLIENT_ID,
      client_secret: ANTIGRAVITY_CLIENT_SECRET,
      code,
      grant_type: "authorization_code",
      redirect_uri: ANTIGRAVITY_REDIRECT_URI,
      code_verifier: verifier,
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Token exchange failed: ${text}`);
  }

  const data = (await response.json()) as TokenResponse;

  if (!data.refresh_token) {
    throw new Error("No refresh token received");
  }

  return {
    refreshToken: data.refresh_token,
    accessToken: data.access_token,
  };
}

async function fetchUserInfo(accessToken: string): Promise<UserInfo> {
  const response = await fetch(GOOGLE_USERINFO_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!response.ok) {
    return {};
  }

  return (await response.json()) as UserInfo;
}

export interface LoginResult {
  success: boolean;
  email?: string;
  projectId?: string;
  error?: string;
}

export async function runOAuthFlow(): Promise<LoginResult> {
  return new Promise((resolve) => {
    const { url, verifier } = buildAuthorizationUrl();

    const server = http.createServer(async (req, res) => {
      if (!req.url?.startsWith("/oauth-callback")) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }

      const urlObj = new URL(req.url, `http://127.0.0.1:${OAUTH_PORT}`);
      const code = urlObj.searchParams.get("code");
      const state = urlObj.searchParams.get("state");
      const error = urlObj.searchParams.get("error");

      if (error) {
        res.writeHead(400, { "Content-Type": "text/html" });
        res.end(`
          <html>
            <body style="font-family: system-ui; padding: 40px; text-align: center;">
              <h1 style="color: #dc2626;">Authentication Failed</h1>
              <p>Error: ${error}</p>
              <p>You can close this window.</p>
            </body>
          </html>
        `);
        server.close();
        resolve({ success: false, error });
        return;
      }

      if (!code || !state) {
        res.writeHead(400, { "Content-Type": "text/html" });
        res.end(`
          <html>
            <body style="font-family: system-ui; padding: 40px; text-align: center;">
              <h1 style="color: #dc2626;">Invalid Callback</h1>
              <p>Missing code or state parameter.</p>
              <p>You can close this window.</p>
            </body>
          </html>
        `);
        server.close();
        resolve({ success: false, error: "Missing code or state" });
        return;
      }

      try {
        const decoded = decodeState(state);
        if (decoded.verifier !== verifier) {
          throw new Error("State mismatch");
        }

        const tokens = await exchangeCodeForTokens(code, verifier);
        const userInfo = await fetchUserInfo(tokens.accessToken);
        const projectId = await fetchProjectId(tokens.accessToken);

        const credentials: StoredCredentials = {
          refreshToken: tokens.refreshToken,
          projectId,
          email: userInfo.email,
          createdAt: Date.now(),
        };

        saveCredentials(credentials);

        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(`
          <html>
            <body style="font-family: system-ui; padding: 40px; text-align: center;">
              <h1 style="color: #16a34a;">Authentication Successful!</h1>
              <p>Logged in as: <strong>${userInfo.email || "Unknown"}</strong></p>
              <p>Project ID: <code>${projectId}</code></p>
              <p>You can close this window and return to your terminal.</p>
            </body>
          </html>
        `);

        server.close();
        resolve({
          success: true,
          email: userInfo.email,
          projectId,
        });
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        res.writeHead(500, { "Content-Type": "text/html" });
        res.end(`
          <html>
            <body style="font-family: system-ui; padding: 40px; text-align: center;">
              <h1 style="color: #dc2626;">Authentication Error</h1>
              <p>${errorMsg}</p>
              <p>You can close this window.</p>
            </body>
          </html>
        `);
        server.close();
        resolve({ success: false, error: errorMsg });
      }
    });

    server.on("error", (err: NodeJS.ErrnoException) => {
      if (err.code === "EADDRINUSE") {
        resolve({
          success: false,
          error: `Port ${OAUTH_PORT} is already in use. Please close any application using this port and try again.`,
        });
      } else {
        resolve({ success: false, error: err.message });
      }
    });

    server.listen(OAUTH_PORT, "127.0.0.1", async () => {
      console.log(`\nOpening browser for authentication...`);
      console.log(`If browser doesn't open, visit: ${url}\n`);

      try {
        const open = await import("open");
        await open.default(url);
      } catch {
        console.log(`Please open this URL in your browser:\n${url}\n`);
      }
    });
  });
}
