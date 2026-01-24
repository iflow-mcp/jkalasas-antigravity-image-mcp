import type {
  ImageProvider,
  GenerateRequest,
  GenerateResult,
  AuthStatus,
  QuotaStatus,
  ProviderCapabilities,
  AspectRatio,
} from "../../core/provider-types.js";
import {
  ProviderRateLimitError,
  ContentBlockedError,
  AuthRequiredError,
  ProviderRequestError,
} from "../../core/errors.js";
import { GENERATE_TIMEOUT_MS } from "../../constants.js";

const OPENAI_API_URL = "https://api.openai.com/v1/images/generations";
const DEFAULT_MODEL = "dall-e-3";

type OpenAISize = "1024x1024" | "1792x1024" | "1024x1792";

const ASPECT_RATIO_TO_SIZE: Record<AspectRatio, OpenAISize> = {
  "1:1": "1024x1024",
  "2:3": "1024x1792",
  "3:2": "1792x1024",
  "3:4": "1024x1792",
  "4:3": "1792x1024",
  "4:5": "1024x1792",
  "5:4": "1792x1024",
  "9:16": "1024x1792",
  "16:9": "1792x1024",
  "21:9": "1792x1024",
};

function getApiKey(): string | undefined {
  return process.env.OPENAI_API_KEY;
}

interface OpenAIImageResponse {
  created: number;
  data: Array<{
    url?: string;
    b64_json?: string;
    revised_prompt?: string;
  }>;
}

interface OpenAIErrorResponse {
  error?: {
    message: string;
    type: string;
    code?: string;
  };
}

class OpenAIProvider implements ImageProvider {
  readonly id = "openai" as const;
  readonly displayName = "OpenAI DALL-E";
  readonly defaultModel = DEFAULT_MODEL;

  readonly capabilities: ProviderCapabilities = {
    textToImage: true,
    imageEditing: false,
    multiImage: false,
    sessions: false,
    aspectRatio: true,
    customModel: true,
    quota: false,
    interactiveLogin: false,
  };

  async generate(request: GenerateRequest): Promise<GenerateResult> {
    const apiKey = getApiKey();
    if (!apiKey) {
      throw new AuthRequiredError(
        "OpenAI API key not found. Set the OPENAI_API_KEY environment variable."
      );
    }

    const size = request.aspectRatio
      ? ASPECT_RATIO_TO_SIZE[request.aspectRatio] || "1024x1024"
      : "1024x1024";

    const body = {
      model: request.model || DEFAULT_MODEL,
      prompt: request.prompt,
      n: 1,
      size,
      response_format: "b64_json",
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), GENERATE_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(OPENAI_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    if (response.status === 429) {
      const retryAfter = response.headers.get("Retry-After");
      const retryMs = retryAfter ? parseInt(retryAfter, 10) * 1000 : 60000;
      throw new ProviderRateLimitError(
        "OpenAI rate limit exceeded. Please try again later.",
        retryMs
      );
    }

    if (response.status === 401) {
      throw new AuthRequiredError(
        "Invalid OpenAI API key. Check your OPENAI_API_KEY environment variable."
      );
    }

    const data = (await response.json()) as OpenAIImageResponse & OpenAIErrorResponse;

    if (!response.ok || data.error) {
      const errorMessage = data.error?.message || `OpenAI API error (${response.status})`;

      if (
        errorMessage.toLowerCase().includes("safety") ||
        errorMessage.toLowerCase().includes("content policy") ||
        data.error?.code === "content_policy_violation"
      ) {
        throw new ContentBlockedError(
          `Content blocked by OpenAI safety filters: ${errorMessage}`
        );
      }

      throw new ProviderRequestError(errorMessage, {
        statusCode: response.status,
        providerMessage: data.error?.message,
      });
    }

    if (!data.data || data.data.length === 0) {
      throw new ProviderRequestError("No images returned from OpenAI API");
    }

    const images = data.data.map((item) => {
      if (item.b64_json) {
        return {
          kind: "base64" as const,
          mimeType: "image/png",
          data: item.b64_json,
        };
      } else if (item.url) {
        return {
          kind: "url" as const,
          url: item.url,
          mimeType: "image/png",
        };
      }
      throw new ProviderRequestError("Invalid image data from OpenAI API");
    });

    const revisedPrompt = data.data[0]?.revised_prompt;

    return {
      images,
      revisedPrompt,
      meta: {
        model: request.model || DEFAULT_MODEL,
        size,
      },
    };
  }

  async authStatus(): Promise<AuthStatus> {
    const apiKey = getApiKey();

    if (!apiKey) {
      return {
        authenticated: false,
        message: `OpenAI API key not configured.\n\nTo authenticate, set the OPENAI_API_KEY environment variable:\n\n\`\`\`\nexport OPENAI_API_KEY=sk-...\n\`\`\`\n\nOr add it to your MCP server configuration.`,
      };
    }

    const maskedKey = `${apiKey.slice(0, 7)}...${apiKey.slice(-4)}`;

    return {
      authenticated: true,
      message: `OpenAI API key configured: ${maskedKey}\n\nThe key will be validated on first use.`,
    };
  }

  async quotaStatus(): Promise<QuotaStatus> {
    return {
      message: `OpenAI uses usage-based billing. Check your usage at:\nhttps://platform.openai.com/usage\n\nRate limits depend on your account tier.`,
    };
  }
}

export const openaiProvider = new OpenAIProvider();
