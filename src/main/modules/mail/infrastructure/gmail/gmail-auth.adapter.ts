import type { AccountConnectionPort } from '@main/modules/mail/application/ports/account-connection.port';
import type { SecretStorePort } from '@main/modules/mail/application/ports/secret-store.port';
import type { AccountStatus } from '@main/modules/mail/application/types/account-status';
import { MailError } from '@main/modules/mail/domain/errors/mail-errors';
import { GOOGLE_TOKEN_URL } from '@main/modules/mail/infrastructure/gmail/gmail-oauth.constants';
import {
  buildAuthorizationUrl,
  createOAuthState,
  createPkcePair,
  parseTokenResponse,
} from '@main/modules/mail/infrastructure/gmail/gmail-oauth.helper';
import { startOAuthLoopbackServer } from '@main/modules/mail/infrastructure/gmail/oauth-loopback.server';
import type { FetchFn } from '@main/modules/mail/infrastructure/gmail/types/fetch-fn';
import type { GmailOAuthConfig } from '@main/modules/mail/infrastructure/gmail/types/gmail-oauth-config';
import type { TokenResponse } from '@main/modules/mail/infrastructure/gmail/types/token-response';

const REFRESH_TOKEN_KEY = 'gmail.refreshToken';

// Refresh the access token this long before Google says it expires.
const EXPIRY_MARGIN_MS = 60 * 1000;

type CachedAccessToken = Readonly<{ accessToken: string; expiresAt: number }>;

export type GmailAuthAdapterDependencies = Readonly<{
  gmailOAuthConfig: GmailOAuthConfig | null;
  secretStorePort: SecretStorePort;
  openInBrowser: (url: string) => Promise<void>;
  fetchFn?: FetchFn;
  now?: () => number;
}>;

// Driven adapter: Gmail sign-in (OAuth 2.0 desktop flow with PKCE) and the
// access token source for GmailApiClient. Tokens stay in the main process.
export class GmailAuthAdapter implements AccountConnectionPort {
  readonly #gmailOAuthConfig: GmailOAuthConfig | null;
  readonly #secretStorePort: SecretStorePort;
  readonly #openInBrowser: (url: string) => Promise<void>;
  readonly #fetchFn: FetchFn;
  readonly #now: () => number;
  #cachedAccessToken: CachedAccessToken | null = null;
  #pendingRefresh: Promise<string> | null = null;

  constructor(dependencies: GmailAuthAdapterDependencies) {
    this.#gmailOAuthConfig = dependencies.gmailOAuthConfig;
    this.#secretStorePort = dependencies.secretStorePort;
    this.#openInBrowser = dependencies.openInBrowser;
    this.#fetchFn = dependencies.fetchFn ?? fetch;
    this.#now = dependencies.now ?? Date.now;
  }

  async getStatus(): Promise<AccountStatus> {
    const refreshToken = await this.#secretStorePort.read(REFRESH_TOKEN_KEY);
    return { connected: refreshToken !== null };
  }

  async connect(): Promise<AccountStatus> {
    const gmailOAuthConfig = this.#requireConfig();
    const pkcePair = createPkcePair();
    const state = createOAuthState();
    const oauthLoopbackServer = await startOAuthLoopbackServer(state);
    await this.#openInBrowser(
      buildAuthorizationUrl({
        clientId: gmailOAuthConfig.clientId,
        redirectUri: oauthLoopbackServer.redirectUri,
        codeChallenge: pkcePair.challenge,
        state,
      }),
    );
    const authorizationCode = await oauthLoopbackServer.authorizationCode.catch(
      (error: unknown) => {
        throw new MailError('AUTH_FAILED', 'Gmail sign-in did not complete.', { cause: error });
      },
    );
    const tokenResponse = await this.#requestToken({
      grant_type: 'authorization_code',
      code: authorizationCode,
      code_verifier: pkcePair.verifier,
      redirect_uri: oauthLoopbackServer.redirectUri,
    });
    if (tokenResponse.refreshToken === null) {
      throw new MailError('AUTH_FAILED', 'Google did not send a refresh token.');
    }
    await this.#secretStorePort.write(REFRESH_TOKEN_KEY, tokenResponse.refreshToken);
    this.#cacheAccessToken(tokenResponse);
    return { connected: true };
  }

  // Returns a valid access token. Refreshes it when needed. Parallel callers
  // share one refresh request.
  getAccessToken(): Promise<string> {
    const cachedAccessToken = this.#cachedAccessToken;
    const isFresh =
      cachedAccessToken !== null && cachedAccessToken.expiresAt - EXPIRY_MARGIN_MS > this.#now();
    return isFresh ? Promise.resolve(cachedAccessToken.accessToken) : this.#sharedRefresh();
  }

  #sharedRefresh(): Promise<string> {
    this.#pendingRefresh ??= this.#refreshAccessToken().finally(() => {
      this.#pendingRefresh = null;
    });
    return this.#pendingRefresh;
  }

  async #refreshAccessToken(): Promise<string> {
    const refreshToken = await this.#secretStorePort.read(REFRESH_TOKEN_KEY);
    if (refreshToken === null) {
      throw new MailError('NOT_CONNECTED', 'No Gmail account is connected.');
    }
    const tokenResponse = await this.#requestToken({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }).catch(async (error: unknown) => {
      // The refresh token was revoked or expired. Forget it, so the UI asks
      // the user to connect again.
      const isRevoked = error instanceof MailError && error.code === 'AUTH_FAILED';
      if (isRevoked) {
        await this.#secretStorePort.remove(REFRESH_TOKEN_KEY);
      }
      throw isRevoked
        ? new MailError('NOT_CONNECTED', 'Gmail access expired. Connect again.', { cause: error })
        : error;
    });
    this.#cacheAccessToken(tokenResponse);
    return tokenResponse.accessToken;
  }

  #cacheAccessToken(tokenResponse: TokenResponse): void {
    this.#cachedAccessToken = {
      accessToken: tokenResponse.accessToken,
      expiresAt: this.#now() + tokenResponse.expiresInSeconds * 1000,
    };
  }

  #requireConfig(): GmailOAuthConfig {
    if (this.#gmailOAuthConfig === null) {
      throw new MailError(
        'AUTH_FAILED',
        'Gmail OAuth client is not set. Add MAIN_VITE_GMAIL_CLIENT_ID and ' +
          'MAIN_VITE_GMAIL_CLIENT_SECRET to .env.local.',
      );
    }
    return this.#gmailOAuthConfig;
  }

  async #requestToken(params: Record<string, string>): Promise<TokenResponse> {
    const gmailOAuthConfig = this.#requireConfig();
    const response = await this.#fetchFn(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        ...params,
        client_id: gmailOAuthConfig.clientId,
        client_secret: gmailOAuthConfig.clientSecret,
      }).toString(),
    }).catch((error: unknown) => {
      throw new MailError('PROVIDER_UNAVAILABLE', 'Could not reach Google sign-in.', {
        cause: error,
      });
    });
    // Google answers 400 `invalid_grant` for a revoked or expired grant.
    if (response.status === 400 || response.status === 401) {
      throw new MailError(
        'AUTH_FAILED',
        `Google refused the token request (HTTP ${response.status}).`,
      );
    }
    if (!response.ok) {
      throw new MailError(
        'PROVIDER_UNAVAILABLE',
        `Google sign-in failed (HTTP ${response.status}).`,
      );
    }
    const json: unknown = await response.json();
    let tokenResponse: TokenResponse;
    try {
      tokenResponse = parseTokenResponse(json);
    } catch (error) {
      throw new MailError('AUTH_FAILED', 'Google sent an unexpected token response.', {
        cause: error,
      });
    }
    return tokenResponse;
  }
}
