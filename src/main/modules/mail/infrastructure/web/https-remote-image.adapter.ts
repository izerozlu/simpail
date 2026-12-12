import type { ClientRequest, IncomingMessage, RequestOptions } from 'node:http';
import { request as httpsRequest } from 'node:https';
import { isIP, type LookupFunction } from 'node:net';
import type { RemoteImagePort } from '@main/modules/mail/application/ports/remote-image.port';
import {
  IMAGE_MIME_TYPES,
  MAX_IMAGE_BYTES,
  toImageMimeType,
} from '@main/modules/mail/domain/policies/image-content.policy';
import { RemoteImage } from '@main/modules/mail/domain/value-objects/remote-image';
import { RemoteImageUrl } from '@main/modules/mail/domain/value-objects/remote-image-url';
import { isPublicAddress } from '@main/modules/mail/infrastructure/web/public-address.helper';
import { createPublicOnlyLookup } from '@main/modules/mail/infrastructure/web/public-only-lookup.helper';

export type RequestFn = (
  requestOptions: RequestOptions,
  callback: (response: IncomingMessage) => void,
) => ClientRequest;

export type HttpsRemoteImageAdapterOptions = Readonly<{
  // Tests pass `http.request` and a check that allows 127.0.0.1.
  requestFn?: RequestFn;
  isAllowedAddress?: (address: string) => boolean;
  timeoutMs?: number;
}>;

type ImageResponse =
  | Readonly<{ kind: 'image'; mimeType: string; bytes: Uint8Array }>
  | Readonly<{ kind: 'redirect'; location: string }>
  | Readonly<{ kind: 'failed' }>;

// A plain browser name. A special name would make the app easy to spot.
const USER_AGENT = 'Mozilla/5.0';

const IPV6_BRACKETS = /^\[(?<address>.*)\]$/u;

// Reads the body, and stops when it passes `maxBytes`. Resolves to null then.
const readBody = (response: IncomingMessage, maxBytes: number): Promise<Uint8Array | null> =>
  new Promise((resolve, reject) => {
    const chunks: Array<Buffer> = [];
    let byteLength = 0;
    response.on('data', (chunk: Buffer) => {
      byteLength += chunk.byteLength;
      chunks.push(chunk);
      if (byteLength > maxBytes) {
        response.destroy();
        resolve(null);
      }
    });
    response.on('end', () => {
      resolve(Buffer.concat(chunks));
    });
    response.on('error', reject);
  });

const toImageResponse = async (
  response: IncomingMessage,
  requestUrl: URL,
): Promise<ImageResponse> => {
  const statusCode = response.statusCode ?? 0;
  const { location } = response.headers;
  const mimeType = response.headers['content-type'] ?? '';
  const declaredLength = Number(response.headers['content-length'] ?? 0);
  const isRedirect = statusCode >= 300 && statusCode < 400 && location !== undefined;
  const isImage =
    statusCode === 200 && toImageMimeType(mimeType) !== null && declaredLength <= MAX_IMAGE_BYTES;
  let imageResponse: ImageResponse;
  if (isImage) {
    const bytes = await readBody(response, MAX_IMAGE_BYTES);
    imageResponse = bytes === null ? { kind: 'failed' } : { kind: 'image', mimeType, bytes };
  } else {
    response.destroy();
    imageResponse =
      isRedirect && location !== undefined
        ? { kind: 'redirect', location: new URL(location, requestUrl).href }
        : { kind: 'failed' };
  }
  return imageResponse;
};

// Driven adapter: downloads remote images from the main process, so the
// renderer never calls the web. It sends no cookies, no referrer and a plain
// browser name. It calls only public addresses: IP addresses in the URL are
// checked here, and names are checked by the DNS lookup. Only `https`, at most
// MAX_REDIRECTS redirects, image types only, and size and time limits.
export class HttpsRemoteImageAdapter implements RemoteImagePort {
  static readonly MAX_REDIRECTS = 3;
  static readonly DEFAULT_TIMEOUT_MS = 10_000;

  readonly #requestFn: RequestFn;
  readonly #isAllowedAddress: (address: string) => boolean;
  readonly #lookup: LookupFunction;
  readonly #timeoutMs: number;

  constructor(httpsRemoteImageAdapterOptions: HttpsRemoteImageAdapterOptions = {}) {
    this.#requestFn = httpsRemoteImageAdapterOptions.requestFn ?? httpsRequest;
    this.#isAllowedAddress = httpsRemoteImageAdapterOptions.isAllowedAddress ?? isPublicAddress;
    this.#lookup = createPublicOnlyLookup(this.#isAllowedAddress);
    this.#timeoutMs =
      httpsRemoteImageAdapterOptions.timeoutMs ?? HttpsRemoteImageAdapter.DEFAULT_TIMEOUT_MS;
  }

  async fetchImage(remoteImageUrl: RemoteImageUrl): Promise<RemoteImage | null> {
    let remoteImage: RemoteImage | null;
    try {
      remoteImage = await this.#fetchFollowingRedirects(remoteImageUrl, remoteImageUrl, 0);
    } catch {
      remoteImage = null;
    }
    return remoteImage;
  }

  async #fetchFollowingRedirects(
    remoteImageUrl: RemoteImageUrl,
    currentUrl: RemoteImageUrl,
    redirectCount: number,
  ): Promise<RemoteImage | null> {
    const imageResponse = await this.#get(new URL(currentUrl.value));
    const redirectUrl =
      imageResponse.kind === 'redirect' && redirectCount < HttpsRemoteImageAdapter.MAX_REDIRECTS
        ? RemoteImageUrl.from(imageResponse.location)
        : null;
    return imageResponse.kind === 'image'
      ? RemoteImage.from(remoteImageUrl, imageResponse.mimeType, imageResponse.bytes)
      : redirectUrl === null
        ? null
        : this.#fetchFollowingRedirects(remoteImageUrl, redirectUrl, redirectCount + 1);
  }

  #get(requestUrl: URL): Promise<ImageResponse> {
    const hostname =
      IPV6_BRACKETS.exec(requestUrl.hostname)?.groups?.['address'] ?? requestUrl.hostname;
    // Node does not call `lookup` for an IP address, so check it here.
    const isBlockedIpAddress = isIP(hostname) !== 0 && !this.#isAllowedAddress(hostname);
    return isBlockedIpAddress
      ? Promise.resolve({ kind: 'failed' })
      : new Promise((resolve, reject) => {
          const clientRequest = this.#requestFn(
            {
              hostname,
              port: requestUrl.port.length > 0 ? Number(requestUrl.port) : undefined,
              path: `${requestUrl.pathname}${requestUrl.search}`,
              method: 'GET',
              headers: { Accept: IMAGE_MIME_TYPES.join(', '), 'User-Agent': USER_AGENT },
              lookup: this.#lookup,
              signal: AbortSignal.timeout(this.#timeoutMs),
            },
            (response) => {
              toImageResponse(response, requestUrl).then(resolve, reject);
            },
          );
          clientRequest.on('error', reject);
          clientRequest.end();
        });
  }
}
