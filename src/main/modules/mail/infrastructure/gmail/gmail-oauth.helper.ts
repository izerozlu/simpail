import { createHash, randomBytes } from 'node:crypto';
import {
  GMAIL_READONLY_SCOPE,
  GOOGLE_AUTH_URL,
} from '@main/modules/mail/infrastructure/gmail/gmail-oauth.constants';
import type { PkcePair } from '@main/modules/mail/infrastructure/gmail/types/pkce-pair';
import type { TokenResponse } from '@main/modules/mail/infrastructure/gmail/types/token-response';
import { tokenResponseSchema } from '@main/modules/mail/infrastructure/gmail/schemas/token-response.schema';

// Pure helpers for the Google OAuth 2.0 desktop flow with PKCE (RFC 7636).

export const createPkcePair = (): PkcePair => {
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  return { verifier, challenge };
};

export const createOAuthState = (): string => randomBytes(16).toString('base64url');

export type AuthorizationUrlParams = Readonly<{
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  state: string;
}>;

export const buildAuthorizationUrl = (authorizationUrlParams: AuthorizationUrlParams): string => {
  const query = new URLSearchParams({
    client_id: authorizationUrlParams.clientId,
    redirect_uri: authorizationUrlParams.redirectUri,
    response_type: 'code',
    scope: GMAIL_READONLY_SCOPE,
    code_challenge: authorizationUrlParams.codeChallenge,
    code_challenge_method: 'S256',
    state: authorizationUrlParams.state,
    // `offline` returns a refresh token. `consent` makes Google send one again
    // after the user signs in a second time.
    access_type: 'offline',
    prompt: 'consent',
  });
  return `${GOOGLE_AUTH_URL}?${query.toString()}`;
};

// Throws a ZodError if the value is not a successful token endpoint response.
export const parseTokenResponse = (json: unknown): TokenResponse => {
  const tokenResponse = tokenResponseSchema.parse(json);
  return {
    accessToken: tokenResponse.access_token,
    expiresInSeconds: tokenResponse.expires_in,
    refreshToken: tokenResponse.refresh_token ?? null,
  };
};
