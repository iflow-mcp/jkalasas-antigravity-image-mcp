import * as path from "path";
import * as os from "os";

const isWindows = os.platform() === "win32";

export const CONFIG_DIR = isWindows
  ? path.join(os.homedir(), "AppData", "Roaming", "antigravity-image-mcp")
  : path.join(os.homedir(), ".config", "antigravity-image-mcp");

const xdgCache = process.env.XDG_CACHE_HOME || path.join(os.homedir(), ".cache");
export const CACHE_DIR = isWindows
  ? path.join(os.homedir(), "AppData", "Local", "antigravity-image-mcp")
  : path.join(xdgCache, "antigravity-image-mcp");

export const FETCH_TIMEOUT_MS = 10000;
export const GENERATE_TIMEOUT_MS = 120000;
