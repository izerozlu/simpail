import DOMPurify, { type Config } from 'dompurify';

// Email HTML is untrusted. It is sanitized here, then shown only in an iframe
// with `sandbox="allow-popups"`: no scripts, an opaque origin, no forms.
// This CSP is a second guard. It blocks remote content (tracking pixels,
// remote CSS and fonts), so only inline styles and `data:` images load.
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

// Returns a full HTML document for the `srcdoc` of the sandboxed iframe.
export const buildEmailDocument = (rawHtml: string): string => {
  // With WHOLE_DOCUMENT, DOMPurify returns the `<html>` element of its own
  // inert document, so the head can be changed before one final serialization.
  const sanitizedNode: Node | null = DOMPurify.sanitize(rawHtml, SANITIZE_CONFIG);
  const htmlElement = sanitizedNode?.ownerDocument?.documentElement ?? null;
  return htmlElement === null ? EMPTY_DOCUMENT : addEmailHead(htmlElement);
};
