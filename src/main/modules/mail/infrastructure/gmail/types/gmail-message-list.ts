import type { PageCursor } from '@main/modules/mail/domain/types/page-cursor';

// The parts of a Gmail `users.messages.list` response that the adapter uses.
export type GmailMessageList = Readonly<{
  messageIds: ReadonlyArray<string>;
  nextCursor: PageCursor | null;
}>;
