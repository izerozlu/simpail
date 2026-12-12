import { z } from 'zod';
import { LoadRemoteImagesUseCase } from '@main/modules/mail/application/use-cases/load-remote-images.use-case';
import { RemoteImageUrl } from '@main/modules/mail/domain/value-objects/remote-image-url';

// IPC input from the renderer. The renderer is less trusted, so check it here.
// The use case checks each address again with RemoteImageUrl.
export const loadRemoteImagesRequestSchema = z.object({
  urls: z.array(z.string().max(RemoteImageUrl.MAX_LENGTH)).max(LoadRemoteImagesUseCase.MAX_IMAGES),
});
