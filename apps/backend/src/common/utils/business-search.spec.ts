import { businessTextSearch } from './business-search';

describe('businessTextSearch', () => {
  it('busca en nombre, descripción y productos, sin espacios sobrantes', () => {
    const bomba = { contains: 'Bomba', mode: 'insensitive' };
    const [name, description, products] = businessTextSearch('Bomba ');
    expect(name).toEqual({ name: bomba });
    expect(description).toEqual({ description: bomba });
    expect(products.products?.some?.OR).toEqual([{ name: bomba }, { description: bomba }]);
  });

  it('no cuenta los productos ocultos ni los borrados', () => {
    expect(businessTextSearch('x')[2].products?.some).toMatchObject({ isActive: true, deletedAt: null });
  });
});
