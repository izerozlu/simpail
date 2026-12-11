import { z } from 'zod';

// The parts of a Gmail message (`metadata` or `full` format) that the adapter
// uses. Optional fields get safe defaults.
export const gmailMessageSchema = z.object({
  id: z.string().min(1),
  threadId: z.string().min(1),
  labelIds: z.array(z.string()).default([]),
  snippet: z.string().default(''),
  // Milliseconds since the Unix epoch, as a string.
  internalDate: z.string().regex(/^\d+$/u),
  payload: z
    .object({
      headers: z.array(z.object({ name: z.string(), value: z.string() })).default([]),
    })
    .default({ headers: [] }),
});
