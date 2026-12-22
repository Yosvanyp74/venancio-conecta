// Compara lo que alguien espera («vaga de vendedor») con lo que se publica («Procuro vendedora»).

// Palabras que no distinguen nada: «vaga de vendedor» busca «vendedor».
const IGNORED = new Set(
  ('a o as os um uma de do da dos das em no na nos nas para por com e ou que el la los las un una unos unas del en con y ' +
    'vaga vagas emprego empregos trabalho trabalhos empleo empleos trabajo trabajos vacante vacantes').split(' '),
);

/** Forma común de singular/plural y masculino/femenino: vendedor, vendedora, vendedores → vendedor. */
function stem(word: string): string {
  // caminhão, caminhões, camión y camiones acaban igual.
  let s = word.replace(/(oes|aes|aos|ones|ao)$/, 'on').replace(/ns$/, 'm');
  if (s.length > 3) s = s.replace(/s$/, '');
  return s.length > 4 ? s.replace(/[aoe]$/, '') : s;
}

/** Palabras significativas de un texto, sin acentos y en su forma común. */
export function significantWords(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !IGNORED.has(word))
    .map(stem);
}

/** Todas las palabras de la alerta están en el texto. Sin palabras, vale cualquiera. */
export function keywordMatches(keyword: string | null, text: string): boolean {
  if (!keyword) return true;
  const words = new Set(significantWords(text));
  return significantWords(keyword).every((word) => words.has(word));
}
