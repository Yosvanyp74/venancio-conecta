import { toPublicUploads, toStoredUploads, uploadPathOf } from './upload-urls';

const PHONE = 'http://192.168.18.85:4200';

describe('upload-urls', () => {
  it('reconoce rutas y URLs propias, y deja las ajenas', () => {
    expect(uploadPathOf('/uploads/listings/a.jpg')).toBe('/uploads/listings/a.jpg');
    expect(uploadPathOf('http://localhost:3001/uploads/listings/a.jpg')).toBe('/uploads/listings/a.jpg');
    expect(uploadPathOf('https://api.ejemplo.com/uploads/a.jpg', ['api.ejemplo.com'])).toBe('/uploads/a.jpg');
    expect(uploadPathOf('https://otra.com/uploads/a.jpg')).toBeNull();
    expect(uploadPathOf('http://localhost.otra.com/uploads/a.jpg')).toBeNull();
    expect(uploadPathOf('mira /uploads/a.jpg')).toBeNull();
  });

  it('responde con la dirección del cliente, también lo guardado con el puerto antiguo', () => {
    const input = { images: ['/uploads/a.jpg'], user: { avatar: 'http://localhost:3001/uploads/b.jpg' }, logo: null };
    expect(toPublicUploads(input, PHONE)).toEqual({
      images: [`${PHONE}/uploads/a.jpg`],
      user: { avatar: `${PHONE}/uploads/b.jpg` },
      logo: null,
    });
    expect(input.images[0]).toBe('/uploads/a.jpg');
  });

  it('guarda solo la ruta (ida y vuelta)', () => {
    const body = { images: [`${PHONE}/uploads/a.jpg`, 'https://picsum.photos/1'] };
    expect(toStoredUploads(body)).toEqual({ images: ['/uploads/a.jpg', 'https://picsum.photos/1'] });
  });

  it('no toca fechas ni instancias de clase', () => {
    class Decimal { constructor(public d: number) {} }
    const input = { at: new Date(0), price: new Decimal(5) };
    const out = toPublicUploads(input, PHONE);
    expect(out.at).toBe(input.at);
    expect(out.price).toBe(input.price);
  });
});
