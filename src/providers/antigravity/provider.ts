import type {
  ImageProvider,
  GenerateRequest,
  GenerateResult,
  AuthStatus,
  AuthLoginResult,
  AuthLogoutResult,
  QuotaStatus,
  ProviderCapabilities,
  AspectRatio,
  InteractiveLoginResult,
} from "../../core/provider-types.js";
import {
  ProviderRateLimitError,
  ContentBlockedError,
  AuthRequiredError,
} from "../../core/errors.js";
import {
  loadCredentials,
  deleteCredentials,
  hasCredentials,
  getAuthFilePath,
} from "./auth/storage.js";
import { refreshAccessToken } from "./auth/token.js";
import { runOAuthFlow, buildAuthorizationUrl } from "./auth/oauth.js";
import {
  imageToBase64,
  buildContents,
  generateImages,
  extractImages,
  buildModelResponseContent,
  isRateLimitError,
} from "./api/client.js";
import {
  loadSession,
  saveSession,
  createSession,
  addMessageToSession,
  getSessionHistory,
} from "./sessions.js";
import type { TextPart } from "./api/types.js";
import { DEFAULT_MODEL } from "./constants.js";

class AntigravityProvider implements ImageProvider {
  readonly id = "antigravity" as const;
  readonly displayName = "Antigravity (Gemini)";
  readonly defaultModel = DEFAULT_MODEL;

  readonly capabilities: ProviderCapabilities = {
    textToImage: true,
    imageEditing: true,
    multiImage: true,
    sessions: true,
    aspectRatio: true,
    customModel: true,
    quota: true,
    interactiveLogin: true,
  };

  async generate(request: GenerateRequest): Promise<GenerateResult> {
    const credentials = loadCredentials();
    if (!credentials) {
      throw new AuthRequiredError(
        "Not authenticated. Please run: antigravity-image-mcp --login"
      );
    }

    let accessToken: string;
    try {
      accessToken = await refreshAccessToken(credentials.refreshToken);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      throw new AuthRequiredError(
        `Token refresh failed: ${message}\n\nYou may need to re-authenticate: antigravity-image-mcp --login`
      );
    }

    let inputImagePart;
    if (request.inputImage) {
      inputImagePart = await imageToBase64(request.inputImage.path);
    }

    let session = request.sessionId
      ? await loadSession(request.sessionId)
      : null;
    if (request.sessionId && !session) {
      session = createSession(request.sessionId);
    }

    const sessionHistory = session ? getSessionHistory(session) : undefined;
    const contents = buildContents(request.prompt, inputImagePart, sessionHistory);

    let response;
    try {
      response = await generateImages(accessToken, request.model, contents, {
        aspectRatio: request.aspectRatio as AspectRatio,
        count: request.count,
      });
    } catch (error) {
      if (isRateLimitError(error)) {
        const waitMinutes = Math.ceil(error.retryAfterMs / 1000 / 60);
        throw new ProviderRateLimitError(
          `Rate limit exceeded. Please try again in ${waitMinutes} minutes.`,
          error.retryAfterMs
        );
      }
      throw error;
    }

    let images;
    try {
      images = extractImages(response);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (message.includes("blocked by safety")) {
        throw new ContentBlockedError(message, response.promptFeedback?.blockReason);
      }
      throw error;
    }

    if (images.length === 0) {
      throw new ContentBlockedError(
        "No images were generated. The model may have blocked the content. Try a different prompt."
      );
    }

    if (session) {
      addMessageToSession(session, "user", [
        ...(inputImagePart ? [inputImagePart] : []),
        { text: request.prompt } as TextPart,
      ]);

      const modelContent = buildModelResponseContent(response);
      addMessageToSession(session, "model", modelContent.parts);

      await saveSession(session);
    }

    return {
      images: images.map((img) => ({
        kind: "base64" as const,
        mimeType: img.mimeType,
        data: img.data,
      })),
      meta: {
        model: request.model,
        sessionId: request.sessionId,
      },
    };
  }

  async authStatus(): Promise<AuthStatus> {
    const credentials = loadCredentials();

    if (!credentials) {
      return {
        authenticated: false,
        message: `Not authenticated.\n\nTo authenticate, run:\n\`\`\`\nantigravity-image-mcp --login\n\`\`\``,
      };
    }

    const createdDate = new Date(credentials.createdAt).toLocaleDateString();

    return {
      authenticated: true,
      message: `Authenticated as: ${credentials.email || "Unknown"}\nProject ID: ${credentials.projectId}\nAuthenticated on: ${createdDate}\nCredentials stored at: ${getAuthFilePath()}`,
      email: credentials.email,
    };
  }

  async authLogin(): Promise<AuthLoginResult> {
    if (hasCredentials()) {
      const credentials = loadCredentials();
      return {
        success: true,
        message: `Already authenticated as: ${credentials?.email || "Unknown"}\n\nTo re-authenticate, first run logout, then login again.`,
        email: credentials?.email,
      };
    }

    const { url } = buildAuthorizationUrl();
    return {
      success: false,
      message: `To authenticate, run this command in your terminal:\n\n\`\`\`\nantigravity-image-mcp --login\n\`\`\`\n\nOr open this URL in your browser:\n${url}`,
    };
  }

  async authLogout(): Promise<AuthLogoutResult> {
    const deleted = deleteCredentials();
    if (deleted) {
      return {
        success: true,
        message: "Successfully logged out. Credentials have been deleted.",
      };
    }
    return {
      success: false,
      message: "No credentials found to delete.",
    };
  }

  async quotaStatus(): Promise<QuotaStatus> {
    const credentials = loadCredentials();

    if (!credentials) {
      return {
        message: "Not authenticated. Cannot check quota status.",
      };
    }

    return {
      message: `Account: ${credentials.email || "Unknown"}\n\nQuota is managed by Google. Rate limits are enforced per-account.\nIf you hit rate limits, wait for the retry period indicated in the error message.`,
    };
  }

  async runInteractiveLogin(): Promise<InteractiveLoginResult> {
    const result = await runOAuthFlow();
    return {
      success: result.success,
      email: result.email,
      error: result.error,
    };
  }
}

export const antigravityProvider = new AntigravityProvider();
