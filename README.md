# Antigravity Image MCP

> **⚠️ UNOFFICIAL TOOL**: This is an independent, community-developed MCP server. It is not affiliated with, endorsed by, or supported by Google. Use at your own risk.

MCP (Model Context Protocol) server for AI image generation using Google's Gemini 3 Pro Image model via the Antigravity API.

## Features

- **Text-to-Image**: Generate images from text descriptions
- **Image Editing**: Modify existing images with text instructions
- **Multiple Outputs**: Generate up to 4 image variations per request
- **Character Consistency**: Session-based generation for consistent characters
- **Multiple Aspect Ratios**: 1:1, 16:9, 9:16, 3:4, 4:3, and more

## Installation

Run directly with npx (recommended):

```bash
npx antigravity-image-mcp
```

Or install globally:

```bash
npm install -g antigravity-image-mcp
```

## Authentication

Before using the MCP server, you need to authenticate with Google:

```bash
npx antigravity-image-mcp --login
```

This will:
1. Open your browser for Google OAuth
2. Store credentials securely in `~/.config/antigravity-image-mcp/auth.json`

## Usage

### As an MCP Server

Add to your MCP client configuration:

**Claude Desktop** (`claude_desktop_config.json`):
```json
{
  "mcpServers": {
    "antigravity-image": {
      "command": "npx",
      "args": ["antigravity-image-mcp"]
    }
  }
}
```

**Cursor/VS Code**:
```json
{
  "mcp.servers": {
    "antigravity-image": {
      "command": "npx",
      "args": ["antigravity-image-mcp"]
    }
  }
}
```

**OpenCode**:
```json
{
    "mcp": {
        "antigravity-image": {
            "type": "local",
            "command": ["npx", "antigravity-image-mcp"],
            "enabled": true
        }
    }
}
```

<details>
<summary><b>LLM Instruction</b></summary>

Copy and paste the following to enable image generation capabilities:

```
You have access to the `generate_image` tool for AI image generation using Google's Gemini 3 Pro Image model.

**Usage:**
- `generate_image({ prompt: "description" })` - Generate an image from text
- `generate_image({ prompt: "edit instruction", input_image: "./path.jpg" })` - Edit existing image
- `generate_image({ prompt: "description", count: 4 })` - Generate multiple variations
- `generate_image({ prompt: "description", session_id: "character-name" })` - Maintain character consistency

**Parameters:**
- `prompt` (required): Image description or editing instruction
- `aspect_ratio`: 1:1, 2:3, 3:2, 3:4, 4:3, 4:5, 5:4, 9:16, 16:9, 21:9
- `output_path`: Custom directory for saving images
- `file_name`: Custom filename (without extension)
- `input_image`: Path to existing image for editing
- `count`: Number of images to generate (1-4)
- `session_id`: Session ID for character consistency across generations

**Output:** Images saved to current working directory by default. Returns markdown with embedded image references.
```

</details>

### Available Tools

#### `generate_image`

Generate images from text prompts.

| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `prompt` | string | Yes | - | Image description or editing instruction |
| `aspect_ratio` | enum | No | "1:1" | 1:1, 16:9, 9:16, 3:4, 4:3, 2:3, 3:2, 4:5, 5:4, 21:9 |
| `output_path` | string | No | cwd | Directory to save images |
| `file_name` | string | No | auto | Custom filename |
| `input_image` | string | No | - | Path to image for editing |
| `count` | number | No | 1 | Number of images (1-4) |
| `session_id` | string | No | - | For character consistency |

**Examples:**

```
Generate a cyberpunk cityscape at night
```

```
Generate 4 variations of a majestic dragon, aspect ratio 16:9
```

```
Edit my-photo.jpg: add a sunset sky
```

#### `antigravity_auth_status`

Check current authentication status.

#### `antigravity_auth_login`

Get instructions for authentication.

#### `antigravity_auth_logout`

Delete stored credentials.

#### `antigravity_quota`

Check rate limit status.

## File Locations

| Purpose | Location |
|---------|----------|
| Credentials | `~/.config/antigravity-image-mcp/auth.json` |
| Sessions | `~/.cache/antigravity-image-mcp/sessions/` |
| Generated Images | Current working directory (or custom path) |

## Character Consistency

Use `session_id` to maintain character appearance across generations:

```
First: generate_image(prompt="Create a hero named Luna", session_id="luna")
Then: generate_image(prompt="Luna fighting a dragon", session_id="luna")
```

## Troubleshooting

### "Not authenticated" error

Run:
```bash
npx antigravity-image-mcp --login
```

### Rate limit exceeded

Wait for the time indicated in the error message. Google enforces per-account rate limits.

### Port 51122 in use

The OAuth callback server uses port 51122. Close any application using this port and try again.

## License

MIT

<details>
<summary><strong>Legal</strong></summary>

### Intended Use

- Personal / internal development only
- Respect internal quotas and data handling policies
- Not for production services or bypassing intended limits

### Warning

By using this plugin, you acknowledge:

- **Terms of Service risk** — This approach may violate ToS of AI model providers
- **Account risk** — Providers may suspend or ban accounts
- **No guarantees** — APIs may change without notice
- **Assumption of risk** — You assume all legal, financial, and technical risks

### Disclaimer

Not affiliated with Google. This is an independent open-source project.

"Antigravity", "Gemini", "Google Cloud", and "Google" are trademarks of Google LLC.

</details>
