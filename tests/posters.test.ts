import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { everything } from '../src/data';
import { ART } from '../src/posters/art';
import { PAPER } from '../src/posters/ink';
import { sayAt, setBlock } from '../src/posters/type';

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

  const css = readFileSync('src/styles/base.css', 'utf8');
  const papers = [...css.matchAll(/\[data-paper='(\w+)'\] \{ (--sheet[^}]+)\}/g)].map(([, name, body]) => [name!, Object.fromEntries([...body!.matchAll(/--([\w-]+): (#\w{6})/g)].map(([, k, v]) => [k!, v!]))] as const);
  it('covers nine papers', () => expect(papers).toHaveLength(9));
  it.each(papers)('%s keeps its words readable', (_, c) => {
    expect(contrast(c.ink!, c.sheet!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.key!, c.sheet!)).toBeGreaterThanOrEqual(3);
    expect(contrast(c['go-ink']!, c.go!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c['alt-ink']!, c.alt!)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('headlines', () => {
  it('loses no words, whatever the shape of the box', () => {
    for (const g of everything) for (const lang of ['en', 'vi'] as const) for (const box of [0.2, 0.6, 1.2]) expect(setBlock(g.name[lang], box).lines.join(' ')).toBe(g.name[lang]);
  });
  it('keeps to one line in a wide box and stacks in a tall one', () => {
    expect(setBlock('Phòng gửi áo', 0.2).lines).toHaveLength(1);
    expect(setBlock('Phòng gửi áo', 1.2).lines.length).toBeGreaterThan(1);
  });
  it('holds words together across a no-break space', () => expect(setBlock('Trò chơi bàn\u00a0nhậu', 3).lines).toContain('bàn\u00a0nhậu'));
  it('sets short lines larger than long ones, and nothing too small to read', () => {
    expect(sayAt('Một câu ngắn')).toBeGreaterThan(sayAt('Một câu dài hơn hẳn, để người đọc phải nói lâu hơn một chút.'));
    expect(sayAt('x'.repeat(400))).toBe(30);
  });
});
