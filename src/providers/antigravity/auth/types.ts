export interface StoredCredentials {
  refreshToken: string;
  projectId: string;
  email?: string;
  createdAt: number;
  lastRefreshedAt?: number;
}

export interface TokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
  refresh_token?: string;
}

export interface UserInfo {
  email?: string;
  name?: string;
  picture?: string;
}
