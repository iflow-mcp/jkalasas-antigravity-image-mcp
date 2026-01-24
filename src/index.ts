#!/usr/bin/env node

import { startServer } from "./server.js";
import { getProvider, getProviderIds } from "./providers/registry.js";
import { parseModelSpec, DEFAULT_PROVIDER } from "./core/model-spec.js";

function getProviderArg(args: string[]): string | undefined {
  const providerIndex = args.findIndex((arg) => arg === "--provider" || arg === "-p");
  if (providerIndex !== -1 && args[providerIndex + 1]) {
    return args[providerIndex + 1];
  }

  const providerEqualsArg = args.find((arg) => arg.startsWith("--provider="));
  if (providerEqualsArg) {
    return providerEqualsArg.split("=")[1];
  }

  return undefined;
}

async function handleLogin(providerInput?: string): Promise<void> {
  const providerId = providerInput
    ? parseModelSpec(providerInput).providerId
    : process.env.DEFAULT_IMAGE_PROVIDER || DEFAULT_PROVIDER;

  const availableProviders = getProviderIds();
  if (!availableProviders.includes(providerId)) {
    console.error(`❌ Unknown provider: "${providerId}"`);
    console.error(`   Available providers: ${availableProviders.join(", ")}`);
    process.exit(1);
  }

  const provider = getProvider(providerId);
  console.log(`Starting ${provider.displayName} authentication...\n`);

  if (provider.capabilities.interactiveLogin && provider.runInteractiveLogin) {
    const result = await provider.runInteractiveLogin();

    if (result.success) {
      console.log("\n✅ Authentication successful!");
      if (result.email) {
        console.log(`   Email: ${result.email}`);
      }
      if (result.message) {
        console.log(`   ${result.message}`);
      }
      console.log("\nYou can now use the MCP server with any compatible client.");
      process.exit(0);
    } else {
      console.error(`\n❌ Authentication failed: ${result.error || "Unknown error"}`);
      process.exit(1);
    }
  } else if (provider.authLogin) {
    const result = await provider.authLogin();
    console.log(result.message);
    process.exit(result.success ? 0 : 1);
  } else {
    console.log(`The ${provider.displayName} provider does not require interactive login.`);
    console.log("\nIt uses API keys from environment variables.");

    if (providerId === "openai") {
      console.log("\nTo authenticate with OpenAI:");
      console.log("  export OPENAI_API_KEY=sk-...");
    }

    process.exit(0);
  }
}

async function handleAuthStatus(providerInput?: string): Promise<void> {
  const providerId = providerInput
    ? parseModelSpec(providerInput).providerId
    : process.env.DEFAULT_IMAGE_PROVIDER || DEFAULT_PROVIDER;

  const availableProviders = getProviderIds();
  if (!availableProviders.includes(providerId)) {
    console.error(`❌ Unknown provider: "${providerId}"`);
    console.error(`   Available providers: ${availableProviders.join(", ")}`);
    process.exit(1);
  }

  const provider = getProvider(providerId);

  if (provider.authStatus) {
    const status = await provider.authStatus();
    console.log(`${provider.displayName} Authentication Status:\n`);
    console.log(status.message);
    process.exit(status.authenticated ? 0 : 1);
  } else {
    console.log(`The ${provider.displayName} provider does not support auth status checks.`);
    process.exit(0);
  }
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const providerArg = getProviderArg(args);

  if (args.includes("--login") || args.includes("-l")) {
    await handleLogin(providerArg);
    return;
  }

  if (args.includes("--status") || args.includes("-s")) {
    await handleAuthStatus(providerArg);
    return;
  }

  if (args.includes("--logout")) {
    const providerId = providerArg || process.env.DEFAULT_IMAGE_PROVIDER || DEFAULT_PROVIDER;
    const provider = getProvider(providerId);

    if (provider.authLogout) {
      const result = await provider.authLogout();
      console.log(result.message);
      process.exit(result.success ? 0 : 1);
    } else {
      console.log(`The ${provider.displayName} provider does not store credentials locally.`);
      process.exit(0);
    }
  }

  if (args.includes("--providers")) {
    console.log("Available providers:\n");
    for (const id of getProviderIds()) {
      const p = getProvider(id);
      const caps = [];
      if (p.capabilities.textToImage) caps.push("text-to-image");
      if (p.capabilities.imageEditing) caps.push("editing");
      if (p.capabilities.multiImage) caps.push("multi-image");
      if (p.capabilities.sessions) caps.push("sessions");
      if (p.capabilities.interactiveLogin) caps.push("interactive-login");
      console.log(`  ${id}`);
      console.log(`    Name: ${p.displayName}`);
      console.log(`    Default model: ${p.defaultModel}`);
      console.log(`    Features: ${caps.join(", ")}`);
      console.log();
    }
    process.exit(0);
  }

  if (args.includes("--help") || args.includes("-h")) {
    const providers = getProviderIds().join(", ");
    console.log(`
antigravity-image-mcp - MCP server for AI image generation

Usage:
  antigravity-image-mcp                        Start the MCP server
  antigravity-image-mcp --login [-p provider]  Authenticate with a provider
  antigravity-image-mcp --logout [-p provider] Log out from a provider
  antigravity-image-mcp --status [-p provider] Check auth status
  antigravity-image-mcp --providers            List available providers
  antigravity-image-mcp --help                 Show this help message

Options:
  -p, --provider <name>  Specify provider (default: antigravity)
                         Available: ${providers}

Environment Variables:
  DEFAULT_IMAGE_PROVIDER  Default provider (${providers})
  DEFAULT_IMAGE_MODEL     Default model for the provider
  OPENAI_API_KEY          API key for OpenAI provider

MCP Tools:
  generate_image    Generate images (use model: "provider:model")
  auth_status       Check authentication status
  auth_login        Get login instructions
  auth_logout       Delete stored credentials
  quota_status      Check rate limit status

Examples:
  # Login with Antigravity (default)
  antigravity-image-mcp --login

  # Login with OpenAI (shows API key instructions)
  antigravity-image-mcp --login -p openai

  # Check auth status for a specific provider
  antigravity-image-mcp --status -p antigravity
`);
    process.exit(0);
  }

  await startServer();
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
