/** Value object. The number of items in one page, always inside the allowed range. */
export class PageSize {
  static readonly MIN = 1;
  static readonly MAX = 50;
  static readonly DEFAULT = 25;

  private constructor(readonly value: number) {}

  // Keeps a requested size inside the allowed range. Values that are not whole
  // numbers fall back to the default.
  static from(requested: number | undefined): PageSize {
    const value =
      requested === undefined || !Number.isInteger(requested)
        ? PageSize.DEFAULT
        : Math.min(PageSize.MAX, Math.max(PageSize.MIN, requested));
    return new PageSize(value);
  }
}
