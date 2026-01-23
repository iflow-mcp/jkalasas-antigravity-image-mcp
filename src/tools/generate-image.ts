import { loadCredentials } from "../auth/storage.js";
import { refreshAccessToken } from "../auth/token.js";
import {
  imageToBase64,
  buildContents,
  generateImages,
  extractImages,
  buildModelResponseContent,
  isRateLimitError,
} from "../lib/api.js";
import {
  loadSession,
  saveSession,
  createSession,
  addMessageToSession,
  getSessionHistory,
} from "../lib/sessions.js";
import { getOutputDir, saveImages, formatImageOutput } from "../lib/image-saver.js";
import { DEFAULT_MODEL, DEFAULT_ASPECT_RATIO } from "../constants.js";
import type { AspectRatio, SupportedModel } from "../constants.js";
import type { GenerateImageInput, InlineDataPart, TextPart } from "../types.js";

export interface GenerateImageResult {
  success: boolean;
  message: string;
  imagePaths?: string[];
}

export async function executeGenerateImage(
  args: GenerateImageInput
): Promise<GenerateImageResult> {
  const {
    prompt,
    aspect_ratio: aspectRatio = DEFAULT_ASPECT_RATIO,
    output_path: outputPath,
    input_image: inputImage,
    count = 1,
    session_id: sessionId,
    file_name: fileName,
  } = args;

  const model = DEFAULT_MODEL;

  const credentials = loadCredentials();
  if (!credentials) {
    return {
      success: false,
      message: `Not authenticated. Please run:\n\`\`\`\nantigravity-image-mcp --login\n\`\`\`\nOr use the \`auth_login\` tool.`,
    };
  }

  let accessToken: string;
  try {
    accessToken = await refreshAccessToken(credentials.refreshToken);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      message: `Token refresh failed: ${message}\n\nYou may need to re-authenticate:\n\`antigravity-image-mcp --login\``,
    };
  }

  let inputImagePart: InlineDataPart | undefined;
  if (inputImage) {
    try {
      inputImagePart = await imageToBase64(inputImage);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        success: false,
        message: `Failed to load input image: ${message}`,
      };
    }
  }

  let session = sessionId ? await loadSession(sessionId) : null;
  if (sessionId && !session) {
    session = createSession(sessionId);
  }

  const sessionHistory = session ? getSessionHistory(session) : undefined;
  const contents = buildContents(prompt, inputImagePart, sessionHistory);

  let response;
  try {
    response = await generateImages(accessToken, model as SupportedModel, contents, {
      aspectRatio: aspectRatio as AspectRatio,
      count,
    });
  } catch (error) {
    if (isRateLimitError(error)) {
      const waitMinutes = Math.ceil(error.retryAfterMs / 1000 / 60);
      return {
        success: false,
        message: `Rate limit exceeded. Please try again in ${waitMinutes} minutes.`,
      };
    }

    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      message: `Image generation failed: ${message}`,
    };
  }

  let images;
  try {
    images = extractImages(response);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      message: `Failed to extract images: ${message}`,
    };
  }

  if (images.length === 0) {
    return {
      success: false,
      message: "No images were generated. The model may have blocked the content. Try a different prompt.",
    };
  }

  if (session) {
    addMessageToSession(session, "user", [
      ...(inputImagePart ? [inputImagePart] : []),
      { text: prompt } as TextPart,
    ]);

    const modelContent = buildModelResponseContent(response);
    addMessageToSession(session, "model", modelContent.parts);

    await saveSession(session);
  }

  const outputDir = getOutputDir(outputPath);
  const savedImages = saveImages(images, prompt, outputDir, fileName);

  let output = formatImageOutput(savedImages);

  if (sessionId) {
    output += `\n\n**Session:** \`${sessionId}\` (use same ID for consistent characters)`;
  }

  output += `\n\n**Model:** ${model} | **Aspect Ratio:** ${aspectRatio}`;

  if (credentials.email) {
    output += ` | **Account:** ${credentials.email.split("@")[0]}...`;
  }

  return {
    success: true,
    message: output,
    imagePaths: savedImages.map((img) => img.path),
  };
}
