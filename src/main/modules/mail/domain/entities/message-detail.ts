import type { MessageId } from '@main/modules/mail/domain/types/message-id';
import type { ThreadId } from '@main/modules/mail/domain/types/thread-id';
import type { EmailAddress } from '@main/modules/mail/domain/value-objects/email-address';
import type { InlineImage } from '@main/modules/mail/domain/value-objects/inline-image';

/**
 * Entity. One full message, enough to show it on its own page. The bodies are untrusted
 * provider content: `htmlBody` is raw HTML that is not sanitized. Each body is null when the
 * message has no part of that type. `inlineImages` holds the images that the HTML body links
 * with `cid:`. No rules yet, so it is a plain data class.
 */
export class MessageDetail {
  constructor(
    readonly id: MessageId,
    readonly threadId: ThreadId,
    readonly from: EmailAddress | null,
    readonly subject: string,
    readonly receivedAt: Date,
    readonly isUnread: boolean,
    readonly htmlBody: string | null,
    readonly textBody: string | null,
    readonly inlineImages: ReadonlyArray<InlineImage>,
  ) {}
}
