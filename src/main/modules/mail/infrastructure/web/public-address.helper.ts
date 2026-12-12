import { BlockList, isIP } from 'node:net';

// Address ranges that are not on the public internet: this computer, private
// networks, link-local, carrier-grade NAT, documentation, benchmarking,
// multicast and reserved ranges. Ranges that can hold an IPv4 address inside
// an IPv6 one (mapped, NAT64, 6to4) are blocked whole, so a private IPv4
// address cannot hide in them. An email must never make the app call these
// addresses (server-side request forgery).
const NON_PUBLIC_IPV4_SUBNETS = [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.0.2.0', 24],
  ['192.88.99.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['198.51.100.0', 24],
  ['203.0.113.0', 24],
  ['224.0.0.0', 4],
  ['240.0.0.0', 4],
] as const;

const NON_PUBLIC_IPV6_SUBNETS = [
  // Unspecified, loopback and the old IPv4-compatible form.
  ['::', 96],
  ['::ffff:0:0', 96],
  ['64:ff9b::', 96],
  ['64:ff9b:1::', 48],
  ['100::', 64],
  ['2001::', 23],
  ['2001:db8::', 32],
  ['2002::', 16],
  ['fc00::', 7],
  ['fe80::', 10],
  ['ff00::', 8],
] as const;

const createBlockList = (
  subnets: ReadonlyArray<readonly [string, number]>,
  type: 'ipv4' | 'ipv6',
): BlockList => {
  const blockList = new BlockList();
  for (const [network, prefix] of subnets) {
    blockList.addSubnet(network, prefix, type);
  }
  return blockList;
};

// Two lists: in one list, Node checks an IPv4 address also as `::ffff:<ipv4>`,
// so the IPv6 rule for mapped addresses would block every IPv4 address.
const NON_PUBLIC_IPV4_BLOCK_LIST = createBlockList(NON_PUBLIC_IPV4_SUBNETS, 'ipv4');
const NON_PUBLIC_IPV6_BLOCK_LIST = createBlockList(NON_PUBLIC_IPV6_SUBNETS, 'ipv6');

// True only for a valid IP address on the public internet. Text that is not an
// IP address gives false.
export const isPublicAddress = (address: string): boolean => {
  const version = isIP(address);
  return version === 4
    ? !NON_PUBLIC_IPV4_BLOCK_LIST.check(address, 'ipv4')
    : version === 6 && !NON_PUBLIC_IPV6_BLOCK_LIST.check(address, 'ipv6');
};
