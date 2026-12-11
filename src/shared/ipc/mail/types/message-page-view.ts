import type { MessageSummaryView } from '@shared/ipc/mail/types/message-summary-view';

export type MessagePageView = Readonly<{
  items: ReadonlyArray<MessageSummaryView>;
  nextCursor: string | null;
}>;
