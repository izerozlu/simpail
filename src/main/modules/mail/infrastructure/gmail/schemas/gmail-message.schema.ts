import { z } from 'zod';
import { gmailMessagePartSchema } from '@main/modules/mail/infrastructure/gmail/schemas/gmail-message-part.schema';

// The parts of a Gmail message (`metadata` or `full` format) that the adapter
// uses. Optional fields get safe defaults.
export const gmailMessageSchema = z.object({
  id: z.string().min(1),
  threadId: z.string().min(1),
  labelIds: z.array(z.string()).default([]),
  snippet: z.string().default(''),
  // Milliseconds since the Unix epoch, as a string.
  internalDate: z.string().regex(/^\d+$/u),
  payload: gmailMessagePartSchema.prefault({}),
});

export type GmailMessage = z.infer<typeof gmailMessageSchema>;
