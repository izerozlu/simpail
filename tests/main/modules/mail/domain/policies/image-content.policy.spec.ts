import { describe, expect, it } from 'vitest';
import {
  isAllowedImageSize,
  MAX_IMAGE_BYTES,
  toImageMimeType,
} from '@main/modules/mail/domain/policies/image-content.policy';

describe('toImageMimeType', () => {
  it.each(['image/png', 'image/jpeg', 'image/gif', 'image/webp'])('allows %s', (mimeType) => {
    expect(toImageMimeType(mimeType)).toBe(mimeType);
  });

  it('normalizes the value, ignores parameters, and maps image/jpg to image/jpeg', () => {
    expect(toImageMimeType(' Image/PNG ')).toBe('image/png');
    expect(toImageMimeType('image/gif; charset=binary')).toBe('image/gif');
    expect(toImageMimeType('image/jpg')).toBe('image/jpeg');
  });

  it.each(['image/svg+xml', 'text/html', 'application/octet-stream', ''])(
    'rejects %s',
    (mimeType) => {
      expect(toImageMimeType(mimeType)).toBeNull();
    },
  );
});

describe('isAllowedImageSize', () => {
  it('allows 1 to MAX_IMAGE_BYTES bytes', () => {
    expect(isAllowedImageSize(0)).toBe(false);
    expect(isAllowedImageSize(1)).toBe(true);
    expect(isAllowedImageSize(MAX_IMAGE_BYTES)).toBe(true);
    expect(isAllowedImageSize(MAX_IMAGE_BYTES + 1)).toBe(false);
  });
});
