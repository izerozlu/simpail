import { z } from 'zod';

// A successful response from the Google token endpoint. `refresh_token` comes
// only from the authorization code exchange.
export const tokenResponseSchema = z.object({
  access_token: z.string().min(1),
  expires_in: z.number().positive(),
  refresh_token: z.string().min(1).optional(),
});
