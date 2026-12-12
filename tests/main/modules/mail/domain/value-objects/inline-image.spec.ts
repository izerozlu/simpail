import { describe, expect, it } from 'vitest';
import { MAX_IMAGE_BYTES } from '@main/modules/mail/domain/policies/image-content.policy';
import { InlineImage } from '@main/modules/mail/domain/value-objects/inline-image';

const bytes = new Uint8Array([1, 2, 3]);

describe('InlineImage', () => {
  it('makes an image with the normalized MIME type', () => {
    expect(InlineImage.from('logo@example.com', 'image/jpg', bytes)).toMatchObject({
      contentId: 'logo@example.com',
      mimeType: 'image/jpeg',
      bytes,
    });
  });

  it('rejects an empty content ID', () => {
    expect(InlineImage.from('', 'image/png', bytes)).toBeNull();
  });

  it('rejects a type or a size that the image content policy does not allow', () => {
    expect(InlineImage.from('a', 'image/svg+xml', bytes)).toBeNull();
    expect(InlineImage.from('a', 'image/png', new Uint8Array())).toBeNull();
    expect(InlineImage.from('a', 'image/png', new Uint8Array(MAX_IMAGE_BYTES + 1))).toBeNull();
  });
});
