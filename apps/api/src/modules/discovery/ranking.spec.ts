import { injectFeatured, organicOnly } from './ranking';

const item = (id: string) => ({ id, featured: false });

describe('injectFeatured', () => {
  const organic = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(item);

  it('never changes organic order, even if a featured item is also organic', () => {
    const featured = [item('e'), item('x')];
    const mixed = injectFeatured(organic, featured);
    expect(organicOnly(mixed).map((x) => x.id)).toEqual(organic.map((x) => x.id));
  });

  it('places featured items in fixed slots, labelled', () => {
    const mixed = injectFeatured(organic, [item('x'), item('y')]);
    expect(mixed[0]).toEqual({ id: 'x', featured: true });
    expect(mixed[5]).toEqual({ id: 'y', featured: true });
    expect(mixed).toHaveLength(organic.length + 2);
  });

  it('ignores featured items beyond available slots', () => {
    const mixed = injectFeatured(organic, [item('x'), item('y'), item('z')]);
    expect(mixed.filter((m) => m.featured).map((m) => m.id)).toEqual(['x', 'y']);
  });

  it('cannot smuggle a paid flag into organic results', () => {
    const sneaky = [{ id: 'a', featured: true }, item('b')];
    expect(injectFeatured(sneaky, []).every((m) => !m.featured)).toBe(true);
  });

  it('property: organic order is preserved for random inputs', () => {
    for (let run = 0; run < 200; run++) {
      const n = Math.floor(Math.random() * 12);
      const org = Array.from({ length: n }, (_, i) => item(`o${i}`));
      const feat = Array.from({ length: Math.floor(Math.random() * 4) }, (_, i) => item(`f${i}`));
      const slots = Array.from({ length: 3 }, () => Math.floor(Math.random() * 10));
      expect(organicOnly(injectFeatured(org, feat, slots)).map((x) => x.id)).toEqual(
        org.map((x) => x.id),
      );
    }
  });
});
