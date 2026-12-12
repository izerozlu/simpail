import { describe, expect, it } from 'vitest';
import { MAX_IMAGE_BYTES } from '@main/modules/mail/domain/policies/image-content.policy';
import {
  findInlineImageParts,
  findReferencedContentIds,
  MAX_TOTAL_INLINE_IMAGE_BYTES,
  normalizeContentId,
} from '@main/modules/mail/infrastructure/gmail/gmail-inline-image.helper';
import {
  type GmailMessagePart,
  gmailMessagePartSchema,
} from '@main/modules/mail/infrastructure/gmail/schemas/gmail-message-part.schema';

const imagePart = (
  contentId: string,
  body: Readonly<{ data?: string; attachmentId?: string; size: number }>,
  mimeType = 'image/png',
) => ({
  mimeType,
  filename: `${contentId}.png`,
  headers: [{ name: 'Content-ID', value: `<${contentId}>` }],
  body,
});

const message = (parts: ReadonlyArray<object>): GmailMessagePart =>
  gmailMessagePartSchema.parse({
    mimeType: 'multipart/related',
    parts: [{ mimeType: 'text/html', body: { data: 'PGI-', size: 3 } }, ...parts],
  });

describe('normalizeContentId', () => {
  it('removes the angle brackets and spaces of a Content-ID header', () => {
    expect(normalizeContentId(' <logo@example.com> ')).toBe('logo@example.com');
    expect(normalizeContentId('logo@example.com')).toBe('logo@example.com');
  });
});

describe('findReferencedContentIds', () => {
  it('finds each cid link, and decodes URL escapes', () => {
    const html =
      '<img src="cid:a@x"><img src=\'CID:b%40x\'><div style="background:url(cid:c@x)"></div>' +
      '<img src="cid:bad%zz">';

    expect(findReferencedContentIds(html)).toEqual(new Set(['a@x', 'b@x', 'c@x', 'bad%zz']));
  });
});

describe('findInlineImageParts', () => {
  it('returns the linked image parts, with their data or attachment ID', () => {
    const payload = message([
      imagePart('a@x', { data: 'AQID', size: 3 }),
      {
        mimeType: 'multipart/mixed',
        parts: [imagePart('b@x', { attachmentId: 'att-b', size: 9 })],
      },
    ]);

    expect(findInlineImageParts(payload, '<img src="cid:a@x"><img src="cid:b@x">')).toEqual([
      { contentId: 'a@x', mimeType: 'image/png', size: 3, source: { kind: 'data', data: 'AQID' } },
      {
        contentId: 'b@x',
        mimeType: 'image/png',
        size: 9,
        source: { kind: 'attachment', attachmentId: 'att-b' },
      },
    ]);
  });

  it('leaves out parts that the HTML does not link', () => {
    const payload = message([imagePart('photo@x', { attachmentId: 'att', size: 9 })]);

    expect(findInlineImageParts(payload, '<p>No images</p>')).toEqual([]);
  });

  it('leaves out types that are not allowed, parts without bytes, and parts that are too large', () => {
    const payload = message([
      imagePart('svg@x', { data: 'AQID', size: 3 }, 'image/svg+xml'),
      imagePart('empty@x', { size: 0 }),
      imagePart('big@x', { attachmentId: 'att', size: MAX_IMAGE_BYTES + 1 }),
    ]);

    expect(
      findInlineImageParts(
        payload,
        '<img src="cid:svg@x"><img src="cid:empty@x"><img src="cid:big@x">',
      ),
    ).toEqual([]);
  });

  it('stops adding parts when the total size passes the limit of one message', () => {
    const partSize = MAX_IMAGE_BYTES;
    const partCount = Math.floor(MAX_TOTAL_INLINE_IMAGE_BYTES / partSize) + 1;
    const contentIds = Array.from({ length: partCount }, (_, index) => `img${index}@x`);
    const payload = message(
      contentIds.map((contentId) =>
        imagePart(contentId, { attachmentId: contentId, size: partSize }),
      ),
    );
    const html = contentIds.map((contentId) => `<img src="cid:${contentId}">`).join('');

    expect(findInlineImageParts(payload, html)).toHaveLength(partCount - 1);
  });
});
