import { toImageDataUri } from '@main/modules/mail/application/mappers/image-data-uri.mapper';
import type { RemoteImage } from '@main/modules/mail/domain/value-objects/remote-image';
import type { RemoteImageView } from '@shared/ipc/mail/types/remote-image-view';

export const toRemoteImageView = (remoteImage: RemoteImage): RemoteImageView => ({
  url: remoteImage.url.value,
  dataUri: toImageDataUri(remoteImage.mimeType, remoteImage.bytes),
});
