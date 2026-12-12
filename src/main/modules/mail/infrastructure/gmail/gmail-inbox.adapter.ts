import type { InboxPort } from '@main/modules/mail/application/ports/inbox.port';
import type { InboxPageQuery } from '@main/modules/mail/application/types/inbox-page-query';
import type { MessageDetail } from '@main/modules/mail/domain/entities/message-detail';
import type { MessageSummary } from '@main/modules/mail/domain/entities/message-summary';
import type { MessageId } from '@main/modules/mail/domain/types/message-id';
import type { Page } from '@main/modules/mail/domain/types/page';
import { InlineImage } from '@main/modules/mail/domain/value-objects/inline-image';
import type { GmailApiClient } from '@main/modules/mail/infrastructure/gmail/gmail-api.client';
import { findInlineImageParts } from '@main/modules/mail/infrastructure/gmail/gmail-inline-image.helper';
import { findBodyText } from '@main/modules/mail/infrastructure/gmail/gmail-message-body.helper';
import { toMessageDetail } from '@main/modules/mail/infrastructure/gmail/gmail-message.mapper';
import type { GmailMessage } from '@main/modules/mail/infrastructure/gmail/schemas/gmail-message.schema';
import type { GmailInlineImagePart } from '@main/modules/mail/infrastructure/gmail/types/gmail-inline-image-part';
import { mapWithConcurrency } from '@main/shared/async/helpers/map-with-concurrency.helper';

const INBOX_LABEL = 'INBOX';

// Gmail allows 250 quota units per user per second, and one messages.get costs
// 5 units. Ten requests at a time stays well under that limit.
const MAX_PARALLEL_REQUESTS = 10;

// Driven adapter: Gmail implements the inbox port.
export class GmailInboxAdapter implements InboxPort {
  readonly #gmailApiClient: GmailApiClient;

  constructor(gmailApiClient: GmailApiClient) {
    this.#gmailApiClient = gmailApiClient;
  }

  async listMessages(inboxPageQuery: InboxPageQuery): Promise<Page<MessageSummary>> {
    const gmailMessageList = await this.#gmailApiClient.listMessages({
      labelId: INBOX_LABEL,
      maxResults: inboxPageQuery.pageSize.value,
      pageToken: inboxPageQuery.cursor,
    });
    // `messages.list` returns only IDs, so each message is fetched on its own.
    const messageSummaries = await mapWithConcurrency(
      gmailMessageList.messageIds,
      MAX_PARALLEL_REQUESTS,
      (messageId) => this.#gmailApiClient.getMessageSummary(messageId),
    );
    return {
      // A message can be deleted between the two calls. Skip it.
      items: messageSummaries.filter(
        (messageSummary): messageSummary is MessageSummary => messageSummary !== null,
      ),
      nextCursor: gmailMessageList.nextCursor,
    };
  }

  async getMessage(messageId: MessageId): Promise<MessageDetail | null> {
    const gmailMessage = await this.#gmailApiClient.getFullMessage(messageId);
    return gmailMessage === null ? null : this.#toMessageDetail(gmailMessage);
  }

  // Loads the images that the HTML body links with `cid:`, then maps the
  // message. Only linked images load, so large attached photos do not.
  async #toMessageDetail(gmailMessage: GmailMessage): Promise<MessageDetail> {
    const htmlBody = findBodyText(gmailMessage.payload, 'text/html');
    const inlineImageParts =
      htmlBody === null ? [] : findInlineImageParts(gmailMessage.payload, htmlBody);
    const inlineImages = await mapWithConcurrency(
      inlineImageParts,
      MAX_PARALLEL_REQUESTS,
      (gmailInlineImagePart) => this.#loadInlineImage(gmailMessage.id, gmailInlineImagePart),
    );
    return toMessageDetail(
      gmailMessage,
      inlineImages.filter((inlineImage): inlineImage is InlineImage => inlineImage !== null),
    );
  }

  // An image that fails to load, or breaks a rule of InlineImage, is left out.
  // The message still shows, without that image.
  async #loadInlineImage(
    messageId: string,
    gmailInlineImagePart: GmailInlineImagePart,
  ): Promise<InlineImage | null> {
    const { source } = gmailInlineImagePart;
    const bytes = await (
      source.kind === 'data'
        ? Promise.resolve(Buffer.from(source.data, 'base64url'))
        : this.#gmailApiClient.getAttachmentBytes(messageId, source.attachmentId)
    ).catch(() => null);
    return bytes === null
      ? null
      : InlineImage.from(gmailInlineImagePart.contentId, gmailInlineImagePart.mimeType, bytes);
  }
}
