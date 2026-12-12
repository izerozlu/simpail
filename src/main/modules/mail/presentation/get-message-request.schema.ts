import { z } from 'zod';

const MAX_MESSAGE_ID_LENGTH = 256;

// IPC input from the renderer. The renderer is less trusted, so check it here.
export const getMessageRequestSchema = z.object({
  messageId: z.string().min(1).max(MAX_MESSAGE_ID_LENGTH),
});
