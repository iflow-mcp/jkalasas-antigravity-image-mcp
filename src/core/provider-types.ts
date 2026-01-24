export type ProviderId =
  | "antigravity"
  | "openai"
  | "stability"
  | "replicate"
  | (string & {});

export const VALID_ASPECT_RATIOS = [
  "1:1",
  "2:3",
  "3:2",
  "3:4",
  "4:3",
  "4:5",
  "5:4",
  "9:16",
  "16:9",
  "21:9",
] as const;

export type AspectRatio = (typeof VALID_ASPECT_RATIOS)[number];

export interface ProviderCapabilities {
  textToImage: boolean;
  imageEditing: boolean;
  multiImage: boolean;
  sessions: boolean;
  aspectRatio: boolean;
  customModel: boolean;
  quota: boolean;
  interactiveLogin: boolean;
}

export interface Base64Image {
  kind: "base64";
  mimeType: string;
  data: string;
}

export interface UrlImage {
  kind: "url";
  url: string;
  mimeType?: string;
}

export type ProviderImage = Base64Image | UrlImage;

export interface GenerateRequest {
  prompt: string;
  model: string;
  aspectRatio?: AspectRatio;
  count?: number;
  inputImage?: { path: string };
  sessionId?: string;
  providerOptions?: Record<string, unknown>;
}

export interface GenerateResult {
  images: ProviderImage[];
  revisedPrompt?: string;
  meta?: Record<string, unknown>;
}

export interface AuthStatus {
  authenticated: boolean;
  message: string;
  email?: string;
  expiresAt?: number;
}

export interface AuthLoginResult {
  success: boolean;
  message: string;
  email?: string;
}

export interface AuthLogoutResult {
  success: boolean;
  message: string;
}

export interface QuotaStatus {
  message: string;
  remaining?: number;
  total?: number;
  resetsAt?: number;
}

export interface InteractiveLoginResult {
  success: boolean;
  email?: string;
  message?: string;
  error?: string;
}

export interface ImageProvider {
  readonly id: ProviderId;
  readonly displayName: string;
  readonly capabilities: ProviderCapabilities;
  readonly defaultModel: string;

  generate(request: GenerateRequest): Promise<GenerateResult>;
  authStatus?(): Promise<AuthStatus>;
  authLogin?(): Promise<AuthLoginResult>;
  authLogout?(): Promise<AuthLogoutResult>;
  quotaStatus?(): Promise<QuotaStatus>;
  runInteractiveLogin?(): Promise<InteractiveLoginResult>;
}

export interface ProviderConfig {
  apiKey?: string;
  baseUrl?: string;
  timeoutMs?: number;
  options?: Record<string, unknown>;
}
