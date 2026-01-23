import { runOAuthFlow, buildAuthorizationUrl } from "../auth/oauth.js";
import { hasCredentials } from "../auth/storage.js";
import type { LoginResult } from "../auth/oauth.js";

export interface LoginToolResult {
  success: boolean;
  message: string;
  email?: string;
  projectId?: string;
  authUrl?: string;
}

export async function performLogin(): Promise<LoginToolResult> {
  if (hasCredentials()) {
    return {
      success: true,
      message:
        "Already authenticated. Use auth_logout first if you want to re-authenticate.",
    };
  }

  const result = await runOAuthFlow();

  if (result.success) {
    return {
      success: true,
      message: `Successfully authenticated as ${result.email || "Unknown"}`,
      email: result.email,
      projectId: result.projectId,
    };
  }

  return {
    success: false,
    message: `Authentication failed: ${result.error}`,
  };
}

export function getLoginUrl(): { url: string; message: string } {
  const { url } = buildAuthorizationUrl();
  return {
    url,
    message: `Open this URL in your browser to authenticate:\n\n${url}\n\nNote: The MCP server cannot run an interactive OAuth flow. Please use the CLI instead:\n\`antigravity-image-mcp --login\``,
  };
}

export function formatLoginResult(result: LoginToolResult): string {
  if (result.success) {
    const lines = ["## Authentication Successful ✅\n"];
    if (result.email) {
      lines.push(`**Email:** ${result.email}`);
    }
    if (result.projectId) {
      lines.push(`**Project ID:** \`${result.projectId}\``);
    }
    lines.push("\nYou can now use the `generate_image` tool.");
    return lines.join("\n");
  }

  return `## Authentication Failed ❌\n\n${result.message}\n\nPlease try again using the CLI:\n\`\`\`\nantigravity-image-mcp --login\n\`\`\``;
}
