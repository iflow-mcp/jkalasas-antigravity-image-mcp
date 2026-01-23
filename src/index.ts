#!/usr/bin/env node

import { startServer } from "./server.js";
import { runOAuthFlow } from "./auth/oauth.js";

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
  antigravity-image-mcp --login   Authenticate with Google
  antigravity-image-mcp --help    Show this help message

MCP Tools:
  generate_image           Generate images from text prompts
  antigravity_auth_status  Check authentication status
  antigravity_auth_login   Get login instructions
  antigravity_auth_logout  Delete stored credentials
  antigravity_quota        Check rate limit status

Configuration:
  Credentials are stored in ~/.config/antigravity-image-mcp/auth.json
  Sessions are stored in ~/.cache/antigravity-image-mcp/sessions/
`);
    process.exit(0);
  }

  await startServer();
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
