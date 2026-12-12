import {
  type ImageMimeType,
  isAllowedImageSize,
  toImageMimeType,
} from '@main/modules/mail/domain/policies/image-content.policy';

/**
 * Value object. One image inside a message: a MIME part with a Content-ID that the HTML body
 * shows with a `cid:` link. The bytes are untrusted provider content and follow the image
 * content policy.
 */
export class InlineImage {
  private constructor(
    readonly contentId: string,
    readonly mimeType: ImageMimeType,
    readonly bytes: Uint8Array,
  ) {}

  // Returns null when the image breaks a rule: an empty content ID, a type that is not
  // allowed, no bytes, or too many bytes.
  static from(contentId: string, mimeType: string, bytes: Uint8Array): InlineImage | null {
    const imageMimeType = toImageMimeType(mimeType);
    return contentId.length > 0 && isAllowedImageSize(bytes.byteLength) && imageMimeType !== null
      ? new InlineImage(contentId, imageMimeType, bytes)
      : null;
  }
}
