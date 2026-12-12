import type { RemoteImage } from '@main/modules/mail/domain/value-objects/remote-image';
import type { RemoteImageUrl } from '@main/modules/mail/domain/value-objects/remote-image-url';

// Outbound port that downloads one image from the web. The adapter must never
// call a local or private network address, and must send no cookies and no
// referrer. Resolves to null when the image cannot be loaded or breaks a rule.
// Never throws for a bad image.
export interface RemoteImagePort {
  fetchImage(remoteImageUrl: RemoteImageUrl): Promise<RemoteImage | null>;
}
