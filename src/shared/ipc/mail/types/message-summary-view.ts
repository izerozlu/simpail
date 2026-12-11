import type { EmailAddressView } from '@shared/ipc/mail/types/email-address-view';

export type MessageSummaryView = Readonly<{
  id: string;
  threadId: string;
  from: EmailAddressView | null;
  subject: string;
  snippet: string;
  // ISO 8601 date and time.
  receivedAt: string;
  isUnread: boolean;
}>;
