import {
  type ImageMimeType,
  isAllowedImageSize,
  toImageMimeType,
} from '@main/modules/mail/domain/policies/image-content.policy';
import type { RemoteImageUrl } from '@main/modules/mail/domain/value-objects/remote-image-url';

/**
 * Value object. One image from the web, loaded because the user asked for the remote images of
 * a message. `url` is the address in the email, also after redirects. The bytes are untrusted
 * and follow the image content policy.
 */
export class RemoteImage {
  private constructor(
    readonly url: RemoteImageUrl,
    readonly mimeType: ImageMimeType,
    readonly bytes: Uint8Array,
  ) {}

  // Returns null when the image breaks a rule: a type that is not allowed, no bytes, or too
  // many bytes.
  static from(url: RemoteImageUrl, mimeType: string, bytes: Uint8Array): RemoteImage | null {
    const imageMimeType = toImageMimeType(mimeType);
    return isAllowedImageSize(bytes.byteLength) && imageMimeType !== null
      ? new RemoteImage(url, imageMimeType, bytes)
      : null;
  }
}
