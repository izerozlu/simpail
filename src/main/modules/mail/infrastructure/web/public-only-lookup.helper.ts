import type { LookupAddress, LookupAllOptions } from 'node:dns';
import { lookup } from 'node:dns/promises';
import type { LookupFunction } from 'node:net';

export type DnsLookupAll = (
  hostname: string,
  lookupAllOptions: LookupAllOptions,
) => Promise<Array<LookupAddress>>;

// A DNS lookup for `http.request` that fails when a name resolves to an
// address that is not allowed. The socket connects to the address that this
// lookup returns, so a second DNS answer (DNS rebinding) cannot change it.
// When one address of a name is not allowed, the whole name is refused.
export const createPublicOnlyLookup =
  (
    isAllowedAddress: (address: string) => boolean,
    dnsLookupAll: DnsLookupAll = lookup,
  ): LookupFunction =>
  (hostname, lookupOptions, callback) => {
    dnsLookupAll(hostname, { ...lookupOptions, all: true }).then(
      (lookupAddresses) => {
        const firstAddress = lookupAddresses[0];
        const isAllowed =
          firstAddress !== undefined &&
          lookupAddresses.every((lookupAddress) => isAllowedAddress(lookupAddress.address));
        if (!isAllowed || firstAddress === undefined) {
          callback(new Error(`The address of ${hostname} is not public.`), '');
        } else if (lookupOptions.all === true) {
          callback(null, lookupAddresses);
        } else {
          callback(null, firstAddress.address, firstAddress.family);
        }
      },
      (error: unknown) => {
        callback(error instanceof Error ? error : new Error('DNS lookup failed.'), '');
      },
    );
  };
