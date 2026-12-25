import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { attributeFilters, cleanAttributes, fieldsByCategory, fieldsOf } from './listing-fields';

const tree = [
  { id: 'v', slug: 'vehiculos', parentId: null },
  { id: 'a', slug: 'autos', parentId: 'v' },
  { id: 'x', slug: 'tractores', parentId: 'v' },
  { id: 'i', slug: 'inmuebles', parentId: null },
  { id: 'r', slug: 'ropa-accesorios', parentId: null },
  { id: 'o', slug: 'otros', parentId: null },
];
const of = (id: string) => fieldsOf(tree.find((c) => c.id === id), tree);
const car = { brand: 'Fiat', model: 'Palio', year: 2015 };

describe('Datos propios de cada categoría', () => {
  it('una subcategoría sin nada propio hereda de la que la contiene', () => {
    expect(of('x').type).toBe('VEHICLE');
    expect(Object.keys(fieldsByCategory(tree)).sort()).toEqual(['a', 'i', 'r', 'v', 'x']);
  });

  it('exige lo básico y rechaza lo que no vale', () => {
    expect(cleanAttributes(of('a'), { ...car, mileage: 80000 })).toEqual({ ...car, mileage: 80000 });
    expect(() => cleanAttributes(of('a'), { brand: 'Fiat', model: 'Palio' })).toThrow('year');
    expect(() => cleanAttributes(of('a'), { ...car, model: 'Corolla' })).toThrow('model');
    expect(() => cleanAttributes(of('a'), { ...car, year: 1800 })).toThrow('year');
    expect(() => cleanAttributes(of('a'), { ...car, brand: 'constructor' })).toThrow('brand');
    expect(cleanAttributes(of('a'), { ...car, brand: 'OTHER', model: 'OTHER' }).model).toBe('OTHER');
  });

  it('de una marca que no está en la lista no pide el modelo', () => {
    expect(cleanAttributes(of('a'), { brand: 'OTHER', year: 2015 })).toEqual({ brand: 'OTHER', year: 2015 });
  });

  it('todos los campos y opciones tienen texto en los dos idiomas', () => {
    const slugs = ['vehiculos', 'autos', 'camiones', 'motos', 'repuestos-vehiculos', 'inmuebles', 'celulares', 'computadoras', 'consolas-videojuegos', 'ropa-accesorios', 'mascotas'];
    const fields = slugs.flatMap((slug) => fieldsOf({ id: slug, slug, parentId: null }, []).fields);
    for (const lang of ['es', 'pt']) {
      const texts = JSON.parse(readFileSync(join(__dirname, `../../../../../packages/i18n/locales/${lang}/common.json`), 'utf8')).fields;
      for (const f of fields) {
        expect([lang, f.key, typeof texts.labels[f.key]]).toEqual([lang, f.key, 'string']);
        for (const o of f.literal ? ['OTHER'] : (f.options ?? [])) expect([lang, o, typeof texts.options[o]]).toEqual([lang, o, 'string']);
      }
    }
  });

  it('quita lo que no es de la categoría o no aplica', () => {
    expect(cleanAttributes(of('o'), { ...car })).toEqual({});
    expect(cleanAttributes(of('i'), { operation: 'SALE', propertyType: 'LAND', bedrooms: 3, area: 300 })).toEqual({ operation: 'SALE', propertyType: 'LAND', area: 300 });
    expect(cleanAttributes(of('r'), { clothing: 'SHOES', size: 'G', shoeSize: '40' })).toEqual({ clothing: 'SHOES', shoeSize: '40' });
    expect(cleanAttributes(of('i'), { operation: 'SALE', propertyType: 'HOUSE', bedrooms: 9 }).bedrooms).toBe(5);
  });

  it('sin rigor descarta en vez de fallar', () => {
    expect(cleanAttributes(of('a'), { brand: 'Fiat', year: 'x' }, false)).toEqual({ brand: 'Fiat' });
  });

  it('convierte los filtros de la dirección', () => {
    const path = (key: string) => ({ path: [key] });
    expect(attributeFilters(of('a'), { 'a.brand': 'Fiat,Ford', 'a.year': '2015-2020', 'a.mileage': '-90000', 'a.nada': '1', page: '1' })).toEqual([
      { OR: [{ attributes: { ...path('brand'), equals: 'Fiat' } }, { attributes: { ...path('brand'), equals: 'Ford' } }] },
      { attributes: { ...path('year'), gte: 2015 } },
      { attributes: { ...path('year'), lte: 2020 } },
      { attributes: { ...path('mileage'), lte: 90000 } },
    ]);
    expect(attributeFilters(of('i'), { 'a.bedrooms': '2' })).toEqual([{ attributes: { ...path('bedrooms'), gte: 2 } }]);
    expect(attributeFilters(of('a'), { 'a.year': 'abc', 'a.brand': ['Fiat'] })).toEqual([]);
  });
});
