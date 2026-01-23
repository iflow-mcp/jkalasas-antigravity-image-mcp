import type { ImageProvider, ProviderId } from "../core/provider-types.js";
import { ProviderNotFoundError } from "../core/errors.js";
import { antigravityProvider } from "./antigravity/provider.js";
import { openaiProvider } from "./openai/provider.js";

const providers = new Map<ProviderId, ImageProvider>();

providers.set(antigravityProvider.id, antigravityProvider);
providers.set(openaiProvider.id, openaiProvider);

export function registerProvider(provider: ImageProvider): void {
  providers.set(provider.id, provider);
}

export function getProvider(id: ProviderId): ImageProvider {
  const provider = providers.get(id);
  if (!provider) {
    throw new ProviderNotFoundError(id);
  }
  return provider;
}

export function hasProvider(id: ProviderId): boolean {
  return providers.has(id);
}

export function getAllProviders(): ImageProvider[] {
  return Array.from(providers.values());
}

export function getProviderIds(): ProviderId[] {
  return Array.from(providers.keys());
}
