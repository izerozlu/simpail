import type { MessageSummary } from '@main/modules/mail/domain/entities/message-summary';
import type { Page } from '@main/modules/mail/domain/types/page';
import type { MessagePageView } from '@shared/ipc/mail/types/message-page-view';
import type { MessageSummaryView } from '@shared/ipc/mail/types/message-summary-view';

export const toMessageSummaryView = (messageSummary: MessageSummary): MessageSummaryView => ({
  id: messageSummary.id,
  threadId: messageSummary.threadId,
  from:
    messageSummary.from === null
      ? null
      : { name: messageSummary.from.name, address: messageSummary.from.address },
  subject: messageSummary.subject,
  snippet: messageSummary.snippet,
  receivedAt: messageSummary.receivedAt.toISOString(),
  isUnread: messageSummary.isUnread,
});

export const toMessagePageView = (messagePage: Page<MessageSummary>): MessagePageView => ({
  items: messagePage.items.map(toMessageSummaryView),
  nextCursor: messagePage.nextCursor,
});
