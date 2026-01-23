import { deleteCredentials, hasCredentials } from "../auth/storage.js";

export interface LogoutResult {
  success: boolean;
  message: string;
}

export function performLogout(): LogoutResult {
  if (!hasCredentials()) {
    return {
      success: false,
      message: "Not currently authenticated.",
    };
  }

  const deleted = deleteCredentials();

  if (deleted) {
    return {
      success: true,
      message: "Successfully logged out. Credentials have been deleted.",
    };
  }

  return {
    success: false,
    message: "Failed to delete credentials.",
  };
}

export function formatLogoutResult(result: LogoutResult): string {
  if (result.success) {
    return `## Logged Out ✅\n\n${result.message}\n\nTo authenticate again, run:\n\`\`\`\nantigravity-image-mcp --login\n\`\`\``;
  }

  return `## Logout Failed ❌\n\n${result.message}`;
}
