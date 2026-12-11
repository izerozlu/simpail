const NAMED_ENTITIES = new Map([
  ['amp', '&'],
  ['apos', "'"],
  ['gt', '>'],
  ['lt', '<'],
  ['nbsp', ' '],
  ['quot', '"'],
]);

const HTML_ENTITY = /&(?:#(?<dec>\d+)|#x(?<hex>[\da-f]+)|(?<named>[a-z]+));/giu;

const codePointToString = (codePoint: number): string | null =>
  Number.isInteger(codePoint) && codePoint > 0 && codePoint <= 0x10_ff_ff
    ? String.fromCodePoint(codePoint)
    : null;

// Gmail sends `snippet` HTML-escaped (for example `&#39;`). The UI shows it as
// plain text, so decode the entities. Unknown entities stay as they are.
export const decodeHtmlEntities = (value: string): string =>
  value.replaceAll(HTML_ENTITY, (entity, ...args: Array<unknown>) => {
    const groups = args.at(-1) as Partial<Record<'dec' | 'hex' | 'named', string>>;
    const decoded =
      groups.dec === undefined
        ? groups.hex === undefined
          ? (NAMED_ENTITIES.get(groups.named?.toLowerCase() ?? '') ?? null)
          : codePointToString(Number.parseInt(groups.hex, 16))
        : codePointToString(Number.parseInt(groups.dec, 10));
    return decoded ?? entity;
  });
