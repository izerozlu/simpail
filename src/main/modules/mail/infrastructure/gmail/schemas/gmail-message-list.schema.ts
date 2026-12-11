import { z } from 'zod';

// The parts of a Gmail `users.messages.list` response that the adapter uses.
// An empty inbox has no `messages` field.
export const gmailMessageListSchema = z.object({
  messages: z.array(z.object({ id: z.string().min(1) })).default([]),
  nextPageToken: z.string().min(1).optional(),
});
