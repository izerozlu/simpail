import { z } from 'zod';

const MAX_CURSOR_LENGTH = 1024;

// IPC input from the renderer. The renderer is less trusted, so check it here.
// The use case clamps the page size.
export const listInboxPageRequestSchema = z.object({
  cursor: z.string().min(1).max(MAX_CURSOR_LENGTH).nullable(),
  pageSize: z.number().optional(),
});
