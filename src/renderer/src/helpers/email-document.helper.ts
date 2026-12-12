import DOMPurify, { type Config } from 'dompurify';
import type { InlineImageView } from '@shared/ipc/mail/types/inline-image-view';
import type { RemoteImageView } from '@shared/ipc/mail/types/remote-image-view';

// Email HTML is untrusted. It is sanitized here, then shown only in an iframe
// with `sandbox="allow-popups"`: no scripts, an opaque origin, no forms.
// This CSP is a second guard. It blocks remote content (tracking pixels,
// remote CSS and fonts), so only inline styles and `data:` images load.
// Inline (`cid:`) images, and remote images that the user chose to load,
// come from the main process as `data:` URIs.
const EMAIL_CONTENT_SECURITY_POLICY =
  "default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:";

const BASE_STYLE = [
  'body { margin: 0; padding: 24px; font-family: system-ui, sans-serif; font-size: 14px;',
  'line-height: 1.5; color: #171717; background: #fff; overflow-wrap: anywhere; }',
  'img { max-width: 100%; height: auto; }',
].join(' ');

const SANITIZE_CONFIG: Config & { RETURN_DOM: true } = {
  // Keep `<head>`, so the `<style>` blocks of the email keep working.
  WHOLE_DOCUMENT: true,
  RETURN_DOM: true,
  FORBID_TAGS: ['form', 'input', 'button', 'select', 'textarea', 'base', 'meta', 'link'],
  FORBID_ATTR: ['action', 'formaction', 'srcset'],
};

// Shown when the HTML cannot be parsed at all.
const EMPTY_DOCUMENT = '<!doctype html><html><head></head><body></body></html>';

const createHeadElement = (htmlElement: HTMLElement, tagName: string): HTMLElement =>
  htmlElement.ownerDocument.createElement(tagName);

const addEmailHead = (htmlElement: HTMLElement): string => {
  const headElement =
    htmlElement.querySelector('head') ??
    htmlElement.insertBefore(createHeadElement(htmlElement, 'head'), htmlElement.firstChild);

  const contentSecurityPolicy = createHeadElement(htmlElement, 'meta');
  contentSecurityPolicy.setAttribute('http-equiv', 'Content-Security-Policy');
  contentSecurityPolicy.setAttribute('content', EMAIL_CONTENT_SECURITY_POLICY);

  // Links open as popups. The main process sends web links to the system
  // browser and blocks all other popups.
  const base = createHeadElement(htmlElement, 'base');
  base.setAttribute('target', '_blank');

  const style = createHeadElement(htmlElement, 'style');
  style.textContent = BASE_STYLE;

  // The CSP must come first, so it applies before any content of the email.
  // The base style comes before the email styles, so the email can change it.
  headElement.prepend(contentSecurityPolicy, base, style);
  return `<!doctype html>${htmlElement.outerHTML}`;
};

const CID_PREFIX = /^cid:/iu;
const ANGLE_BRACKETS = /^<(?<inner>.*)>$/u;
// The main process makes these URIs. The check is a second guard, so only
// image data can go into `src`.
const DATA_IMAGE_URI = /^data:image\/(?:png|jpeg|gif|webp);base64,/u;

const decodeUriComponentOrKeep = (value: string): string => {
  let decoded: string;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    decoded = value;
  }
  return decoded;
};

// `cid:logo%40example.com` gives `logo@example.com` (RFC 2392).
const toContentId = (cidUrl: string): string => {
  const contentId = decodeUriComponentOrKeep(cidUrl.trim().replace(CID_PREFIX, '')).trim();
  return (ANGLE_BRACKETS.exec(contentId)?.groups?.['inner'] ?? contentId).trim();
};

// The main process names a remote image by this form of its address (the
// WHATWG URL `href`), so the renderer uses the same form. Null when the
// source is not an `https` URL.
const toRemoteImageUrl = (source: string): string | null => {
  const url = URL.parse(source.trim());
  return url?.protocol === 'https:' ? url.href : null;
};

const toDataUriMap = (entries: ReadonlyArray<readonly [string, string]>): Map<string, string> =>
  new Map(entries.filter(([, dataUri]) => DATA_IMAGE_URI.test(dataUri)));

// With WHOLE_DOCUMENT, DOMPurify returns the `<html>` element of its own
// inert document, so the DOM can be changed before one final serialization.
const sanitizeToHtmlElement = (rawHtml: string): HTMLElement | null => {
  const sanitizedNode: Node | null = DOMPurify.sanitize(rawHtml, SANITIZE_CONFIG);
  return sanitizedNode?.ownerDocument?.documentElement ?? null;
};

// Points each `cid:` image to its inline image, and each loaded remote image
// to its data. This runs on the sanitized DOM, so it only changes `src` values
// that DOMPurify kept. A `cid:` image without a match loses its `src`, so the
// iframe does not try to load it. A remote image that is not loaded keeps its
// address, and the CSP of the iframe blocks it.
const replaceImageSources = (
  htmlElement: HTMLElement,
  inlineImages: ReadonlyArray<InlineImageView>,
  remoteImages: ReadonlyArray<RemoteImageView>,
): void => {
  const dataUriByContentId = toDataUriMap(
    inlineImages.map((inlineImage) => [inlineImage.contentId, inlineImage.dataUri] as const),
  );
  const dataUriByUrl = toDataUriMap(
    remoteImages.map((remoteImage) => [remoteImage.url, remoteImage.dataUri] as const),
  );
  for (const imageElement of htmlElement.querySelectorAll('img[src]')) {
    const source = imageElement.getAttribute('src')?.trim() ?? '';
    const isCid = CID_PREFIX.test(source);
    const remoteImageUrl = isCid ? null : toRemoteImageUrl(source);
    const dataUri = isCid
      ? dataUriByContentId.get(toContentId(source))
      : remoteImageUrl === null
        ? source
        : (dataUriByUrl.get(remoteImageUrl) ?? source);
    if (dataUri === undefined) {
      imageElement.removeAttribute('src');
    } else if (dataUri !== source) {
      imageElement.setAttribute('src', dataUri);
    }
  }
};

// Returns a full HTML document for the `srcdoc` of the sandboxed iframe.
// `inlineImages` replace the `cid:` images of the email, and `remoteImages`
// replace the remote images that the user chose to load.
export const buildEmailDocument = (
  rawHtml: string,
  inlineImages: ReadonlyArray<InlineImageView> = [],
  remoteImages: ReadonlyArray<RemoteImageView> = [],
): string => {
  const htmlElement = sanitizeToHtmlElement(rawHtml);
  if (htmlElement !== null) {
    replaceImageSources(htmlElement, inlineImages, remoteImages);
  }
  return htmlElement === null ? EMPTY_DOCUMENT : addEmailHead(htmlElement);
};

// Returns the `https` image addresses of the email that the sanitizer keeps,
// once each, in document order. Plain `http` images are not loaded.
export const findRemoteImageUrls = (rawHtml: string): Array<string> => {
  const htmlElement = sanitizeToHtmlElement(rawHtml);
  const remoteImageUrls =
    htmlElement === null
      ? []
      : Array.from(htmlElement.querySelectorAll('img[src]'), (imageElement) =>
          toRemoteImageUrl(imageElement.getAttribute('src') ?? ''),
        );
  return [
    ...new Set(
      remoteImageUrls.filter((remoteImageUrl): remoteImageUrl is string => remoteImageUrl !== null),
    ),
  ];
};
