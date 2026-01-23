# antigravity-image-mcp

MCP (Model Context Protocol) server for AI image generation using Google's Gemini 3 Pro Image model via the Antigravity API.

## Features

- **Text-to-Image**: Generate images from text descriptions
- **Image Editing**: Modify existing images with text instructions
- **Multiple Outputs**: Generate up to 4 image variations per request
- **Character Consistency**: Session-based generation for consistent characters
- **Multiple Aspect Ratios**: 1:1, 16:9, 9:16, 3:4, 4:3, and more

## Installation

```bash
npm install -g antigravity-image-mcp
```

Or run directly with npx:

```bash
npx antigravity-image-mcp
```

## Authentication

Before using the MCP server, you need to authenticate with Google:

```bash
antigravity-image-mcp --login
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
      "command": "antigravity-image-mcp"
    }
  }
}
```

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
antigravity-image-mcp --login
```

### Rate limit exceeded

Wait for the time indicated in the error message. Google enforces per-account rate limits.

### Port 51122 in use

The OAuth callback server uses port 51122. Close any application using this port and try again.

## License

MIT
