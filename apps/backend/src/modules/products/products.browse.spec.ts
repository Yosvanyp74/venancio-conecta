import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateProductDto, UpdateProductDto } from './dto';
import { ProductsService } from './products.service';
import { ProductBrowseQueryDto } from './dto/product-browse-query.dto';

jest.mock('../../common/utils/text-search', () => ({ textSearch: jest.fn().mockResolvedValue({ in: ['matching-product'] }) }));

describe('Shopping de productos', () => {
  const prisma = { product: { findMany: jest.fn(), count: jest.fn(), fields: { price: 'price-column' } } };
  const cities = { cityFilterId: jest.fn() };
  const service = new ProductsService(prisma as never, {} as never, cities as never);
  beforeEach(()=>{ jest.clearAllMocks(); prisma.product.findMany.mockResolvedValue([]); prisma.product.count.mockResolvedValue(25); cities.cityFilterId.mockResolvedValue('local-city'); });
  it('solo ofrece productos activos, con stock, de negocios aprobados de la ciudad que aceptan pedidos', async()=>{
    await service.browse({});
    const args=prisma.product.findMany.mock.calls[0][0];
    expect(args.where).toMatchObject({deletedAt:null,isActive:true,business:{deletedAt:null,status:'VERIFIED',acceptsOrders:true,cityId:'local-city'},OR:[{trackStock:false},{stock:{gt:0}}]});
    expect(args.include.business.select).not.toHaveProperty('userId');
    expect(prisma.product.count.mock.calls[0][0].where).toEqual(args.where);
  });
  it('combina texto, tipo del artículo y precios y pagina con orden estable',async()=>{
    const result=await service.browse({search:'café',kind:'FOOD',minPrice:10,maxPrice:30,sort:'priceAsc',page:2,limit:12});
    expect(prisma.product.findMany.mock.calls[0][0]).toMatchObject({skip:12,take:12,where:{id:{in:['matching-product']},price:{gte:10,lte:30},kind:'FOOD'},orderBy:[{price:'asc'},{id:'asc'}]});
    expect(result.meta).toMatchObject({total:25,totalPages:3,page:2});
  });
  it.each(['FOOD','GOODS','SERVICE'] as const)('filtra %s sin heredar el sector del negocio',async kind=>{
    await service.browse({kind});
    const {where}=prisma.product.findMany.mock.calls[0][0];
    expect(where.kind).toBe(kind);
    expect(where.business).not.toHaveProperty('businessType');
    expect(prisma.product.count.mock.calls[0][0].where.kind).toBe(kind);
  });
  it('exige clasificación al crear, pero permite editar un campo sin reclasificar',async()=>{
    const base={businessId:'b',name:'Artículo',price:10};
    const missing=await validate(plainToInstance(CreateProductDto,base));
    expect(missing.some(e=>e.property==='kind')).toBe(true);
    for(const kind of ['FOOD','GOODS','SERVICE']) expect(await validate(plainToInstance(CreateProductDto,{...base,kind}))).toHaveLength(0);
    expect(await validate(plainToInstance(UpdateProductDto,{price:12}))).toHaveLength(0);
    expect((await validate(plainToInstance(UpdateProductDto,{kind:null}))).some(e=>e.property==='kind')).toBe(true);
    expect((await validate(plainToInstance(UpdateProductDto,{kind:'RETAIL'}))).some(e=>e.property==='kind')).toBe(true);
  });
  it('combina ofertas con clasificación y precios sin incluir artículos sin rebaja',async()=>{
    await service.browse({kind:'GOODS',onSale:true,minPrice:10});
    const {where}=prisma.product.findMany.mock.calls[0][0];
    expect(where).toMatchObject({kind:'GOODS',price:{gte:10},compareAtPrice:{gt:prisma.product.fields.price}});
    expect(prisma.product.count.mock.calls[0][0].where).toEqual(where);
  });
  it('al desactivar ofertas vuelve a incluir artículos con precio normal',async()=>{
    await service.browse({onSale:false});
    expect(prisma.product.findMany.mock.calls[0][0].where).not.toHaveProperty('compareAtPrice');
  });
  it.each([['true',true],['1',true],['false',false],['0',false]])('interpreta onSale=%s como %s',async(value,expected)=>{
    const dto=plainToInstance(ProductBrowseQueryDto,{onSale:value});
    expect(await validate(dto)).toHaveLength(0);
    expect(dto.onSale).toBe(expected);
  });
  it('no omite una ciudad desconocida',async()=>{
    cities.cityFilterId.mockResolvedValue('__unknown_city__'); await service.browse({sort:'priceDesc'});
    expect(prisma.product.findMany.mock.calls[0][0]).toMatchObject({where:{business:{cityId:'__unknown_city__'}},orderBy:[{price:'desc'},{id:'asc'}]});
  });
  it('rechaza el rango de precio invertido',async()=>{await expect(service.browse({minPrice:20,maxPrice:10})).rejects.toThrow();expect(prisma.product.findMany).not.toHaveBeenCalled();});
  it.each([{sort:'unsafe'},{minPrice:-1},{maxPrice:'bad'},{page:0},{kind:'bad'},{type:'RESTAURANT'},{onSale:'bad'}])('valida filtros %j',async input=>{
    expect((await validate(plainToInstance(ProductBrowseQueryDto,input),{whitelist:true,forbidNonWhitelisted:true})).length).toBeGreaterThan(0);
  });
});
