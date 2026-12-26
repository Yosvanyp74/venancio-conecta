import { summary } from './seo.service';

describe('summary', () => {
  it('une lo que hay y quita saltos de línea', () => {
    expect(summary('R$ 25.000,00', null, false, 'Centro', 'Carro\n\nem  bom estado')).toBe('R$ 25.000,00 · Centro · Carro em bom estado');
  });
  it('corta por palabras en 200 letras', () => {
    const text = summary('palavra '.repeat(60));
    expect(text.length).toBeLessThanOrEqual(200);
    expect(text.endsWith('palavra…')).toBe(true);
  });
});
