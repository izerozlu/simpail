// Environment variables that electron-vite reads from .env files for the main
// process. See docs/decisions/0005-gmail-adapter-rest-api-oauth-pkce.md.
interface ImportMetaEnv {
  readonly MAIN_VITE_GMAIL_CLIENT_ID?: string;
  readonly MAIN_VITE_GMAIL_CLIENT_SECRET?: string;
}
