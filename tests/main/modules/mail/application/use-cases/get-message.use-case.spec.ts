import { describe, expect, it } from 'vitest';
import type { InboxPort } from '@main/modules/mail/application/ports/inbox.port';
import { GetMessageUseCase } from '@main/modules/mail/application/use-cases/get-message.use-case';
import { MessageDetail } from '@main/modules/mail/domain/entities/message-detail';
import { MailError } from '@main/modules/mail/domain/errors/mail-errors';
import { toMessageId } from '@main/modules/mail/domain/types/message-id';
import { toThreadId } from '@main/modules/mail/domain/types/thread-id';

const messageDetail = new MessageDetail(
  toMessageId('msg-1'),
  toThreadId('thread-1'),
  null,
  'Hello',
  new Date(0),
  false,
  '<p>Hi</p>',
  'Hi',
  [],
);

const createInboxPort = (result: MessageDetail | null): InboxPort => ({
  listMessages: () => Promise.reject(new Error('Not used.')),
  getMessage: () => Promise.resolve(result),
});

describe('GetMessageUseCase', () => {
  it('returns the message', async () => {
    const getMessageUseCase = new GetMessageUseCase(createInboxPort(messageDetail));

    await expect(getMessageUseCase.execute({ messageId: toMessageId('msg-1') })).resolves.toBe(
      messageDetail,
    );
  });

  it('throws MESSAGE_NOT_FOUND when the message does not exist', async () => {
    const getMessageUseCase = new GetMessageUseCase(createInboxPort(null));

    await expect(
      getMessageUseCase.execute({ messageId: toMessageId('gone') }),
    ).rejects.toMatchObject(new MailError('MESSAGE_NOT_FOUND', 'The message does not exist.'));
  });
});
