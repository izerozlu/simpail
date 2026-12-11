// A successful response from the Google token endpoint.
export type TokenResponse = Readonly<{
  accessToken: string;
  expiresInSeconds: number;
  refreshToken: string | null;
}>;
