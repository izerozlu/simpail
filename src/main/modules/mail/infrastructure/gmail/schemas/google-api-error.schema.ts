import { z } from 'zod';

// The error body Google APIs send with a failed request. Only the parts used
// in log messages. It holds no secrets.
export const googleApiErrorSchema = z.object({
  error: z.object({
    message: z.string().default(''),
    status: z.string().default(''),
    errors: z.array(z.object({ reason: z.string().default('') })).default([]),
  }),
});
