// A PKCE code verifier and its S256 challenge (RFC 7636).
export type PkcePair = Readonly<{
  verifier: string;
  challenge: string;
}>;
