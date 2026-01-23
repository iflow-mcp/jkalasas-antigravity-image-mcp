import { getProvider, getProviderIds } from "../providers/registry.js";
import { parseModelSpec, DEFAULT_PROVIDER } from "../core/model-spec.js";
import { ProviderNotFoundError } from "../core/errors.js";
import type { AuthStatus, AuthLoginResult, AuthLogoutResult, QuotaStatus } from "../core/provider-types.js";

function getProviderIdFromInput(providerInput?: string): string {
  if (providerInput) {
    const { providerId } = parseModelSpec(providerInput);
    return providerId;
  }
  return process.env.DEFAULT_IMAGE_PROVIDER || DEFAULT_PROVIDER;
}

export async function getAuthStatus(providerInput?: string): Promise<AuthStatus> {
  const providerId = getProviderIdFromInput(providerInput);

  try {
    const provider = getProvider(providerId);

    if (!provider.authStatus) {
      return {
        authenticated: true,
        message: `The ${provider.displayName} provider does not require authentication status checks.`,
      };
    }

    return await provider.authStatus();
  } catch (error) {
    if (error instanceof ProviderNotFoundError) {
      return {
        authenticated: false,
        message: `Unknown provider: "${providerId}". Available providers: ${getProviderIds().join(", ")}`,
      };
    }
    throw error;
  }
}

export function formatAuthStatus(status: AuthStatus): string {
  if (status.authenticated) {
    return `**Authenticated**\n\n${status.message}`;
  }
  return `**Not Authenticated**\n\n${status.message}`;
}

export async function getAuthLogin(providerInput?: string): Promise<AuthLoginResult> {
  const providerId = getProviderIdFromInput(providerInput);

  try {
    const provider = getProvider(providerId);

    if (!provider.authLogin) {
      return {
        success: true,
        message: `The ${provider.displayName} provider does not require login. It uses API keys from environment variables.`,
      };
    }

    return await provider.authLogin();
  } catch (error) {
    if (error instanceof ProviderNotFoundError) {
      return {
        success: false,
        message: `Unknown provider: "${providerId}". Available providers: ${getProviderIds().join(", ")}`,
      };
    }
    throw error;
  }
}

export function formatAuthLogin(result: AuthLoginResult): string {
  return result.message;
}

export async function getAuthLogout(providerInput?: string): Promise<AuthLogoutResult> {
  const providerId = getProviderIdFromInput(providerInput);

  try {
    const provider = getProvider(providerId);

    if (!provider.authLogout) {
      return {
        success: true,
        message: `The ${provider.displayName} provider does not store credentials locally. Remove the API key from your environment variables if needed.`,
      };
    }

    return await provider.authLogout();
  } catch (error) {
    if (error instanceof ProviderNotFoundError) {
      return {
        success: false,
        message: `Unknown provider: "${providerId}". Available providers: ${getProviderIds().join(", ")}`,
      };
    }
    throw error;
  }
}

export function formatAuthLogout(result: AuthLogoutResult): string {
  return result.message;
}

export async function getQuotaStatus(providerInput?: string): Promise<QuotaStatus> {
  const providerId = getProviderIdFromInput(providerInput);

  try {
    const provider = getProvider(providerId);

    if (!provider.quotaStatus) {
      return {
        message: `The ${provider.displayName} provider does not support quota status checks.`,
      };
    }

    return await provider.quotaStatus();
  } catch (error) {
    if (error instanceof ProviderNotFoundError) {
      return {
        message: `Unknown provider: "${providerId}". Available providers: ${getProviderIds().join(", ")}`,
      };
    }
    throw error;
  }
}

export function formatQuotaStatus(status: QuotaStatus): string {
  return status.message;
}
