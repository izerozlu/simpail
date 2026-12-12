import { createServer, request as httpRequest, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MAX_IMAGE_BYTES } from '@main/modules/mail/domain/policies/image-content.policy';
import { RemoteImageUrl } from '@main/modules/mail/domain/value-objects/remote-image-url';
import { HttpsRemoteImageAdapter } from '@main/modules/mail/infrastructure/web/https-remote-image.adapter';

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47]);

// A local HTTP server. The adapter talks plain HTTP to it through
// `http.request`, but gets `https://127.0.0.1:<port>` addresses, as in real use.
const startImageServer = async () => {
  const requestHeaders: Array<Readonly<Record<string, string | Array<string> | undefined>>> = [];
  const server: Server = createServer((request, response) => {
    requestHeaders.push(request.headers);
    const routes = {
      '/logo.png': () => {
        response.writeHead(200, { 'Content-Type': 'image/png' }).end(PNG_BYTES);
      },
      '/redirect': () => {
        response.writeHead(302, { Location: '/logo.png' }).end();
      },
      '/redirect-http': () => {
        response.writeHead(302, { Location: 'http://example.com/logo.png' }).end();
      },
      '/loop': () => {
        response.writeHead(302, { Location: '/loop' }).end();
      },
      '/page.html': () => {
        response.writeHead(200, { 'Content-Type': 'text/html' }).end('<p>Hi</p>');
      },
      '/image.svg': () => {
        response.writeHead(200, { 'Content-Type': 'image/svg+xml' }).end('<svg/>');
      },
      '/too-large.png': () => {
        // No Content-Length, so the adapter must count the bytes.
        response.writeHead(200, { 'Content-Type': 'image/png' });
        response.end(Buffer.alloc(MAX_IMAGE_BYTES + 1));
      },
      '/slow.png': () => {
        response.writeHead(200, { 'Content-Type': 'image/png' });
        response.write(PNG_BYTES);
      },
    };
    const path = request.url ?? '';
    if (Object.hasOwn(routes, path)) {
      routes[path as keyof typeof routes]();
    } else {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address() as AddressInfo;
  return { server, requestHeaders, baseUrl: `https://127.0.0.1:${port}` };
};

const remoteImageUrl = (value: string): RemoteImageUrl => {
  const url = RemoteImageUrl.from(value);
  if (url === null) {
    throw new Error(`Bad test URL: ${value}`);
  }
  return url;
};

// The test server is on 127.0.0.1, so this adapter allows that one address.
const testAdapter = () =>
  new HttpsRemoteImageAdapter({
    requestFn: httpRequest,
    isAllowedAddress: (address) => address === '127.0.0.1',
    timeoutMs: 500,
  });

describe('HttpsRemoteImageAdapter', () => {
  let imageServer: Awaited<ReturnType<typeof startImageServer>>;

  beforeEach(async () => {
    imageServer = await startImageServer();
  });

  afterEach(() => {
    imageServer.server.closeAllConnections();
    imageServer.server.close();
  });

  it('loads an image, with no cookies and no referrer', async () => {
    const url = remoteImageUrl(`${imageServer.baseUrl}/logo.png`);

    const remoteImage = await testAdapter().fetchImage(url);

    expect(remoteImage?.url).toBe(url);
    expect(remoteImage?.mimeType).toBe('image/png');
    expect(Buffer.from(remoteImage?.bytes ?? [])).toEqual(PNG_BYTES);
    expect(imageServer.requestHeaders[0]).not.toHaveProperty('cookie');
    expect(imageServer.requestHeaders[0]).not.toHaveProperty('referer');
    expect(imageServer.requestHeaders[0]?.['user-agent']).toBe('Mozilla/5.0');
  });

  it('follows a redirect, and keeps the address of the email', async () => {
    const url = remoteImageUrl(`${imageServer.baseUrl}/redirect`);

    const remoteImage = await testAdapter().fetchImage(url);

    expect(remoteImage?.url).toBe(url);
    expect(remoteImage?.bytes.byteLength).toBe(PNG_BYTES.byteLength);
  });

  it.each([
    '/redirect-http',
    '/loop',
    '/page.html',
    '/image.svg',
    '/too-large.png',
    '/missing.png',
  ])('resolves to null for %s', async (path) => {
    await expect(
      testAdapter().fetchImage(remoteImageUrl(`${imageServer.baseUrl}${path}`)),
    ).resolves.toBeNull();
  });

  it('stops after MAX_REDIRECTS redirects', async () => {
    await testAdapter().fetchImage(remoteImageUrl(`${imageServer.baseUrl}/loop`));

    expect(imageServer.requestHeaders).toHaveLength(HttpsRemoteImageAdapter.MAX_REDIRECTS + 1);
  });

  it('resolves to null when the server is too slow', async () => {
    await expect(
      testAdapter().fetchImage(remoteImageUrl(`${imageServer.baseUrl}/slow.png`)),
    ).resolves.toBeNull();
  });

  it('never calls a local address with the default address check', async () => {
    const adapter = new HttpsRemoteImageAdapter({ requestFn: httpRequest, timeoutMs: 500 });
    const port = new URL(imageServer.baseUrl).port;

    const byIpAddress = await adapter.fetchImage(remoteImageUrl(`${imageServer.baseUrl}/logo.png`));
    const byName = await adapter.fetchImage(remoteImageUrl(`https://localhost:${port}/logo.png`));

    expect(byIpAddress).toBeNull();
    expect(byName).toBeNull();
    expect(imageServer.requestHeaders).toHaveLength(0);
  });
});
