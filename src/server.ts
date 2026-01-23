import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { VALID_ASPECT_RATIOS } from "./core/provider-types.js";
import { getProviderIds } from "./providers/registry.js";
import { executeGenerateImage } from "./tools/generate-image.js";
import {
  getAuthStatus,
  formatAuthStatus,
  getAuthLogin,
  formatAuthLogin,
  getAuthLogout,
  formatAuthLogout,
  getQuotaStatus,
  formatQuotaStatus,
} from "./tools/auth.js";

export async function startServer(): Promise<void> {
  const server = new McpServer({
    name: "antigravity-image",
    version: "1.0.0",
  });

  server.tool(
    "generate_image",
    "Generate images using AI. Supports multiple providers (Antigravity/Gemini, OpenAI DALL-E, etc.). Use 'model' parameter to specify provider:model format.",
    {
      prompt: z.string().describe("Description of the image to generate or editing instruction"),
      model: z
        .string()
        .optional()
        .describe(
          "Model specification in 'provider:model' format (e.g., 'openai:dall-e-3', 'antigravity:gemini-3-pro-image'). " +
          "Defaults to DEFAULT_IMAGE_PROVIDER:DEFAULT_IMAGE_MODEL environment variables, or 'antigravity:gemini-3-pro-image'."
        ),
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
        .describe("Session ID for character consistency across generations (Antigravity only)"),
    },
    async (args) => {
      const result = await executeGenerateImage(args);
      return {
        content: [{ type: "text" as const, text: result.message }],
      };
    }
  );

  server.tool(
    "auth_status",
    "Check authentication status for an image generation provider",
    {
      provider: z
        .string()
        .optional()
        .describe(`Provider to check. Options: ${getProviderIds().join(", ")}. Default: antigravity`),
    },
    async (args) => {
      const status = await getAuthStatus(args.provider);
      return {
        content: [{ type: "text" as const, text: formatAuthStatus(status) }],
      };
    }
  );

  server.tool(
    "auth_login",
    "Get instructions for authenticating with an image generation provider",
    {
      provider: z
        .string()
        .optional()
        .describe(`Provider to authenticate. Options: ${getProviderIds().join(", ")}. Default: antigravity`),
    },
    async (args) => {
      const result = await getAuthLogin(args.provider);
      return {
        content: [{ type: "text" as const, text: formatAuthLogin(result) }],
      };
    }
  );

  server.tool(
    "auth_logout",
    "Log out and delete stored credentials for an image generation provider",
    {
      provider: z
        .string()
        .optional()
        .describe(`Provider to log out. Options: ${getProviderIds().join(", ")}. Default: antigravity`),
    },
    async (args) => {
      const result = await getAuthLogout(args.provider);
      return {
        content: [{ type: "text" as const, text: formatAuthLogout(result) }],
      };
    }
  );

  server.tool(
    "quota_status",
    "Check rate limit and quota status for an image generation provider",
    {
      provider: z
        .string()
        .optional()
        .describe(`Provider to check. Options: ${getProviderIds().join(", ")}. Default: antigravity`),
    },
    async (args) => {
      const status = await getQuotaStatus(args.provider);
      return {
        content: [{ type: "text" as const, text: formatQuotaStatus(status) }],
      };
    }
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}
