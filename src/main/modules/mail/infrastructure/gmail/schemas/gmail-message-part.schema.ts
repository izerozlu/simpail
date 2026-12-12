import { z } from 'zod';

// One MIME part of a Gmail message (`full` format). The message `payload` is
// the root part. `body.data` is base64url bytes. Large parts have only an
// `attachmentId`, and their bytes come from `messages.attachments.get`.
// `body.size` is the number of decoded bytes.
const gmailMessagePartBodySchema = z
  .object({
    data: z.string().optional(),
    attachmentId: z.string().min(1).optional(),
    size: z.number().int().nonnegative().default(0),
  })
  .prefault({});

export const gmailMessagePartSchema = z.object({
  mimeType: z.string().default(''),
  filename: z.string().default(''),
  headers: z.array(z.object({ name: z.string(), value: z.string() })).default([]),
  body: gmailMessagePartBodySchema,
  get parts() {
    return z.array(gmailMessagePartSchema).default([]);
  },
});

export type GmailMessagePart = z.infer<typeof gmailMessagePartSchema>;
