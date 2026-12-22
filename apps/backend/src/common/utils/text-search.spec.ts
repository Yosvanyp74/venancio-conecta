import { foldText, likePatterns } from './text-search';

describe('búsqueda de texto', () => {
  it('quita acentos y mayúsculas', () => {
    expect(foldText('Farmácia São João')).toBe('farmacia sao joao');
    expect(foldText('MUÑECA')).toBe('muneca');
  });

  it('busca cada palabra por separado, sin espacios sobrantes', () => {
    expect(likePatterns(' moto  Honda ')).toEqual(['%moto%', '%honda%']);
    expect(likePatterns('   ')).toEqual([]);
  });

  it('trata los comodines de SQL como texto', () => {
    expect(likePatterns('50% a_b')).toEqual(['%50\\%%', '%a\\_b%']);
  });
});
