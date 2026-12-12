import { describe, expect, it, vi } from 'vitest';
import type { RemoteImagePort } from '@main/modules/mail/application/ports/remote-image.port';
import { LoadRemoteImagesUseCase } from '@main/modules/mail/application/use-cases/load-remote-images.use-case';
import { MAX_IMAGE_BYTES } from '@main/modules/mail/domain/policies/image-content.policy';
import { RemoteImage } from '@main/modules/mail/domain/value-objects/remote-image';
import type { RemoteImageUrl } from '@main/modules/mail/domain/value-objects/remote-image-url';

// A fake port that gives an image of `byteLength` bytes for each address,
// and null for addresses that contain "broken".
const createRemoteImagePort = (byteLength = 3) => {
  const fetchImage = vi.fn((remoteImageUrl: RemoteImageUrl) =>
    Promise.resolve(
      remoteImageUrl.value.includes('broken')
        ? null
        : RemoteImage.from(remoteImageUrl, 'image/png', new Uint8Array(byteLength)),
    ),
  );
  const remoteImagePort: RemoteImagePort = { fetchImage };
  return { remoteImagePort, fetchImage };
};

describe('LoadRemoteImagesUseCase', () => {
  it('loads each allowed address once, in order, and leaves out failures', async () => {
    const { remoteImagePort, fetchImage } = createRemoteImagePort();

    const remoteImages = await new LoadRemoteImagesUseCase(remoteImagePort).execute({
      urls: [
        'https://a.example/1.png',
        'http://plain.example/2.png',
        'https://a.example/1.png',
        'https://b.example/broken.png',
        'javascript:alert(1)',
        'https://c.example/3.png',
      ],
    });

    expect(remoteImages.map((remoteImage) => remoteImage.url.value)).toEqual([
      'https://a.example/1.png',
      'https://c.example/3.png',
    ]);
    expect(fetchImage).toHaveBeenCalledTimes(3);
  });

  it('loads at most MAX_IMAGES images', async () => {
    const { remoteImagePort, fetchImage } = createRemoteImagePort();
    const urls = Array.from(
      { length: LoadRemoteImagesUseCase.MAX_IMAGES + 5 },
      (_, index) => `https://example.com/${index}.png`,
    );

    await new LoadRemoteImagesUseCase(remoteImagePort).execute({ urls });

    expect(fetchImage).toHaveBeenCalledTimes(LoadRemoteImagesUseCase.MAX_IMAGES);
  });

  it('stops at the total size limit', async () => {
    const { remoteImagePort } = createRemoteImagePort(MAX_IMAGE_BYTES);
    const fittingCount = Math.floor(LoadRemoteImagesUseCase.MAX_TOTAL_BYTES / MAX_IMAGE_BYTES);
    const urls = Array.from(
      { length: fittingCount + 3 },
      (_, index) => `https://example.com/${index}.png`,
    );

    const remoteImages = await new LoadRemoteImagesUseCase(remoteImagePort).execute({ urls });

    expect(remoteImages).toHaveLength(fittingCount);
  });
});
