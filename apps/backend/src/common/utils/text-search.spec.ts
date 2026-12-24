import { foldText, likePatterns, wordStartPatterns, wordsStartWith } from './text-search';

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

  it('al sugerir, solo cuenta el comienzo de cada palabra', () => {
    expect(wordStartPatterns('Cu por')).toEqual(['% cu%', '% por%']);
    expect(wordsStartWith('Cuia de porongo', 'cu')).toBe(true);
    expect(wordsStartWith('Cuia de porongo', 'por cui')).toBe(true);
    expect(wordsStartWith('Veículos', 'cu')).toBe(false);
    expect(wordsStartWith('Veículos', 'veic')).toBe(true);
    expect(wordsStartWith('Veículos', ' ')).toBe(false);
  });
});
