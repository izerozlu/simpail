import { describe, expect, it } from 'vitest';
import { startOAuthLoopbackServer } from '@main/modules/mail/infrastructure/gmail/oauth-loopback.server';

describe('startOAuthLoopbackServer', () => {
  it('listens on 127.0.0.1 and resolves with the code when the state matches', async () => {
    const oauthLoopbackServer = await startOAuthLoopbackServer('state-1');
    expect(oauthLoopbackServer.redirectUri).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/u);

    const ignoredResponse = await fetch(`${oauthLoopbackServer.redirectUri}/favicon.ico`);
    expect(ignoredResponse.status).toBe(404);
    const response = await fetch(`${oauthLoopbackServer.redirectUri}/?code=abc&state=state-1`);

    expect(response.status).toBe(200);
    await expect(oauthLoopbackServer.authorizationCode).resolves.toBe('abc');
  });

  it('rejects when the state does not match', async () => {
    const oauthLoopbackServer = await startOAuthLoopbackServer('state-1');
    const rejection = expect(oauthLoopbackServer.authorizationCode).rejects.toThrow(
      'state does not match',
    );

    await fetch(`${oauthLoopbackServer.redirectUri}/?code=abc&state=other`);

    await rejection;
  });

  it('rejects when the user denies access', async () => {
    const oauthLoopbackServer = await startOAuthLoopbackServer('state-1');
    const rejection = expect(oauthLoopbackServer.authorizationCode).rejects.toThrow(
      'access_denied',
    );

    await fetch(`${oauthLoopbackServer.redirectUri}/?error=access_denied&state=state-1`);

    await rejection;
  });

  it('rejects after the timeout', async () => {
    const oauthLoopbackServer = await startOAuthLoopbackServer('state-1', 10);

    await expect(oauthLoopbackServer.authorizationCode).rejects.toThrow('timed out');
  });
});
