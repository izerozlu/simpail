import {
  MAX_IMAGE_BYTES,
  toImageMimeType,
} from '@main/modules/mail/domain/policies/image-content.policy';
import { headerValue } from '@main/modules/mail/infrastructure/gmail/gmail-message-header.helper';
import type { GmailMessagePart } from '@main/modules/mail/infrastructure/gmail/schemas/gmail-message-part.schema';
import type { GmailInlineImagePart } from '@main/modules/mail/infrastructure/gmail/types/gmail-inline-image-part';

// The adapter loads at most this many bytes of inline images for one message.
export const MAX_TOTAL_INLINE_IMAGE_BYTES = 15 * 1024 * 1024;

// A `cid:` link in the HTML, for example `src="cid:logo@example.com"`. Over
// matching is safe: the result only selects which parts to load.
const CID_REFERENCE = /cid:(?<contentId>[^\s"'<>)]+)/giu;

const ANGLE_BRACKETS = /^<(?<inner>.*)>$/u;

const decodeUriComponentOrKeep = (value: string): string => {
  let decoded: string;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    decoded = value;
  }
  return decoded;
};

// The Content-ID header is `<id@host>`, and a `cid:` link is the same ID
// without the angle brackets (RFC 2392). Both give `id@host`.
export const normalizeContentId = (value: string): string => {
  const trimmed = value.trim();
  return (ANGLE_BRACKETS.exec(trimmed)?.groups?.['inner'] ?? trimmed).trim();
};

export const findReferencedContentIds = (html: string): ReadonlySet<string> =>
  new Set(
    Array.from(html.matchAll(CID_REFERENCE), (match) =>
      normalizeContentId(decodeUriComponentOrKeep(match.groups?.['contentId'] ?? '')),
    ),
  );

const flattenParts = (gmailMessagePart: GmailMessagePart): Array<GmailMessagePart> => [
  gmailMessagePart,
  ...gmailMessagePart.parts.flatMap(flattenParts),
];

const toInlineImagePart = (
  gmailMessagePart: GmailMessagePart,
  referencedContentIds: ReadonlySet<string>,
): Array<GmailInlineImagePart> => {
  const contentId = normalizeContentId(headerValue(gmailMessagePart, 'Content-ID') ?? '');
  const { data, attachmentId, size } = gmailMessagePart.body;
  const source =
    data === undefined
      ? attachmentId === undefined
        ? null
        : { kind: 'attachment' as const, attachmentId }
      : { kind: 'data' as const, data };
  const isWanted =
    contentId.length > 0 &&
    referencedContentIds.has(contentId) &&
    toImageMimeType(gmailMessagePart.mimeType) !== null &&
    size <= MAX_IMAGE_BYTES;
  return isWanted && source !== null
    ? [{ contentId, mimeType: gmailMessagePart.mimeType, size, source }]
    : [];
};

// Finds the image parts that the HTML body links with `cid:`, in message
// order. Parts of a type that is not allowed, or larger than the limit of one
// image, are left out. When the total size passes the limit of one message,
// the next parts are left out.
export const findInlineImageParts = (
  payload: GmailMessagePart,
  htmlBody: string,
): Array<GmailInlineImagePart> => {
  const referencedContentIds = findReferencedContentIds(htmlBody);
  const candidates = flattenParts(payload).flatMap((gmailMessagePart) =>
    toInlineImagePart(gmailMessagePart, referencedContentIds),
  );
  return candidates.reduce<{ parts: Array<GmailInlineImagePart>; totalBytes: number }>(
    (selection, candidate) => {
      const totalBytes = selection.totalBytes + candidate.size;
      return totalBytes > MAX_TOTAL_INLINE_IMAGE_BYTES
        ? selection
        : { parts: [...selection.parts, candidate], totalBytes };
    },
    { parts: [], totalBytes: 0 },
  ).parts;
};
