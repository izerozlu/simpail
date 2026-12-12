import type { GmailMessagePart } from '@main/modules/mail/infrastructure/gmail/schemas/gmail-message-part.schema';

// Returns the first header with this name, or null. Header names are
// case-insensitive (RFC 5322).
export const headerValue = (
  gmailMessagePart: GmailMessagePart,
  headerName: string,
): string | null =>
  gmailMessagePart.headers.find((header) => header.name.toLowerCase() === headerName.toLowerCase())
    ?.value ?? null;
