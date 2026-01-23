import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { VALID_ASPECT_RATIOS } from "./constants.js";
import { getAuthStatus, formatAuthStatus } from "./tools/auth-status.js";
import { getLoginUrl } from "./tools/auth-login.js";
import { performLogout, formatLogoutResult } from "./tools/auth-logout.js";
import { executeGenerateImage } from "./tools/generate-image.js";
import { getQuotaStatus, formatQuotaStatus } from "./tools/quota.js";

export async function startServer(): Promise<void> {
  const server = new McpServer({
    name: "antigravity-image",
    version: "1.0.0",
  });

  server.tool(
    "generate_image",
    "Generate images using Gemini 3 Pro Image model. Supports text-to-image, image editing, multiple outputs, and session-based character consistency.",
    {
      prompt: z.string().describe("Description of the image to generate or editing instruction"),
      aspect_ratio: z
        .enum(VALID_ASPECT_RATIOS)
        .optional()
        .describe("Aspect ratio: 1:1 (default), 16:9, 9:16, 3:4, 4:3, etc."),
      output_path: z
        .string()
        .optional()
        .describe("Custom directory for saving images. Default: current working directory"),
      file_name: z
        .string()
        .optional()
        .describe("Custom filename (with or without extension)"),
      input_image: z
        .string()
        .optional()
        .describe("Path to an existing image for editing"),
      count: z
        .number()
        .min(1)
        .max(4)
        .optional()
        .describe("Number of images to generate (1-4). Default: 1"),
      session_id: z
        .string()
        .optional()
        .describe("Session ID for character consistency across generations"),
    },
    async (args) => {
      const result = await executeGenerateImage(args);
      return {
        content: [{ type: "text" as const, text: result.message }],
      };
    }
  );

  server.tool(
    "antigravity_auth_status",
    "Check authentication status for the Antigravity API",
    {},
    async () => {
      const status = getAuthStatus();
      return {
        content: [{ type: "text" as const, text: formatAuthStatus(status) }],
      };
    }
  );

  server.tool(
    "antigravity_auth_login",
    "Get instructions for authenticating with Google. Note: Interactive OAuth requires CLI.",
    {},
    async () => {
      const { message } = getLoginUrl();
      return {
        content: [{ type: "text" as const, text: message }],
      };
    }
  );

  server.tool(
    "antigravity_auth_logout",
    "Log out and delete stored credentials",
    {},
    async () => {
      const result = performLogout();
      return {
        content: [{ type: "text" as const, text: formatLogoutResult(result) }],
      };
    }
  );

  server.tool(
    "antigravity_quota",
    "Check rate limit and quota status",
    {},
    async () => {
      const status = getQuotaStatus();
      return {
        content: [{ type: "text" as const, text: formatQuotaStatus(status) }],
      };
    }
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}
