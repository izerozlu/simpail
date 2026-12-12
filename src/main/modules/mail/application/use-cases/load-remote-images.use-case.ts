import type { RemoteImagePort } from '@main/modules/mail/application/ports/remote-image.port';
import type { RemoteImage } from '@main/modules/mail/domain/value-objects/remote-image';
import { RemoteImageUrl } from '@main/modules/mail/domain/value-objects/remote-image-url';
import { mapWithConcurrency } from '@main/shared/async/helpers/map-with-concurrency.helper';

export type LoadRemoteImagesInput = Readonly<{
  // The image addresses of one message, as the email gives them. Untrusted.
  urls: ReadonlyArray<string>;
}>;

// Use case: the user asks to show the remote images of one message. Loading
// them tells the sender that the message was opened, and shows the user's IP
// address to the image servers. So this runs only on a user action.
export class LoadRemoteImagesUseCase {
  static readonly MAX_IMAGES = 100;
  static readonly MAX_TOTAL_BYTES = 20 * 1024 * 1024;
  static readonly MAX_PARALLEL_REQUESTS = 6;

  readonly #remoteImagePort: RemoteImagePort;

  constructor(remoteImagePort: RemoteImagePort) {
    this.#remoteImagePort = remoteImagePort;
  }

  // Returns the images that loaded, in the order of `urls`. Addresses that are
  // not allowed, and images after the total size limit, are left out.
  async execute(input: LoadRemoteImagesInput): Promise<Array<RemoteImage>> {
    const remoteImageUrls = [
      ...new Map(
        input.urls.flatMap((url) => {
          const remoteImageUrl = RemoteImageUrl.from(url);
          return remoteImageUrl === null ? [] : [[remoteImageUrl.value, remoteImageUrl] as const];
        }),
      ).values(),
    ].slice(0, LoadRemoteImagesUseCase.MAX_IMAGES);

    // Shared by the parallel workers, so no new download starts after the
    // limit is reached.
    let totalBytes = 0;
    const remoteImages = await mapWithConcurrency(
      remoteImageUrls,
      LoadRemoteImagesUseCase.MAX_PARALLEL_REQUESTS,
      async (remoteImageUrl) => {
        const remoteImage =
          totalBytes < LoadRemoteImagesUseCase.MAX_TOTAL_BYTES
            ? await this.#remoteImagePort.fetchImage(remoteImageUrl)
            : null;
        const nextTotalBytes = totalBytes + (remoteImage?.bytes.byteLength ?? 0);
        const isInsideLimit = nextTotalBytes <= LoadRemoteImagesUseCase.MAX_TOTAL_BYTES;
        totalBytes = isInsideLimit ? nextTotalBytes : totalBytes;
        return isInsideLimit ? remoteImage : null;
      },
    );
    return remoteImages.filter((remoteImage): remoteImage is RemoteImage => remoteImage !== null);
  }
}
