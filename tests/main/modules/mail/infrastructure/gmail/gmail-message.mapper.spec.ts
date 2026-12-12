import { describe, expect, it } from 'vitest';
import { ZodError } from 'zod';
import { EmailAddress } from '@main/modules/mail/domain/value-objects/email-address';
import { InlineImage } from '@main/modules/mail/domain/value-objects/inline-image';
import {
  parseAttachmentBytes,
  parseEmailAddress,
  parseGmailMessage,
  parseMessageList,
  parseMessageSummary,
  toMessageDetail,
} from '@main/modules/mail/infrastructure/gmail/gmail-message.mapper';

describe('parseMessageList', () => {
  it('returns message IDs and the next page cursor', () => {
    const gmailMessageList = parseMessageList({
      messages: [
        { id: 'a', threadId: 't1' },
        { id: 'b', threadId: 't2' },
      ],
      nextPageToken: 'next-token',
      resultSizeEstimate: 2,
    });

    expect(gmailMessageList).toEqual({ messageIds: ['a', 'b'], nextCursor: 'next-token' });
  });

  it('returns an empty page without a cursor when the inbox is empty', () => {
    expect(parseMessageList({ resultSizeEstimate: 0 })).toEqual({
      messageIds: [],
      nextCursor: null,
    });
  });

  it('throws for an entry without an id', () => {
    expect(() => parseMessageList({ messages: [{ threadId: 't' }, { id: 'a' }] })).toThrow(
      ZodError,
    );
  });

  it('throws for a value that is not an object', () => {
    expect(() => parseMessageList('nope')).toThrow(ZodError);
  });
});

describe('parseEmailAddress', () => {
  it.each([
    ['Ada Lovelace <ada@example.com>', new EmailAddress('Ada Lovelace', 'ada@example.com')],
    ['"Lovelace, Ada" <ada@example.com>', new EmailAddress('Lovelace, Ada', 'ada@example.com')],
    ['<ada@example.com>', new EmailAddress(null, 'ada@example.com')],
    ['ada@example.com', new EmailAddress(null, 'ada@example.com')],
  ])('parses %s', (header, expected) => {
    expect(parseEmailAddress(header)).toEqual(expected);
  });

  it('returns null for a missing or empty header', () => {
    expect(parseEmailAddress(null)).toBeNull();
    expect(parseEmailAddress('  ')).toBeNull();
  });
});

describe('parseMessageSummary', () => {
  const gmailMessage = {
    id: 'msg-1',
    threadId: 'thread-1',
    labelIds: ['INBOX', 'UNREAD'],
    snippet: 'Hi, it&#39;s me',
    internalDate: '1765440000000',
    payload: {
      headers: [
        { name: 'From', value: 'Ada <ada@example.com>' },
        { name: 'subject', value: 'Hello' },
      ],
    },
  };

  it('maps a Gmail metadata message to a summary', () => {
    expect(parseMessageSummary(gmailMessage)).toMatchObject({
      id: 'msg-1',
      threadId: 'thread-1',
      from: new EmailAddress('Ada', 'ada@example.com'),
      subject: 'Hello',
      snippet: "Hi, it's me",
      receivedAt: new Date(1_765_440_000_000),
      isUnread: true,
    });
  });

  it('uses defaults for missing optional fields', () => {
    const messageSummary = parseMessageSummary({
      id: 'msg-2',
      threadId: 'thread-2',
      internalDate: '0',
    });

    expect(messageSummary).toMatchObject({ from: null, subject: '', snippet: '', isUnread: false });
  });

  it('throws when id or internalDate is missing', () => {
    expect(() => parseMessageSummary({ threadId: 't', internalDate: '1' })).toThrow(ZodError);
    expect(() => parseMessageSummary({ id: 'a', threadId: 't' })).toThrow(ZodError);
  });
});

describe('toMessageDetail', () => {
  const inlineImage = InlineImage.from('logo@example.com', 'image/png', new Uint8Array([1]));

  it('maps a Gmail full message with its bodies and inline images', () => {
    const gmailMessage = parseGmailMessage({
      id: 'msg-1',
      threadId: 'thread-1',
      labelIds: ['INBOX'],
      internalDate: '1765440000000',
      payload: {
        mimeType: 'multipart/alternative',
        headers: [
          { name: 'From', value: 'Ada <ada@example.com>' },
          { name: 'Subject', value: 'Hello' },
        ],
        parts: [
          { mimeType: 'text/plain', body: { data: Buffer.from('Hi').toString('base64url') } },
          {
            mimeType: 'text/html',
            body: { data: Buffer.from('<b>Hi</b>').toString('base64url') },
          },
        ],
      },
    });

    const messageDetail = toMessageDetail(gmailMessage, inlineImage === null ? [] : [inlineImage]);

    expect(messageDetail).toMatchObject({
      id: 'msg-1',
      from: new EmailAddress('Ada', 'ada@example.com'),
      subject: 'Hello',
      receivedAt: new Date(1_765_440_000_000),
      isUnread: false,
      htmlBody: '<b>Hi</b>',
      textBody: 'Hi',
    });
    expect(messageDetail.inlineImages).toEqual([inlineImage]);
  });

  it('has null bodies when the message has no text parts', () => {
    expect(
      toMessageDetail(
        parseGmailMessage({ id: 'msg-2', threadId: 'thread-2', internalDate: '0' }),
        [],
      ),
    ).toMatchObject({ htmlBody: null, textBody: null });
  });
});

describe('parseAttachmentBytes', () => {
  it('decodes the base64url data of an attachment', () => {
    const data = Buffer.from([0xff, 0xfe, 0x00]).toString('base64url');

    expect(Array.from(parseAttachmentBytes({ size: 3, data }))).toEqual([0xff, 0xfe, 0x00]);
  });

  it('throws for a response without data', () => {
    expect(() => parseAttachmentBytes({ size: 3 })).toThrow(ZodError);
  });
});
