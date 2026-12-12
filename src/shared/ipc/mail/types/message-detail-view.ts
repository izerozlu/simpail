import type { EmailAddressView } from '@shared/ipc/mail/types/email-address-view';

export type MessageDetailView = Readonly<{
  id: string;
  threadId: string;
  from: EmailAddressView | null;
  subject: string;
  // ISO 8601 date and time.
  receivedAt: string;
  isUnread: boolean;
  // Raw, untrusted HTML. Sanitize it and show it only in a sandboxed iframe.
  htmlBody: string | null;
  textBody: string | null;
}>;
