import * as fs from "fs/promises";
import { existsSync } from "fs";
import * as path from "path";
import {
  GENERATE_IMAGE_ENDPOINTS,
  ANTIGRAVITY_HEADERS,
  GENERATE_TIMEOUT_MS,
} from "../constants.js";
import type { AspectRatio } from "../../../core/provider-types.js";
import { fetchWithFallback } from "./endpoints.js";
import type {
  Content,
  Part,
  InlineDataPart,
  TextPart,
  GenerateContentRequest,
  GenerateContentResponse,
  ExtractedImage,
} from "./types.js";

const DEFAULT_ASPECT_RATIO: AspectRatio = "1:1";

export async function imageToBase64(imagePath: string): Promise<InlineDataPart> {
  const absolutePath = path.isAbsolute(imagePath)
    ? imagePath
    : path.resolve(process.cwd(), imagePath);

  if (!existsSync(absolutePath)) {
    throw new Error(`Image file not found: ${absolutePath}`);
  }

  const buffer = await fs.readFile(absolutePath);
  const base64 = buffer.toString("base64");
  const ext = path.extname(absolutePath).toLowerCase();

  const mimeTypes: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".bmp": "image/bmp",
  };

  return {
    inlineData: {
      mimeType: mimeTypes[ext] ?? "image/png",
      data: base64,
    },
  };
}

export function buildContents(
  prompt: string,
  inputImage?: InlineDataPart,
  sessionHistory?: Content[]
): Content[] {
  const contents: Content[] = [];

  if (sessionHistory && sessionHistory.length > 0) {
    contents.push(...sessionHistory);
  }

  const userParts: Part[] = [];

  if (inputImage) {
    userParts.push(inputImage);
  }

  userParts.push({ text: prompt } as TextPart);

  contents.push({
    role: "user",
    parts: userParts,
  });

  return contents;
}

export interface GenerateImageOptions {
  aspectRatio?: AspectRatio;
  count?: number;
}

export async function generateImages(
  accessToken: string,
  model: string,
  contents: Content[],
  options: GenerateImageOptions = {}
): Promise<GenerateContentResponse> {
  const { aspectRatio = DEFAULT_ASPECT_RATIO, count = 1 } = options;

  const innerRequest: GenerateContentRequest = {
    contents,
    generationConfig: {
      responseModalities: ["IMAGE"],
      imageConfig: {
        aspectRatio,
      },
      candidateCount: count,
    },
    safetySettings: [
      { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
      { category: "HARM_CATEGORY_CIVIC_INTEGRITY", threshold: "BLOCK_NONE" },
    ],
    systemInstruction: {
      parts: [
        {
          text: "You are an AI image generator. Generate images based on user descriptions. Focus on creating high-quality, visually appealing images that match the user's request.",
        },
      ],
    },
  };

  const wrappedBody = {
    project: "antigravity-image-mcp",
    model: model,
    request: innerRequest,
    requestType: "agent",
    userAgent: "antigravity",
    requestId: `agent-${crypto.randomUUID()}`,
  };

  const result = await fetchWithFallback(
    "/v1internal:generateContent",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${accessToken}`,
        ...ANTIGRAVITY_HEADERS,
      },
      body: JSON.stringify(wrappedBody),
    },
    {
      endpoints: GENERATE_IMAGE_ENDPOINTS,
      timeoutMs: GENERATE_TIMEOUT_MS,
    }
  );

  const { response } = result;

  if (response.status === 429) {
    const retryAfter = response.headers.get("Retry-After");
    const retryMs = retryAfter ? parseInt(retryAfter, 10) * 1000 : 60 * 60 * 1000;
    const error = new Error(
      `Rate limit exceeded. Retry after ${Math.ceil(retryMs / 1000 / 60)} minutes.`
    ) as Error & { isRateLimit: boolean; retryAfterMs: number };
    error.isRateLimit = true;
    error.retryAfterMs = retryMs;
    throw error;
  }

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`API request failed (${response.status}): ${text}`);
  }

  const data = (await response.json()) as {
    response?: GenerateContentResponse;
  } & GenerateContentResponse;

  if (data.response) {
    return data.response;
  }
  return data;
}

export function isRateLimitError(error: unknown): error is Error & { isRateLimit: boolean; retryAfterMs: number } {
  return (
    error instanceof Error &&
    "isRateLimit" in error &&
    (error as Error & { isRateLimit: boolean }).isRateLimit === true
  );
}

export function extractImages(response: GenerateContentResponse): ExtractedImage[] {
  const images: ExtractedImage[] = [];

  if (response.error) {
    throw new Error(`API error: ${response.error.message}`);
  }

  if (response.promptFeedback?.blockReason) {
    throw new Error(
      `Content blocked by safety filter: ${response.promptFeedback.blockReason}`
    );
  }

  if (!response.candidates || response.candidates.length === 0) {
    throw new Error("No images generated - empty response");
  }

  for (const candidate of response.candidates) {
    if (candidate.finishReason === "SAFETY") {
      continue;
    }

    for (const part of candidate.content.parts) {
      if (part.inlineData?.data) {
        images.push({
          mimeType: part.inlineData.mimeType,
          data: part.inlineData.data,
        });
      }
    }
  }

  return images;
}

export function buildModelResponseContent(response: GenerateContentResponse): Content {
  const parts: Part[] = [];

  if (response.candidates && response.candidates.length > 0) {
    const firstCandidate = response.candidates[0];
    if (firstCandidate) {
      for (const part of firstCandidate.content.parts) {
        if (part.text) {
          parts.push({ text: part.text } as TextPart);
        } else if (part.inlineData) {
          parts.push({
            inlineData: {
              mimeType: part.inlineData.mimeType,
              data: part.inlineData.data,
            },
          } as InlineDataPart);
        }
      }
    }
  }

  return {
    role: "model",
    parts,
  };
}
