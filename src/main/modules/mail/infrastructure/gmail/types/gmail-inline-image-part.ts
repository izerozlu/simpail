// A MIME part of a Gmail message that the HTML body shows as an inline image.
// Small parts carry their bytes in `data` (base64url). Large parts have only
// an `attachmentId`.
export type GmailInlineImagePart = Readonly<{
  contentId: string;
  mimeType: string;
  size: number;
  source:
    | Readonly<{ kind: 'data'; data: string }>
    | Readonly<{ kind: 'attachment'; attachmentId: string }>;
}>;
