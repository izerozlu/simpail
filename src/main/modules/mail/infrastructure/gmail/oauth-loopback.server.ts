import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

// A one-time HTTP server on 127.0.0.1 that receives the OAuth redirect.
// It listens on a random free port and closes after the first callback, an
// error, or the timeout.

const DEFAULT_TIMEOUT_MS = 5 * 60 * 1000;

const responseHtml = (message: string): string =>
  `<!doctype html><html><head><meta charset="utf-8"><title>Email client</title></head>` +
  `<body style="font-family: system-ui; padding: 2rem">${message}</body></html>`;

export type OAuthLoopbackServer = Readonly<{
  redirectUri: string;
  // Resolves with the authorization code. Rejects on error, state mismatch or timeout.
  authorizationCode: Promise<string>;
}>;

type Outcome = Readonly<{ authorizationCode: string }> | Readonly<{ error: Error }>;

const toOutcome = (url: URL, expectedState: string): Outcome | null => {
  const error = url.searchParams.get('error');
  const authorizationCode = url.searchParams.get('code');
  const isCallback = error !== null || authorizationCode !== null;
  const isStateValid = url.searchParams.get('state') === expectedState;
  return !isCallback
    ? null
    : !isStateValid
      ? { error: new Error('Sign-in state does not match.') }
      : error === null && authorizationCode !== null
        ? { authorizationCode }
        : { error: new Error(`Sign-in was refused: ${error ?? 'unknown error'}.`) };
};

export const startOAuthLoopbackServer = async (
  expectedState: string,
  timeoutMs = DEFAULT_TIMEOUT_MS,
): Promise<OAuthLoopbackServer> => {
  const server = createServer();
  const { promise: authorizationCode, resolve, reject } = Promise.withResolvers<string>();

  const timer = setTimeout(() => {
    server.close();
    reject(new Error('Sign-in timed out.'));
  }, timeoutMs);

  server.on('request', (request: IncomingMessage, response: ServerResponse) => {
    // Requests that are not the callback (for example /favicon.ico) get a 404.
    const outcome = toOutcome(new URL(request.url ?? '/', 'http://127.0.0.1'), expectedState);
    response.writeHead(outcome === null ? 404 : 200, {
      'Content-Type': 'text/html; charset=utf-8',
    });
    response.end(
      responseHtml(
        outcome !== null && 'authorizationCode' in outcome
          ? 'Sign-in is complete. You can close this window.'
          : 'Sign-in failed. Go back to the app and try again.',
      ),
    );
    if (outcome !== null) {
      clearTimeout(timer);
      server.close();
      if ('authorizationCode' in outcome) {
        resolve(outcome.authorizationCode);
      } else {
        reject(outcome.error);
      }
    }
  });

  await new Promise<void>((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(0, '127.0.0.1', () => {
      resolveListen();
    });
  });
  const { port } = server.address() as AddressInfo;

  return { redirectUri: `http://127.0.0.1:${port}`, authorizationCode };
};
