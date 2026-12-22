import { BadRequestException } from '@nestjs/common';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import sharp from 'sharp';
import { of, firstValueFrom } from 'rxjs';
import { UploadUrlsInterceptor } from '../../common/interceptors/upload-urls.interceptor';
import { UploadsService } from './uploads.service';
import { optimizeImage, thumbnailPathOf } from './image-optimizer';

describe('Subida de fotos', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'uploads-spec-'));
  let service: UploadsService;

  beforeAll(() => {
    fs.mkdirSync(path.join(root, 'uploads', 'listings'), { recursive: true });
    fs.writeFileSync(path.join(root, 'secreto.txt'), 'x');
    jest.spyOn(process, 'cwd').mockReturnValue(root);
    service = new UploadsService({} as any);
  });
  afterAll(() => {
    jest.restoreAllMocks();
    fs.rmSync(root, { recursive: true, force: true });
  });

  const photo = (width: number, height: number) =>
    sharp({ create: { width, height, channels: 3, background: '#3a7d44' } });
  const fileOf = (buffer: Buffer, originalname = 'foto.jpg') =>
    ({ originalname, mimetype: 'image/jpeg', size: buffer.length, buffer }) as any;

  it('convierte a WebP reducido con miniatura, y al borrar quita las dos', async () => {
    const big = await photo(4000, 3000).jpeg().toBuffer();
    const { url } = await service.uploadImage(fileOf(big), 'listings' as any, 'u1');
    expect(url).toMatch(/^\/uploads\/listings\/\d+-[0-9a-f]{32}\.webp$/);
    const meta = await sharp(fs.readFileSync(path.join(root, url))).metadata();
    expect([meta.format, meta.width, meta.height]).toEqual(['webp', 1600, 1200]);
    const thumb = path.join(root, thumbnailPathOf(url)!);
    expect((await sharp(fs.readFileSync(thumb)).metadata()).width).toBe(480);

    await service.deleteFile(`http://192.168.1.5:4200${url}`);
    expect(fs.existsSync(path.join(root, url))).toBe(false);
    expect(fs.existsSync(thumb)).toBe(false);
    await expect(service.deleteFile(url)).resolves.toBeUndefined();
  });

  it('endereza la foto, no agranda las pequeñas y quita los metadatos', async () => {
    const rotated = await photo(300, 200).withExif({ IFD0: { Make: 'iPhone' } }).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const { image, thumbnail } = await optimizeImage(rotated);
    const meta = await sharp(image).metadata();
    expect([meta.width, meta.height]).toEqual([200, 300]);
    expect(meta.exif).toBeUndefined();
    expect(thumbnail).toBeUndefined();
  });

  it('rechaza lo que no es una imagen y las carpetas desconocidas', async () => {
    const fake = fileOf(Buffer.from('<script>'), 'foto.png');
    await expect(service.uploadImage(fake, 'listings' as any, 'u1')).rejects.toBeInstanceOf(BadRequestException);
    const ok = fileOf(await photo(10, 10).jpeg().toBuffer());
    await expect(service.uploadImage(ok, '../..' as any, 'u1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('no permite borrar fuera de la carpeta de subidas', async () => {
    for (const bad of ['/uploads/../secreto.txt', '/uploads/', 'https://otra.com/uploads/a.jpg']) {
      await expect(service.deleteFile(bad)).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(fs.existsSync(path.join(root, 'secreto.txt'))).toBe(true);
  });

  it.each([
    [undefined, 'http://192.168.1.5:4200'],
    ['https://api.ejemplo.com/', 'https://api.ejemplo.com'],
  ])('interceptor con APP_URL=%s: guarda la ruta y responde con %s', async (appUrl, base) => {
    const req = { protocol: 'http', get: () => '192.168.1.5:4200', body: { avatar: `${base}/uploads/a.png` } };
    const ctx = { getType: () => 'http', switchToHttp: () => ({ getRequest: () => req }) };
    const interceptor = new UploadUrlsInterceptor({ get: () => appUrl } as any);
    const out = await firstValueFrom(interceptor.intercept(ctx as any, { handle: () => of({ avatar: '/uploads/a.png' }) }));
    expect(req.body.avatar).toBe('/uploads/a.png');
    expect(out).toEqual({ avatar: `${base}/uploads/a.png` });
  });
});
