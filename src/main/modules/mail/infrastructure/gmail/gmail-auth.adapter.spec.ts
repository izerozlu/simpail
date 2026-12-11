import { describe, expect, it, vi } from 'vitest';
import type { SecretStorePort } from '@main/modules/mail/application/ports/secret-store.port';
import { FakeSecretStorePort } from '@main/modules/mail/application/testing/fake-secret-store.port';
import { GmailAuthAdapter } from '@main/modules/mail/infrastructure/gmail/gmail-auth.adapter';
import type { FetchFn } from '@main/modules/mail/infrastructure/gmail/types/fetch-fn';

const REFRESH_TOKEN_KEY = 'gmail.refreshToken';

const tokenResponse = (accessToken: string, status = 200): Response =>
  new Response(
    JSON.stringify(
      status === 200 ? { access_token: accessToken, expires_in: 3600 } : { error: 'invalid_grant' },
    ),
    { status },
  );

const createGmailAuthAdapter = (
  secretStorePort: SecretStorePort,
  fetchFn: FetchFn,
  now = () => 0,
) =>
  new GmailAuthAdapter({
    gmailOAuthConfig: { clientId: 'client-id', clientSecret: 'client-secret' },
    secretStorePort,
    openInBrowser: () => Promise.resolve(),
    fetchFn,
    now,
  });

describe('GmailAuthAdapter', () => {
  it('is connected only when a refresh token is stored', async () => {
    const fetchFn = vi.fn<FetchFn>();

    await expect(
      createGmailAuthAdapter(new FakeSecretStorePort(), fetchFn).getStatus(),
    ).resolves.toEqual({ connected: false });
    await expect(
      createGmailAuthAdapter(
        new FakeSecretStorePort({ [REFRESH_TOKEN_KEY]: 'refresh' }),
        fetchFn,
      ).getStatus(),
    ).resolves.toEqual({ connected: true });
  });

  it('fails with NOT_CONNECTED when there is no refresh token', async () => {
    const fetchFn = vi.fn<FetchFn>();

    await expect(
      createGmailAuthAdapter(new FakeSecretStorePort(), fetchFn).getAccessToken(),
    ).rejects.toMatchObject({ code: 'NOT_CONNECTED' });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('refreshes once for parallel callers, then reuses the token until it expires', async () => {
    let time = 0;
    let refreshCount = 0;
    const fetchFn = vi.fn<FetchFn>(() => {
      refreshCount += 1;
      return Promise.resolve(tokenResponse(`token-${refreshCount}`));
    });
    const gmailAuthAdapter = createGmailAuthAdapter(
      new FakeSecretStorePort({ [REFRESH_TOKEN_KEY]: 'refresh' }),
      fetchFn,
      () => time,
    );

    const accessTokens = await Promise.all([
      gmailAuthAdapter.getAccessToken(),
      gmailAuthAdapter.getAccessToken(),
    ]);
    expect(accessTokens).toEqual(['token-1', 'token-1']);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const body = new URLSearchParams(String(fetchFn.mock.calls[0]?.[1]?.body));
    expect(body.get('grant_type')).toBe('refresh_token');
    expect(body.get('refresh_token')).toBe('refresh');

    await expect(gmailAuthAdapter.getAccessToken()).resolves.toBe('token-1');
    time = 3600 * 1000;
    await expect(gmailAuthAdapter.getAccessToken()).resolves.toBe('token-2');
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  it('forgets a revoked refresh token and reports NOT_CONNECTED', async () => {
    const secretStorePort = new FakeSecretStorePort({ [REFRESH_TOKEN_KEY]: 'revoked' });
    const fetchFn = vi.fn<FetchFn>(() => Promise.resolve(tokenResponse('', 400)));
    const gmailAuthAdapter = createGmailAuthAdapter(secretStorePort, fetchFn);

    await expect(gmailAuthAdapter.getAccessToken()).rejects.toMatchObject({
      code: 'NOT_CONNECTED',
    });
    await expect(secretStorePort.read(REFRESH_TOKEN_KEY)).resolves.toBeNull();
  });
});
