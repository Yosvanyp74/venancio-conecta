import { withDescendants } from './category-tree';

describe('withDescendants', () => {
  const tree = [
    { id: 'servicios', parentId: null },
    { id: 'plomeria', parentId: 'servicios' },
    { id: 'desagues', parentId: 'plomeria' },
    { id: 'vehiculos', parentId: null },
  ];

  it('incluye hijas y nietas, y nada de otras ramas', () => {
    expect(withDescendants(tree, 'servicios')).toEqual(['servicios', 'plomeria', 'desagues']);
    expect(withDescendants(tree, 'vehiculos')).toEqual(['vehiculos']);
    expect(withDescendants(tree, 'no-existe')).toEqual(['no-existe']);
  });

  it('no se queda en bucle si los datos tienen un ciclo', () => {
    const loop = [{ id: 'a', parentId: 'b' }, { id: 'b', parentId: 'a' }];
    expect(withDescendants(loop, 'a')).toEqual(['a', 'b']);
  });
});
