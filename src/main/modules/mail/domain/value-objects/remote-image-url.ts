/**
 * Value object. The web address of a remote image in an email. The email chooses it, so it is
 * untrusted. Only `https` is allowed: a plain `http` image could be changed on the way. User
 * names and passwords in the address are not allowed.
 */
export class RemoteImageUrl {
  static readonly MAX_LENGTH = 2048;

  private constructor(readonly value: string) {}

  // Returns null when the address is not a valid `https` URL inside the rules.
  static from(value: string): RemoteImageUrl | null {
    const url = value.length <= RemoteImageUrl.MAX_LENGTH ? URL.parse(value.trim()) : null;
    const isValid =
      url !== null &&
      url.protocol === 'https:' &&
      url.hostname.length > 0 &&
      url.username.length === 0 &&
      url.password.length === 0;
    return isValid ? new RemoteImageUrl(url.href) : null;
  }
}
