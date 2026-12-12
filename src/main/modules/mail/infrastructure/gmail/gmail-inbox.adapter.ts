import type { InboxPort } from '@main/modules/mail/application/ports/inbox.port';
import type { InboxPageQuery } from '@main/modules/mail/application/types/inbox-page-query';
import type { MessageDetail } from '@main/modules/mail/domain/entities/message-detail';
import type { MessageSummary } from '@main/modules/mail/domain/entities/message-summary';
import type { MessageId } from '@main/modules/mail/domain/types/message-id';
import type { Page } from '@main/modules/mail/domain/types/page';
import type { GmailApiClient } from '@main/modules/mail/infrastructure/gmail/gmail-api.client';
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

  getMessage(messageId: MessageId): Promise<MessageDetail | null> {
    return this.#gmailApiClient.getMessageDetail(messageId);
  }
}
