import { describe, expect, it } from 'vitest';
import { decodeHtmlEntities } from '@main/modules/mail/infrastructure/gmail/html-entities.helper';

describe('decodeHtmlEntities', () => {
  it('decodes named, decimal and hex entities', () => {
    expect(decodeHtmlEntities('It&#39;s &lt;ok&gt; &amp; &quot;fine&quot; &#x263A;')).toBe(
      'It\'s <ok> & "fine" ☺',
    );
  });

  it('keeps unknown entities as they are', () => {
    expect(decodeHtmlEntities('&bogus; &#0;')).toBe('&bogus; &#0;');
  });
});
