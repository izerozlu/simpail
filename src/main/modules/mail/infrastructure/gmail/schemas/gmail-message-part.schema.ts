import { z } from 'zod';

// One MIME part of a Gmail message (`full` format). The message `payload` is
// the root part. `body.data` is base64url text. Large parts have only an
// `attachmentId`, and the adapter does not load them.
export const gmailMessagePartSchema = z.object({
  mimeType: z.string().default(''),
  filename: z.string().default(''),
  headers: z.array(z.object({ name: z.string(), value: z.string() })).default([]),
  body: z.object({ data: z.string().optional() }).prefault({}),
  get parts() {
    return z.array(gmailMessagePartSchema).default([]);
  },
});

export type GmailMessagePart = z.infer<typeof gmailMessagePartSchema>;
