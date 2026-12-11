import type { InboxPageQuery } from '@main/modules/mail/application/types/inbox-page-query';
import type { MessageSummary } from '@main/modules/mail/domain/entities/message-summary';
import type { Page } from '@main/modules/mail/domain/types/page';

// Outbound port for inbox data. Each mail provider supplies an adapter for it.
// Messages come newest first. Throws MailError on failure.
export interface InboxPort {
  listMessages(inboxPageQuery: InboxPageQuery): Promise<Page<MessageSummary>>;
}
