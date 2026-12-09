import { describe, expect, it } from 'vitest';
import fixtures from '../fixtures/markdown.json';
import { cents } from '../../src/admin/cents';
import { countCart, MAX_LINES, parseCart, withQty } from '../../src/cart/store';
import { markdown } from '../../src/lib/markdown';
import { money } from '../../src/lib/money';
import { labelsFor, rowsOf } from '../../src/schematics/labels';
import { classes, decide } from '../../scripts/guard.mjs';

describe('markdown', () => { it.each(fixtures.map((f, i) => [i, f] as const))('fixture %i agrees with PHP', (_, f) => expect(markdown(f.md, f.profile as 'news')).toBe(f.html)); });

describe('money', () => {
  it('prints dollars', () => { expect(money(59900)).toBe('$599.00'); expect(money(249900)).toBe('$2,499.00'); expect(money(123456789)).toBe('$1,234,567.89'); });
  it('reads what an admin types', () => { expect(cents('$2,499')).toBe(249900); expect(cents('0.29')).toBe(29); expect(cents('1.005')).toBeNaN(); expect(cents('abc')).toBeNaN(); expect(cents('-5')).toBeNaN(); expect(cents('')).toBeNaN(); });
});

describe('cart store', () => {
  it('drops bad stored data', () => {
    for (const raw of [null, '', '{', '[]', '{"v":2,"items":{"a":1}}', '{"v":1}', '{"v":1,"items":null}']) expect(parseCart(raw)).toEqual({});
    expect(parseCart('{"v":1,"items":{"640-mini":2,"../x":1,"b":-1,"c":1.5,"d":"3","e":99}}')).toEqual({ '640-mini': 2, e: 20 });
  });
  it('limits quantities and lines', () => {
    expect(withQty({}, 'a', 21)).toEqual({ a: 20 }); expect(withQty({ a: 2 }, 'a', 0)).toEqual({}); expect(withQty({ a: 2 }, 'a', NaN)).toEqual({});
    const full = Object.fromEntries(Array.from({ length: MAX_LINES }, (_, i) => [`p${i}`, 1]));
    expect(Object.keys(withQty(full, 'one-more', 1))).toHaveLength(MAX_LINES); expect(withQty(full, 'p1', 3).p1).toBe(3); expect(countCart(full)).toBe(MAX_LINES);
  });
});

describe('the guard', () => {
  it('gives the page its tall layout only where motion is welcome', () => { expect(classes(false, false, null)).toBe(' js head-in stage'); expect(classes(true, false, null)).toBe(' js head-in'); expect(classes(false, true, { y: 900 })).toBe(' js head-in deep'); });
  const known = ['about-us', 'api', 'shop', 'product'];
  it('leaves a page at its own address', () => { expect(decide('/', '/', known).act).toBe('ok'); expect(decide('/about-us', '/about-us/', known)).toEqual({ path: '/about-us/', act: 'ok' }); expect(decide('/about-us/index.html', '/about-us/', known).act).toBe('ok'); });
  it('lets the app try products and posts', () => { expect(decide('/product/new-one/', '/', known).act).toBe('fallback'); expect(decide('/a-new-post', '/', known)).toEqual({ path: '/a-new-post/', act: 'fallback' }); });
  it('sends the rest to 404', () => { for (const p of ['/a/b/', '/shop/', '/product/a/b/', '/wp-login.php', '/product/']) expect(decide(p, '/', known).act).toBe('404'); });
});

describe('the words of a drawing', () => {
  it('fills labels from a product, and prints only the name without a row', () => {
    const rows = rowsOf([{ rows: [{ key: 'weight', value: '235 g' }, { value: 'x' }, { key: 'detector', value: '640 × 480' }, { key: 'detector', value: 'second' }] }]);
    const l = labelsFor('monocular', rows);
    expect(l.find((x) => x.name === 'Detector')!.text).toBe('640 × 480'); expect(l.find((x) => x.name === 'Housing')!.text).toBe('235 g'); expect(l.find((x) => x.name === 'Power')!.text).toBe('');
  });
  it('marks the lens of a core sold without one', () => expect(labelsFor('thermal-core', {})[0]).toEqual({ n: 1, name: 'Lens: see the kits', text: '' }));
});
