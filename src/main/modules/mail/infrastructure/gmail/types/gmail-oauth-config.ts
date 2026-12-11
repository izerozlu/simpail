// The Google OAuth "Desktop app" client. Read from .env.local, never from the repo.
export type GmailOAuthConfig = Readonly<{
  clientId: string;
  clientSecret: string;
}>;
