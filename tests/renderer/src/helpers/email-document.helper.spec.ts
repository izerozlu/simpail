// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { buildEmailDocument, findRemoteImageUrls } from '@renderer/helpers/email-document.helper';

const parse = (emailDocument: string): Document =>
  new DOMParser().parseFromString(emailDocument, 'text/html');

describe('buildEmailDocument', () => {
  it('removes scripts, event handlers and javascript links', () => {
    const document = parse(
      buildEmailDocument(
        '<p onclick="alert(1)">Hi</p><script>alert(2)</script><a href="javascript:alert(3)">x</a>' +
          '<img src="x" onerror="alert(4)">',
      ),
    );

    expect(document.querySelector('script')).toBeNull();
    expect(document.querySelector('[onclick], [onerror]')).toBeNull();
    expect(document.querySelector('a')?.getAttribute('href')).toBeNull();
    expect(document.querySelector('p')?.textContent).toBe('Hi');
  });

  it('removes forms and iframes', () => {
    const document = parse(
      buildEmailDocument(
        '<form action="https://evil.example"><input name="password"><button>Go</button></form>' +
          '<iframe src="https://evil.example"></iframe>',
      ),
    );

    expect(document.querySelector('form, input, button, iframe')).toBeNull();
  });

  it('replaces the base and meta tags of the email with its own', () => {
    const document = parse(
      buildEmailDocument(
        '<html><head><base href="https://evil.example/"><meta http-equiv="refresh" ' +
          'content="0;url=https://evil.example"></head><body>Hi</body></html>',
      ),
    );

    expect(document.querySelectorAll('base')).toHaveLength(1);
    expect(document.querySelector('base')?.getAttribute('href')).toBeNull();
    expect(document.querySelector('meta[http-equiv="refresh"]')).toBeNull();
  });

  it('puts a strict CSP first in the head and opens links as popups', () => {
    const document = parse(buildEmailDocument('<a href="https://example.com">Link</a>'));

    expect(document.head.firstElementChild?.getAttribute('http-equiv')).toBe(
      'Content-Security-Policy',
    );
    expect(document.head.firstElementChild?.getAttribute('content')).toContain(
      "default-src 'none'",
    );
    expect(document.querySelector('base')?.getAttribute('target')).toBe('_blank');
    expect(document.querySelector('a')?.getAttribute('href')).toBe('https://example.com');
  });

  describe('inline images', () => {
    const PNG_DATA_URI = 'data:image/png;base64,AQID';

    it('replaces cid images with the matching inline image', () => {
      const document = parse(
        buildEmailDocument(
          '<img id="plain" src="cid:logo@example.com"><img id="escaped" src="CID:logo%40example.com">' +
            '<img id="bracketed" src="cid:<logo@example.com>">',
          [{ contentId: 'logo@example.com', dataUri: PNG_DATA_URI }],
        ),
      );

      expect(
        Array.from(document.querySelectorAll('img'), (image) => image.getAttribute('src')),
      ).toEqual([PNG_DATA_URI, PNG_DATA_URI, PNG_DATA_URI]);
    });

    it('removes the src of a cid image without a match', () => {
      const document = parse(
        buildEmailDocument('<img alt="Logo" src="cid:missing@example.com">', [
          { contentId: 'logo@example.com', dataUri: PNG_DATA_URI },
        ]),
      );

      expect(document.querySelector('img')?.hasAttribute('src')).toBe(false);
      expect(document.querySelector('img')?.getAttribute('alt')).toBe('Logo');
    });

    it('does not use an inline image that is not a data image URI', () => {
      const document = parse(
        buildEmailDocument('<img src="cid:a@x"><img src="cid:b@x">', [
          { contentId: 'a@x', dataUri: 'https://tracker.example/pixel.png' },
          { contentId: 'b@x', dataUri: 'data:image/svg+xml;base64,PHN2Zy8+' },
        ]),
      );

      expect(document.querySelectorAll('img[src]')).toHaveLength(0);
    });

    it('keeps other image sources, for the CSP to handle', () => {
      const document = parse(
        buildEmailDocument(
          '<img src="https://example.com/a.png"><img src="data:image/gif;base64,R0">',
        ),
      );

      expect(
        Array.from(document.querySelectorAll('img'), (image) => image.getAttribute('src')),
      ).toEqual(['https://example.com/a.png', 'data:image/gif;base64,R0']);
    });
  });

  describe('remote images', () => {
    const PNG_DATA_URI = 'data:image/png;base64,AQID';

    it('replaces the loaded remote images, and keeps the others for the CSP to block', () => {
      const document = parse(
        buildEmailDocument(
          '<img src=" https://Example.com/a.png"><img src="https://example.com/b.png">',
          [],
          [{ url: 'https://example.com/a.png', dataUri: PNG_DATA_URI }],
        ),
      );

      expect(
        Array.from(document.querySelectorAll('img'), (image) => image.getAttribute('src')),
      ).toEqual([PNG_DATA_URI, 'https://example.com/b.png']);
    });

    it('does not use a remote image that is not a data image URI', () => {
      const document = parse(
        buildEmailDocument(
          '<img src="https://example.com/a.png">',
          [],
          [{ url: 'https://example.com/a.png', dataUri: 'https://tracker.example/pixel.png' }],
        ),
      );

      expect(document.querySelector('img')?.getAttribute('src')).toBe('https://example.com/a.png');
    });
  });

  it('keeps the style blocks of the email head', () => {
    const document = parse(
      buildEmailDocument(
        '<html><head><style>p { color: red; }</style></head><body><p>Hi</p></body></html>',
      ),
    );

    expect(document.head.querySelector('style:last-of-type')?.textContent).toBe(
      'p { color: red; }',
    );
  });
});

describe('findRemoteImageUrls', () => {
  it('returns each https image address once, in normalized form and in order', () => {
    expect(
      findRemoteImageUrls(
        '<img src="https://B.example/1.png"><img src="https://a.example/2.png">' +
          '<img src="https://b.example/1.png"><img src="http://plain.example/3.png">' +
          '<img src="cid:logo@x"><img src="data:image/png;base64,AQID">' +
          '<img srcset="https://c.example/4.png 2x"><div style="background:url(https://d.example/5.png)"></div>',
      ),
    ).toEqual(['https://b.example/1.png', 'https://a.example/2.png']);
  });

  it('returns no addresses for an email without remote images', () => {
    expect(findRemoteImageUrls('<p>Hi</p>')).toEqual([]);
  });
});
