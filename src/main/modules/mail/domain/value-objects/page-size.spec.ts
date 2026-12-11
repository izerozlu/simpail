import { describe, expect, it } from 'vitest';
import { PageSize } from '@main/modules/mail/domain/value-objects/page-size';

describe('PageSize.from', () => {
  it.each([
    [undefined, PageSize.DEFAULT],
    [10, 10],
    [0, PageSize.MIN],
    [-5, PageSize.MIN],
    [500, PageSize.MAX],
    [2.5, PageSize.DEFAULT],
    [Number.NaN, PageSize.DEFAULT],
  ])('turns %s into %s', (requested, expected) => {
    expect(PageSize.from(requested).value).toBe(expected);
  });
});
