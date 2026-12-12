import { describe, expect, it } from 'vitest';
import { RemoteImageUrl } from '@main/modules/mail/domain/value-objects/remote-image-url';

describe('RemoteImageUrl', () => {
  it('allows an https URL, and normalizes it', () => {
    expect(RemoteImageUrl.from(' https://Example.com/a b.png ')?.value).toBe(
      'https://example.com/a%20b.png',
    );
  });

  it.each([
    'http://example.com/a.png',
    'data:image/png;base64,AQID',
    'cid:logo@example.com',
    'javascript:alert(1)',
    'file:///etc/passwd',
    'https://user:secret@example.com/a.png',
    '/relative.png',
    'not a url',
    '',
  ])('rejects %s', (value) => {
    expect(RemoteImageUrl.from(value)).toBeNull();
  });

  it('rejects a URL longer than MAX_LENGTH', () => {
    const path = 'a'.repeat(RemoteImageUrl.MAX_LENGTH);

    expect(RemoteImageUrl.from(`https://example.com/${path}`)).toBeNull();
  });
});
