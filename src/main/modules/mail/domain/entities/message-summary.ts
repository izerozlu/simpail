import type { MessageId } from '@main/modules/mail/domain/types/message-id';
import type { ThreadId } from '@main/modules/mail/domain/types/thread-id';
import type { EmailAddress } from '@main/modules/mail/domain/value-objects/email-address';

/**
 * Entity. A short view of one message, enough for one row in a message list. It holds no
 * body. No rules yet, so it is a plain data class. Add methods here when a rule appears.
 */
export class MessageSummary {
  constructor(
    readonly id: MessageId,
    readonly threadId: ThreadId,
    readonly from: EmailAddress | null,
    readonly subject: string,
    readonly snippet: string,
    readonly receivedAt: Date,
    readonly isUnread: boolean,
  ) {}
}
