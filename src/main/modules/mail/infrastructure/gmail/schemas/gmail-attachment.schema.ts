import { z } from 'zod';

// The response of `messages.attachments.get`. `data` is base64url bytes.
export const gmailAttachmentSchema = z.object({
  data: z.string(),
});
