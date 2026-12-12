import type { ImageMimeType } from '@main/modules/mail/domain/policies/image-content.policy';

// The renderer puts images in the sandboxed iframe as `data:` URIs, because
// both CSPs of the iframe already allow `data:` images.
export const toImageDataUri = (mimeType: ImageMimeType, bytes: Uint8Array): string => {
  const base64 = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  return `data:${mimeType};base64,${base64}`;
};
