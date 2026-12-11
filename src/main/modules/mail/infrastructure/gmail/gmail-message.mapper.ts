import { MessageSummary } from '@main/modules/mail/domain/entities/message-summary';
import { toMessageId } from '@main/modules/mail/domain/types/message-id';
import { toPageCursor } from '@main/modules/mail/domain/types/page-cursor';
import { toThreadId } from '@main/modules/mail/domain/types/thread-id';
import { EmailAddress } from '@main/modules/mail/domain/value-objects/email-address';
import { decodeHtmlEntities } from '@main/modules/mail/infrastructure/gmail/html-entities.helper';
import { gmailMessageListSchema } from '@main/modules/mail/infrastructure/gmail/schemas/gmail-message-list.schema';
import { gmailMessageSchema } from '@main/modules/mail/infrastructure/gmail/schemas/gmail-message.schema';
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
  // Header names are case-insensitive (RFC 5322).
  const headerValue = (headerName: string): string | null =>
    gmailMessage.payload.headers.find(
      (header) => header.name.toLowerCase() === headerName.toLowerCase(),
    )?.value ?? null;
  return new MessageSummary(
    toMessageId(gmailMessage.id),
    toThreadId(gmailMessage.threadId),
    parseEmailAddress(headerValue('From')),
    headerValue('Subject') ?? '',
    decodeHtmlEntities(gmailMessage.snippet),
    new Date(Number(gmailMessage.internalDate)),
    gmailMessage.labelIds.includes('UNREAD'),
  );
};
