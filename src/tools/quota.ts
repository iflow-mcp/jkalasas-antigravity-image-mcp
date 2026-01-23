import { loadCredentials } from "../auth/storage.js";

export interface QuotaResult {
  authenticated: boolean;
  email?: string;
  message: string;
}

export function getQuotaStatus(): QuotaResult {
  const credentials = loadCredentials();

  if (!credentials) {
    return {
      authenticated: false,
      message: "Not authenticated. Run `auth_login` first.",
    };
  }

  return {
    authenticated: true,
    email: credentials.email,
    message: `Account: ${credentials.email || "Unknown"}\nStatus: Ready\nNote: Rate limits are enforced server-side. If you hit a limit, wait and retry.`,
  };
}

export function formatQuotaStatus(result: QuotaResult): string {
  if (!result.authenticated) {
    return `## Quota Status: ❌ Not Authenticated\n\n${result.message}`;
  }

  return `## Quota Status: ✅ Available\n\n**Account:** ${result.email || "Unknown"}\n**Status:** Ready to generate images\n\n> Note: Rate limits are enforced by Google's API. If you encounter a rate limit, the error message will indicate how long to wait.`;
}
