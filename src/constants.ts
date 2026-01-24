import * as path from "path";
import * as os from "os";

const isWindows = os.platform() === "win32";

export const CONFIG_DIR = isWindows
  ? path.join(os.homedir(), "AppData", "Roaming", "artifex-mcp")
  : path.join(os.homedir(), ".config", "artifex-mcp");

const xdgCache = process.env.XDG_CACHE_HOME || path.join(os.homedir(), ".cache");
export const CACHE_DIR = isWindows
  ? path.join(os.homedir(), "AppData", "Local", "artifex-mcp")
  : path.join(xdgCache, "artifex-mcp");

export const FETCH_TIMEOUT_MS = 10000;
export const GENERATE_TIMEOUT_MS = 120000;
