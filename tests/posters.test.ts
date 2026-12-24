import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { everything } from '../src/data';
import { ART } from '../src/posters/art';
import { PAPER } from '../src/posters/ink';
import { sayAt } from '../src/posters/type';

const css = () => readFileSync('src/styles/base.css', 'utf8');
const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

describe('posters', () => {
  it('has one drawing and one paper for every game, and none left over', () => {
    const slugs = everything.map((g) => g.slug).sort();
    expect(Object.keys(ART).sort()).toEqual(slugs);
    expect(Object.keys(PAPER).sort()).toEqual(slugs);
  });

  const papers = [...css().matchAll(/\[data-paper='(\w+)'\] \{ (--sheet[^}]+)\}/g)].map(([, name, body]) => [name!, Object.fromEntries([...body!.matchAll(/--([\w-]+): (#\w{6})/g)].map(([, k, v]) => [k!, v!]))] as const);
  it('covers nine papers', () => expect(papers).toHaveLength(9));
  it.each(papers)('%s keeps its words readable', (_, c) => {
    expect(contrast(c.ink!, c.sheet!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.key!, c.sheet!)).toBeGreaterThanOrEqual(3);
    expect(contrast(c['go-ink']!, c.go!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c['alt-ink']!, c.alt!)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('sizes', () => {
  it('sets short sentences larger than long ones', () => {
    expect(sayAt('Một câu ngắn')).toBe('l');
    expect(sayAt('Câu nói dối nào bạn lặp lại nhiều đến mức chính mình cũng tin?')).toBe('m');
    expect(sayAt('x'.repeat(140))).toBe('s');
  });
  // The first version of this look filled whole phones with a headline. These hold the line.
  const phone = Object.fromEntries([...css().matchAll(/--([\w-]+): (\d+)px/g)].map(([, k, v]) => [k!, Number(v)]).reverse());
  it('keeps headings, buttons and tap targets within reason on a phone', () => {
    expect(phone.hero).toBeLessThanOrEqual(44);
    expect(phone.title).toBeLessThanOrEqual(32);
    expect(phone.text).toBeGreaterThanOrEqual(16);
    expect(phone.btn).toBeGreaterThanOrEqual(48);
    expect(phone.btn).toBeLessThanOrEqual(64);
    expect(phone['btn-play']).toBeGreaterThanOrEqual(58);
    expect(phone['btn-play']).toBeLessThanOrEqual(72);
    expect(phone.small).toBeGreaterThanOrEqual(16);
    expect(phone.tap).toBeGreaterThanOrEqual(48);
  });
});
