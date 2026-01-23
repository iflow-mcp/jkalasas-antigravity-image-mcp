import { loadCredentials, getAuthFilePath } from "../auth/storage.js";

export interface AuthStatusResult {
  authenticated: boolean;
  email?: string;
  projectId?: string;
  configPath: string;
  createdAt?: number;
  message: string;
}

export function getAuthStatus(): AuthStatusResult {
  const configPath = getAuthFilePath();
  const credentials = loadCredentials();

  if (!credentials) {
    return {
      authenticated: false,
      configPath,
      message: `Not authenticated. Run the auth_login tool or use CLI: antigravity-image-mcp --login`,
    };
  }

  const createdDate = credentials.createdAt
    ? new Date(credentials.createdAt).toLocaleDateString()
    : "Unknown";

  return {
    authenticated: true,
    email: credentials.email,
    projectId: credentials.projectId,
    configPath,
    createdAt: credentials.createdAt,
    message: `Authenticated as ${credentials.email || "Unknown"} (since ${createdDate})`,
  };
}

export function formatAuthStatus(status: AuthStatusResult): string {
  const lines: string[] = [];

  if (status.authenticated) {
    lines.push("## Authentication Status: ✅ Authenticated\n");
    lines.push(`**Email:** ${status.email || "Unknown"}`);
    lines.push(`**Project ID:** \`${status.projectId || "Unknown"}\``);
    if (status.createdAt) {
      lines.push(`**Authenticated:** ${new Date(status.createdAt).toLocaleString()}`);
    }
  } else {
    lines.push("## Authentication Status: ❌ Not Authenticated\n");
    lines.push("Run the `auth_login` tool to authenticate with Google.");
    lines.push("\nAlternatively, use the CLI:");
    lines.push("```");
    lines.push("antigravity-image-mcp --login");
    lines.push("```");
  }

  lines.push(`\n**Config file:** \`${status.configPath}\``);

  return lines.join("\n");
}
