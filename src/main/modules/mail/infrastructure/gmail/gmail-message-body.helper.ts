import type { GmailMessagePart } from '@main/modules/mail/infrastructure/gmail/schemas/gmail-message-part.schema';

const CHARSET = /charset\s*=\s*"?(?<charset>[^";\s]+)"?/iu;

const headerValue = (gmailMessagePart: GmailMessagePart, headerName: string): string | null =>
  gmailMessagePart.headers.find((header) => header.name.toLowerCase() === headerName.toLowerCase())
    ?.value ?? null;

const charsetOf = (gmailMessagePart: GmailMessagePart): string =>
  CHARSET.exec(headerValue(gmailMessagePart, 'Content-Type') ?? '')?.groups?.['charset'] ?? 'utf8';

// Gmail removes the transfer encoding (base64, quoted-printable) and sends the
// bytes as base64url. The bytes keep the charset of the part. An unknown
// charset falls back to UTF-8.
export const decodePartData = (data: string, charset: string): string => {
  const bytes = Buffer.from(data, 'base64url');
  let text: string;
  try {
    text = new TextDecoder(charset).decode(bytes);
  } catch {
    text = new TextDecoder('utf-8').decode(bytes);
  }
  return text;
};

// A part with a file name is an attachment, also when its type is text.
const isBodyPart = (gmailMessagePart: GmailMessagePart, mimeType: string): boolean =>
  gmailMessagePart.mimeType.toLowerCase() === mimeType &&
  gmailMessagePart.filename.length === 0 &&
  gmailMessagePart.body.data !== undefined;

// Finds the first part of the given type, depth first, and decodes it. Returns
// null when the message has no such part.
export const findBodyText = (
  gmailMessagePart: GmailMessagePart,
  mimeType: 'text/html' | 'text/plain',
): string | null => {
  const bodyPart = isBodyPart(gmailMessagePart, mimeType) ? gmailMessagePart : null;
  return bodyPart?.body.data === undefined
    ? gmailMessagePart.parts.reduce<string | null>(
        (found, childPart) => found ?? findBodyText(childPart, mimeType),
        null,
      )
    : decodePartData(bodyPart.body.data, charsetOf(bodyPart));
};
