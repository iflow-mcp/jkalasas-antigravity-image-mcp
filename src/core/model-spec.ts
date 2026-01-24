export interface ParsedModelSpec {
  providerId: string;
  model: string;
}

export const DEFAULT_PROVIDER = "antigravity";

export const DEFAULT_MODELS: Record<string, string> = {
  antigravity: "gemini-3-pro-image",
  openai: "dall-e-3",
  stability: "stable-diffusion-xl-1024-v1-0",
  replicate: "black-forest-labs/flux-schnell",
};

/**
 * Parse model spec string into provider and model.
 * Formats: "provider:model", "model" (uses default provider), undefined (all defaults)
 * Env vars: DEFAULT_IMAGE_PROVIDER, DEFAULT_IMAGE_MODEL
 */
export function parseModelSpec(input?: string): ParsedModelSpec {
  const envProvider = process.env.DEFAULT_IMAGE_PROVIDER;
  const envModel = process.env.DEFAULT_IMAGE_MODEL;

  const defaultProvider = envProvider || DEFAULT_PROVIDER;
  const defaultModel = envModel || DEFAULT_MODELS[defaultProvider] || DEFAULT_MODELS[DEFAULT_PROVIDER];

  if (!input) {
    return { providerId: defaultProvider, model: defaultModel };
  }

  const colonIndex = input.indexOf(":");
  if (colonIndex > 0) {
    return {
      providerId: input.slice(0, colonIndex),
      model: input.slice(colonIndex + 1),
    };
  }

  // Check if input is a known provider ID (for CLI usage like -p openai)
  if (input in DEFAULT_MODELS) {
    return { providerId: input, model: DEFAULT_MODELS[input] };
  }

  return { providerId: defaultProvider, model: input };
}

export function getDefaultModel(providerId: string): string {
  const envKey = `${providerId.toUpperCase()}_DEFAULT_MODEL`;
  const envModel = process.env[envKey];
  if (envModel) {
    return envModel;
  }
  return DEFAULT_MODELS[providerId] || DEFAULT_MODELS[DEFAULT_PROVIDER];
}

export function buildModelSpec(providerId: string, model: string): string {
  return `${providerId}:${model}`;
}
