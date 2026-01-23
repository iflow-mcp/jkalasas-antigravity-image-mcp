import { getProvider } from "../providers/registry.js";
import { parseModelSpec } from "../core/model-spec.js";
import {
  UnsupportedFeatureError,
  ProviderRateLimitError,
  ContentBlockedError,
  AuthRequiredError,
  ProviderNotFoundError,
} from "../core/errors.js";
import type { AspectRatio, ImageProvider } from "../core/provider-types.js";
import {
  getOutputDir,
  saveProviderImages,
  formatImageOutput,
} from "../lib/image-saver.js";

export interface GenerateImageInput {
  prompt: string;
  model?: string;
  aspect_ratio?: AspectRatio;
  output_path?: string;
  input_image?: string;
  count?: number;
  session_id?: string;
  file_name?: string;
}

export interface GenerateImageResult {
  success: boolean;
  message: string;
  imagePaths?: string[];
}

function validateCapabilities(
  provider: ImageProvider,
  args: GenerateImageInput
): void {
  if (args.session_id && !provider.capabilities.sessions) {
    throw new UnsupportedFeatureError(
      `Session-based character consistency is not supported by the ${provider.displayName} provider`
    );
  }
  if (args.input_image && !provider.capabilities.imageEditing) {
    throw new UnsupportedFeatureError(
      `Image editing is not supported by the ${provider.displayName} provider`
    );
  }
  if ((args.count ?? 1) > 1 && !provider.capabilities.multiImage) {
    throw new UnsupportedFeatureError(
      `Multiple image generation is not supported by the ${provider.displayName} provider. Use count=1.`
    );
  }
  if (args.aspect_ratio && !provider.capabilities.aspectRatio) {
    throw new UnsupportedFeatureError(
      `Custom aspect ratios are not supported by the ${provider.displayName} provider`
    );
  }
}

export async function executeGenerateImage(
  args: GenerateImageInput
): Promise<GenerateImageResult> {
  const {
    prompt,
    model: modelSpec,
    aspect_ratio: aspectRatio,
    output_path: outputPath,
    input_image: inputImage,
    count = 1,
    session_id: sessionId,
    file_name: fileName,
  } = args;

  const { providerId, model } = parseModelSpec(modelSpec);

  let provider;
  try {
    provider = getProvider(providerId);
  } catch (error) {
    if (error instanceof ProviderNotFoundError) {
      return {
        success: false,
        message: `Unknown provider: "${providerId}". Available providers: antigravity, openai`,
      };
    }
    throw error;
  }

  try {
    validateCapabilities(provider, args);
  } catch (error) {
    if (error instanceof UnsupportedFeatureError) {
      return {
        success: false,
        message: error.message,
      };
    }
    throw error;
  }

  let result;
  try {
    result = await provider.generate({
      prompt,
      model,
      aspectRatio,
      count,
      inputImage: inputImage ? { path: inputImage } : undefined,
      sessionId,
    });
  } catch (error) {
    if (error instanceof ProviderRateLimitError) {
      const waitMinutes = error.retryAfterMs
        ? Math.ceil(error.retryAfterMs / 1000 / 60)
        : 60;
      return {
        success: false,
        message: `Rate limit exceeded. Please try again in ${waitMinutes} minutes.`,
      };
    }
    if (error instanceof ContentBlockedError) {
      return {
        success: false,
        message: error.message,
      };
    }
    if (error instanceof AuthRequiredError) {
      return {
        success: false,
        message: error.message,
      };
    }
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      message: `Image generation failed: ${message}`,
    };
  }

  if (result.images.length === 0) {
    return {
      success: false,
      message: "No images were generated. Try a different prompt.",
    };
  }

  const outputDir = getOutputDir(outputPath);
  const savedImages = await saveProviderImages(
    result.images,
    prompt,
    outputDir,
    fileName
  );

  let output = formatImageOutput(savedImages);

  if (result.revisedPrompt) {
    output += `\n\n**Revised Prompt:** ${result.revisedPrompt}`;
  }

  if (sessionId && provider.capabilities.sessions) {
    output += `\n\n**Session:** \`${sessionId}\` (use same ID for consistent characters)`;
  }

  output += `\n\n**Provider:** ${provider.displayName} | **Model:** ${model} | **Aspect Ratio:** ${aspectRatio || "1:1"}`;

  return {
    success: true,
    message: output,
    imagePaths: savedImages.map((img) => img.path),
  };
}
