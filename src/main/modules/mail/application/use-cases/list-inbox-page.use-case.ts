import type { InboxPort } from '@main/modules/mail/application/ports/inbox.port';
import type { MessageSummary } from '@main/modules/mail/domain/entities/message-summary';
import type { Page } from '@main/modules/mail/domain/types/page';
import type { PageCursor } from '@main/modules/mail/domain/types/page-cursor';
import { PageSize } from '@main/modules/mail/domain/value-objects/page-size';

export type ListInboxPageInput = Readonly<{
  cursor: PageCursor | null;
  pageSize?: number;
}>;

// Use case: get one page of the inbox, newest first.
export class ListInboxPageUseCase {
  readonly #inboxPort: InboxPort;

  constructor(inboxPort: InboxPort) {
    this.#inboxPort = inboxPort;
  }

  execute(input: ListInboxPageInput): Promise<Page<MessageSummary>> {
    return this.#inboxPort.listMessages({
      cursor: input.cursor,
      pageSize: PageSize.from(input.pageSize),
    });
  }
}
