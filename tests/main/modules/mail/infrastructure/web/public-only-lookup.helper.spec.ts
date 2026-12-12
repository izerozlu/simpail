import type { LookupAddress } from 'node:dns';
import { describe, expect, it } from 'vitest';
import { isPublicAddress } from '@main/modules/mail/infrastructure/web/public-address.helper';
import {
  createPublicOnlyLookup,
  type DnsLookupAll,
} from '@main/modules/mail/infrastructure/web/public-only-lookup.helper';

type LookupResult = Readonly<{
  error: Error | null;
  address: string | ReadonlyArray<LookupAddress>;
  family: number | undefined;
}>;

const fakeDns =
  (lookupAddresses: Array<LookupAddress>): DnsLookupAll =>
  () =>
    Promise.resolve(lookupAddresses);

const runLookup = (dnsLookupAll: DnsLookupAll, all: boolean): Promise<LookupResult> =>
  new Promise((resolve) => {
    createPublicOnlyLookup(isPublicAddress, dnsLookupAll)(
      'images.example.com',
      { all },
      (error, address, family) => {
        resolve({ error, address, family });
      },
    );
  });

describe('createPublicOnlyLookup', () => {
  it('returns the first public address', async () => {
    const lookupResult = await runLookup(
      fakeDns([
        { address: '93.184.216.34', family: 4 },
        { address: '2606:2800:220:1::1', family: 6 },
      ]),
      false,
    );

    expect(lookupResult).toEqual({ error: null, address: '93.184.216.34', family: 4 });
  });

  it('returns all addresses when the caller asks for all', async () => {
    const lookupAddresses = [{ address: '93.184.216.34', family: 4 }];

    const lookupResult = await runLookup(fakeDns(lookupAddresses), true);

    expect(lookupResult.address).toEqual(lookupAddresses);
  });

  it('fails when one of the addresses is not public', async () => {
    const lookupResult = await runLookup(
      fakeDns([
        { address: '93.184.216.34', family: 4 },
        { address: '127.0.0.1', family: 4 },
      ]),
      false,
    );

    expect(lookupResult.error?.message).toContain('not public');
  });

  it('fails when the name has no address or DNS fails', async () => {
    const noAddress = await runLookup(fakeDns([]), false);
    const dnsFailure = await runLookup(() => Promise.reject(new Error('ENOTFOUND')), false);

    expect(noAddress.error).not.toBeNull();
    expect(dnsFailure.error?.message).toBe('ENOTFOUND');
  });
});
