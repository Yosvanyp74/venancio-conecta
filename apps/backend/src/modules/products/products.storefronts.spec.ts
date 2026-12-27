import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ProductsService } from './products.service';
import { StorefrontQueryDto } from './dto/storefront-query.dto';

describe('Escaparates públicos', () => {
  const prisma = { business: { findMany: jest.fn(), count: jest.fn() } };
  const cities = { cityFilterId: jest.fn() };
  const service = new ProductsService(prisma as never, {} as never, cities as never);
  beforeEach(() => {
    jest.clearAllMocks();
    prisma.business.findMany.mockResolvedValue([]);
    prisma.business.count.mockResolvedValue(10);
    cities.cityFilterId.mockResolvedValue('city_venancio');
  });
  it('limita los negocios a la ciudad, aprobados, activos y con catálogo comprable', async () => {
    await service.findStorefronts({});
    const q = prisma.business.findMany.mock.calls[0][0];
    expect(q.where).toMatchObject({ cityId:'city_venancio', deletedAt:null, status:'VERIFIED', acceptsOrders:true });
    expect(q.where.products.some).toEqual({deletedAt:null,isActive:true,OR:[{trackStock:false},{stock:{gt:0}}]});
    expect(q.select.products.where).toEqual({deletedAt:null,isActive:true});
    expect(q.select.userId).toBeUndefined();
    expect(q.select.verificationDocuments).toBeUndefined();
  });
  it('aplica paginación antes de consultar y devuelve el total completo', async () => {
    const result = await service.findStorefronts({page:2,limit:2});
    expect(prisma.business.findMany.mock.calls[0][0]).toMatchObject({skip:2,take:2});
    expect(result.meta).toMatchObject({total:10,page:2,limit:2,totalPages:5,hasNext:true});
  });
  it('no elimina el filtro cuando la ciudad es desconocida', async () => {
    cities.cityFilterId.mockResolvedValue('__unknown_city__');
    await service.findStorefronts({});
    expect(prisma.business.findMany.mock.calls[0][0].where.cityId).toBe('__unknown_city__');
  });
  it('calcula apertura y separa los productos sin exponer datos internos auxiliares', async () => {
    const hours=Object.fromEntries(['monday','tuesday','wednesday','thursday','friday','saturday','sunday'].map(d=>[d,{open:'00:00',close:'00:00'}]));
    prisma.business.findMany.mockResolvedValue([{id:'b',name:'Local',slug:'local',openingHours:hours,cityRef:{timezone:'America/Sao_Paulo'},products:[{id:'p'}]}]);
    const result=await service.findStorefronts({});
    expect(result.data[0].business.openStatus?.isOpen).toBe(true);
    expect(result.data[0].business).not.toHaveProperty('openingHours');
    expect(result.data[0].business).not.toHaveProperty('cityRef');
    expect(result.data[0].products).toEqual([{id:'p'}]);
  });
  it.each([{limit:0},{limit:13},{page:-1},{type:'INVALID'},{unexpected:'x'}])('rechaza consultas inválidas: %j', async input => {
    const errors=await validate(plainToInstance(StorefrontQueryDto,input),{whitelist:true,forbidNonWhitelisted:true});
    expect(errors.length).toBeGreaterThan(0);
  });
});
