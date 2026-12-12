import type { InboxPageQuery } from '@main/modules/mail/application/types/inbox-page-query';
import type { MessageDetail } from '@main/modules/mail/domain/entities/message-detail';
import type { MessageSummary } from '@main/modules/mail/domain/entities/message-summary';
import type { MessageId } from '@main/modules/mail/domain/types/message-id';
import type { Page } from '@main/modules/mail/domain/types/page';

// Outbound port for inbox data. Each mail provider supplies an adapter for it.
// Messages come newest first. Throws MailError on failure.
export interface InboxPort {
  listMessages(inboxPageQuery: InboxPageQuery): Promise<Page<MessageSummary>>;
  // Resolves to null if the message does not exist.
  getMessage(messageId: MessageId): Promise<MessageDetail | null>;
}
