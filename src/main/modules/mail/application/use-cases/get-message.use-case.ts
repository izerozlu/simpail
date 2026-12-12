import type { InboxPort } from '@main/modules/mail/application/ports/inbox.port';
import type { MessageDetail } from '@main/modules/mail/domain/entities/message-detail';
import { MailError } from '@main/modules/mail/domain/errors/mail-errors';
import type { MessageId } from '@main/modules/mail/domain/types/message-id';

export type GetMessageInput = Readonly<{
  messageId: MessageId;
}>;

// Use case: get one full message, to show it on its own page.
export class GetMessageUseCase {
  readonly #inboxPort: InboxPort;

  constructor(inboxPort: InboxPort) {
    this.#inboxPort = inboxPort;
  }

  async execute(input: GetMessageInput): Promise<MessageDetail> {
    const messageDetail = await this.#inboxPort.getMessage(input.messageId);
    if (messageDetail === null) {
      throw new MailError('MESSAGE_NOT_FOUND', 'The message does not exist.');
    }
    return messageDetail;
  }
}
