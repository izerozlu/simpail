import { toImageDataUri } from '@main/modules/mail/application/mappers/image-data-uri.mapper';
import type { MessageDetail } from '@main/modules/mail/domain/entities/message-detail';
import type { InlineImage } from '@main/modules/mail/domain/value-objects/inline-image';
import type { InlineImageView } from '@shared/ipc/mail/types/inline-image-view';
import type { MessageDetailView } from '@shared/ipc/mail/types/message-detail-view';

const toInlineImageView = (inlineImage: InlineImage): InlineImageView => ({
  contentId: inlineImage.contentId,
  dataUri: toImageDataUri(inlineImage.mimeType, inlineImage.bytes),
});

// The HTML body crosses IPC raw. The renderer must sanitize it and show it only
// in a sandboxed iframe.
export const toMessageDetailView = (messageDetail: MessageDetail): MessageDetailView => ({
  id: messageDetail.id,
  threadId: messageDetail.threadId,
  from:
    messageDetail.from === null
      ? null
      : { name: messageDetail.from.name, address: messageDetail.from.address },
  subject: messageDetail.subject,
  receivedAt: messageDetail.receivedAt.toISOString(),
  isUnread: messageDetail.isUnread,
  htmlBody: messageDetail.htmlBody,
  textBody: messageDetail.textBody,
  inlineImages: messageDetail.inlineImages.map(toInlineImageView),
});
