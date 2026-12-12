import { MessageDetail } from '@main/modules/mail/domain/entities/message-detail';
import { MessageSummary } from '@main/modules/mail/domain/entities/message-summary';
import { toMessageId } from '@main/modules/mail/domain/types/message-id';
import { toPageCursor } from '@main/modules/mail/domain/types/page-cursor';
import { toThreadId } from '@main/modules/mail/domain/types/thread-id';
import { EmailAddress } from '@main/modules/mail/domain/value-objects/email-address';
import type { InlineImage } from '@main/modules/mail/domain/value-objects/inline-image';
import { findBodyText } from '@main/modules/mail/infrastructure/gmail/gmail-message-body.helper';
import { headerValue } from '@main/modules/mail/infrastructure/gmail/gmail-message-header.helper';
import { decodeHtmlEntities } from '@main/modules/mail/infrastructure/gmail/html-entities.helper';
import { gmailAttachmentSchema } from '@main/modules/mail/infrastructure/gmail/schemas/gmail-attachment.schema';
import { gmailMessageListSchema } from '@main/modules/mail/infrastructure/gmail/schemas/gmail-message-list.schema';
import {
  type GmailMessage,
  gmailMessageSchema,
} from '@main/modules/mail/infrastructure/gmail/schemas/gmail-message.schema';
import type { GmailMessageList } from '@main/modules/mail/infrastructure/gmail/types/gmail-message-list';

// Maps Gmail API JSON to domain types. Gmail responses are external input, so
// they are parsed with Zod schemas first. Parse functions throw a ZodError.

export const parseMessageList = (json: unknown): GmailMessageList => {
  const gmailMessageList = gmailMessageListSchema.parse(json);
  return {
    messageIds: gmailMessageList.messages.map((message) => message.id),
    nextCursor:
      gmailMessageList.nextPageToken === undefined
        ? null
        : toPageCursor(gmailMessageList.nextPageToken),
  };
};

const ANGLE_ADDRESS = /^(?<name>.*?)\s*<(?<address>[^<>]+)>\s*$/u;

const unquote = (value: string): string => {
  const trimmed = value.trim();
  const isQuoted = trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"');
  return isQuoted ? trimmed.slice(1, -1).replaceAll(String.raw`\"`, '"') : trimmed;
};

// Parses one RFC 5322 mailbox, such as `"Ada L." <ada@example.com>` or
// `ada@example.com`. Groups and lists are out of scope: the From header of a
// normal message has one mailbox.
export const parseEmailAddress = (header: string | null): EmailAddress | null => {
  const value = header?.trim() ?? '';
  const match = ANGLE_ADDRESS.exec(value);
  const name = match?.groups?.['name'] === undefined ? '' : unquote(match.groups['name']);
  const address = match?.groups?.['address']?.trim() ?? value;
  return address.length === 0 ? null : new EmailAddress(name.length > 0 ? name : null, address);
};

export const parseMessageSummary = (json: unknown): MessageSummary => {
  const gmailMessage = gmailMessageSchema.parse(json);
  return new MessageSummary(
    toMessageId(gmailMessage.id),
    toThreadId(gmailMessage.threadId),
    parseEmailAddress(headerValue(gmailMessage.payload, 'From')),
    headerValue(gmailMessage.payload, 'Subject') ?? '',
    decodeHtmlEntities(gmailMessage.snippet),
    new Date(Number(gmailMessage.internalDate)),
    gmailMessage.labelIds.includes('UNREAD'),
  );
};

// Parses a Gmail message in `full` format. The adapter needs its MIME parts to
// load inline images before it makes the MessageDetail.
export const parseGmailMessage = (json: unknown): GmailMessage => gmailMessageSchema.parse(json);

// Parses a `messages.attachments.get` response and decodes its bytes.
export const parseAttachmentBytes = (json: unknown): Uint8Array =>
  Buffer.from(gmailAttachmentSchema.parse(json).data, 'base64url');

// Maps a Gmail message in `full` format. The bodies stay raw and untrusted.
export const toMessageDetail = (
  gmailMessage: GmailMessage,
  inlineImages: ReadonlyArray<InlineImage>,
): MessageDetail =>
  new MessageDetail(
    toMessageId(gmailMessage.id),
    toThreadId(gmailMessage.threadId),
    parseEmailAddress(headerValue(gmailMessage.payload, 'From')),
    headerValue(gmailMessage.payload, 'Subject') ?? '',
    new Date(Number(gmailMessage.internalDate)),
    gmailMessage.labelIds.includes('UNREAD'),
    findBodyText(gmailMessage.payload, 'text/html'),
    findBodyText(gmailMessage.payload, 'text/plain'),
    inlineImages,
  );
