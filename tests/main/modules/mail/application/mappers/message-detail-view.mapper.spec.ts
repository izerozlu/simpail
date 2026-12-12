import { describe, expect, it } from 'vitest';
import { toMessageDetailView } from '@main/modules/mail/application/mappers/message-detail-view.mapper';
import { MessageDetail } from '@main/modules/mail/domain/entities/message-detail';
import { toMessageId } from '@main/modules/mail/domain/types/message-id';
import { toThreadId } from '@main/modules/mail/domain/types/thread-id';
import { InlineImage } from '@main/modules/mail/domain/value-objects/inline-image';

describe('toMessageDetailView', () => {
  it('maps inline images to data URIs', () => {
    // A view on part of a larger buffer, as Buffer.from(..., 'base64url') can give.
    const bytes = new Uint8Array([9, 0xff, 0xfe, 0x00, 9]).subarray(1, 4);
    const inlineImage = InlineImage.from('logo@example.com', 'image/jpg', bytes);
    const messageDetail = new MessageDetail(
      toMessageId('msg-1'),
      toThreadId('thread-1'),
      null,
      'Hello',
      new Date(0),
      false,
      '<img src="cid:logo@example.com">',
      null,
      inlineImage === null ? [] : [inlineImage],
    );

    expect(toMessageDetailView(messageDetail).inlineImages).toEqual([
      { contentId: 'logo@example.com', dataUri: 'data:image/jpeg;base64,//4A' },
    ]);
  });
});
