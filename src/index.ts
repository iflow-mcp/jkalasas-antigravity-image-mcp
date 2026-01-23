#!/usr/bin/env node

import { startServer } from "./server.js";
import { runOAuthFlow } from "./providers/antigravity/auth/oauth.js";

async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.includes("--login") || args.includes("-l")) {
    console.log("Starting Antigravity Image MCP authentication...\n");

    const result = await runOAuthFlow();

    if (result.success) {
      console.log("\n✅ Authentication successful!");
      console.log(`   Email: ${result.email || "Unknown"}`);
      console.log(`   Project ID: ${result.projectId || "Unknown"}`);
      console.log("\nYou can now use the MCP server with any compatible client.");
      process.exit(0);
    } else {
      console.error(`\n❌ Authentication failed: ${result.error}`);
      process.exit(1);
    }
  }

  if (args.includes("--help") || args.includes("-h")) {
    console.log(`
antigravity-image-mcp - MCP server for AI image generation

Usage:
  antigravity-image-mcp           Start the MCP server (stdio transport)
  antigravity-image-mcp --login   Authenticate with Antigravity (Google OAuth)
  antigravity-image-mcp --help    Show this help message

Environment Variables:
  DEFAULT_IMAGE_PROVIDER  Default provider (antigravity, openai, etc.)
  DEFAULT_IMAGE_MODEL     Default model for the provider
  OPENAI_API_KEY          API key for OpenAI provider

MCP Tools:
  generate_image    Generate images from text prompts
  auth_status       Check authentication status
  auth_login        Get login instructions
  auth_logout       Delete stored credentials
  quota_status      Check rate limit status

Model Specification:
  Use 'provider:model' format in generate_image, e.g.:
    - antigravity:gemini-3-pro-image (default)
    - openai:dall-e-3

Configuration:
  Credentials: ~/.config/antigravity-image-mcp/auth.json
  Sessions:    ~/.cache/antigravity-image-mcp/sessions/
`);
    process.exit(0);
  }

  await startServer();
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
