export class UnsupportedFeatureError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsupportedFeatureError";
  }
}

export class AuthRequiredError extends Error {
  constructor(message: string = "Authentication required") {
    super(message);
    this.name = "AuthRequiredError";
  }
}

export class ProviderRequestError extends Error {
  public readonly statusCode?: number;
  public readonly providerMessage?: string;

  constructor(
    message: string,
    options?: { statusCode?: number; providerMessage?: string }
  ) {
    super(message);
    this.name = "ProviderRequestError";
    this.statusCode = options?.statusCode;
    this.providerMessage = options?.providerMessage;
  }
}

export class ProviderRateLimitError extends Error {
  public readonly retryAfterMs?: number;

  constructor(message: string, retryAfterMs?: number) {
    super(message);
    this.name = "ProviderRateLimitError";
    this.retryAfterMs = retryAfterMs;
  }
}

export class ContentBlockedError extends Error {
  public readonly reason?: string;

  constructor(message: string, reason?: string) {
    super(message);
    this.name = "ContentBlockedError";
    this.reason = reason;
  }
}

export class ProviderNotFoundError extends Error {
  public readonly providerId: string;

  constructor(providerId: string) {
    super(`Unknown image provider: ${providerId}`);
    this.name = "ProviderNotFoundError";
    this.providerId = providerId;
  }
}
