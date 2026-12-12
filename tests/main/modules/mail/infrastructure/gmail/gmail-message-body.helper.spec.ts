import { describe, expect, it } from 'vitest';
import {
  decodePartData,
  findBodyText,
} from '@main/modules/mail/infrastructure/gmail/gmail-message-body.helper';
import { gmailMessagePartSchema } from '@main/modules/mail/infrastructure/gmail/schemas/gmail-message-part.schema';

const toBase64Url = (bytes: Uint8Array): string => Buffer.from(bytes).toString('base64url');

type TextPartExtra = Readonly<{
  filename?: string;
  headers?: ReadonlyArray<Readonly<{ name: string; value: string }>>;
}>;

const textPart = (mimeType: string, text: string, extra: TextPartExtra = {}) => ({
  mimeType,
  body: { data: toBase64Url(new TextEncoder().encode(text)) },
  ...extra,
});

describe('decodePartData', () => {
  it('decodes base64url UTF-8 text', () => {
    expect(decodePartData(toBase64Url(new TextEncoder().encode('Grüße ✓')), 'utf8')).toBe(
      'Grüße ✓',
    );
  });

  it('decodes text in the charset of the part', () => {
    // "café" in ISO-8859-1.
    expect(
      decodePartData(toBase64Url(new Uint8Array([0x63, 0x61, 0x66, 0xe9])), 'iso-8859-1'),
    ).toBe('café');
  });

  it('falls back to UTF-8 for an unknown charset', () => {
    expect(decodePartData(toBase64Url(new TextEncoder().encode('hi')), 'no-such-charset')).toBe(
      'hi',
    );
  });
});

describe('findBodyText', () => {
  const message = gmailMessagePartSchema.parse({
    mimeType: 'multipart/mixed',
    parts: [
      {
        mimeType: 'multipart/alternative',
        parts: [
          textPart('text/plain', 'Plain body'),
          textPart('text/html', '<p>Html body</p>', {
            headers: [{ name: 'content-type', value: 'text/html; charset="UTF-8"' }],
          }),
        ],
      },
      textPart('text/html', '<p>Attached page</p>', { filename: 'page.html' }),
    ],
  });

  it('finds the HTML and plain text bodies in nested parts', () => {
    expect(findBodyText(message, 'text/html')).toBe('<p>Html body</p>');
    expect(findBodyText(message, 'text/plain')).toBe('Plain body');
  });

  it('reads a single-part message from the root part', () => {
    const singlePart = gmailMessagePartSchema.parse(textPart('text/plain', 'Only text'));

    expect(findBodyText(singlePart, 'text/plain')).toBe('Only text');
    expect(findBodyText(singlePart, 'text/html')).toBeNull();
  });

  it('skips attachments, also when their type is text', () => {
    const onlyAttachment = gmailMessagePartSchema.parse({
      mimeType: 'multipart/mixed',
      parts: [textPart('text/html', '<p>File</p>', { filename: 'file.html' })],
    });

    expect(findBodyText(onlyAttachment, 'text/html')).toBeNull();
  });
});
