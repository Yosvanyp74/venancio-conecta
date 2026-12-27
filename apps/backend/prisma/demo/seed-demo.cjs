/**
 * Colección visual de demostración para la base LOCAL de Pertora.
 * Solo escribe IDs demo_pertora_v1_. Nunca ejecuta el seed general ni migraciones.
 * node prisma/demo/seed-demo.cjs --plan | --prepare-images archivo.json | --apply | --verify
 */
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const sharp = require('sharp');

const root = path.resolve(__dirname, '../..');
const data = require('./content.json');
const NS = data.namespace;
assert.equal(NS, 'demo_pertora_v1_');
const localUrl = 'postgresql://postgres:postgres@127.0.0.1:5434/venancio_conecta_db?schema=public';
const prisma = new PrismaClient({ datasourceUrl: localUrl, log: ['error'] });
const dir = path.join(root, 'uploads/demo');
const now = new Date();
const day = (days, hour = 12) => new Date(new Date(now.getTime() + days * 86400000).toISOString().slice(0, 10) + 'T' + String(hour).padStart(2, '0') + ':00:00-03:00');
const id = (kind, key) => NS + kind + '_' + key;
const url = (key) => '/uploads/demo/' + key + '.webp';
const note = (text) => text + '\n\n' + data.notice;
const prefix = { startsWith: NS };
const counts = () => Object.fromEntries(['people','businesses','products','listings','events','jobs','coupons'].map(k => [k, data[k].length]));
const imageKeys = [...new Set([...data.businesses.map(x => x.photo), ...data.products.map(x => x[7]), ...data.listings.map(x => x.photo), ...data.events.map(x => x.photo), ...data.coupons.map(x => x.photo)])];
const businessKeys = new Set(data.businesses.map(x => x.key));
const personKeys = new Set(data.people.map(x => x.key));

function validateContent(categories) {
  const categorySlugs = new Set(categories.map(x => x.slug));
  for (const kind of ['people','businesses','listings','events','jobs','coupons']) {
    assert.equal(new Set(data[kind].map(x => x.key)).size, data[kind].length, 'Claves duplicadas en ' + kind);
  }
  assert.equal(new Set(data.products.map(x => x[0])).size, data.products.length);
  for (const x of [...data.businesses, ...data.listings]) assert(categorySlugs.has(x.category), 'Falta categoría ' + x.category);
  for (const x of [...data.events, ...data.coupons, ...data.jobs.filter(x => x.business)]) assert(businessKeys.has(x.business), 'Negocio desconocido');
  for (const x of [...data.listings, ...data.jobs.filter(x => x.person)]) assert(personKeys.has(x.person), 'Persona desconocida');
  for (const x of data.products) {
    assert.ok(['FOOD','GOODS','SERVICE'].includes(data.productKinds[x[0]]), 'Falta clasificación de '+x[0]);
    assert(businessKeys.has(x[1]));
    assert(x[5] > 0 && (!x[6] || x[6] > x[5]), 'Precio o descuento inválido: ' + x[0]);
  }
}

function logoSvg(initials, tag, index) {
  const palettes = [['#19683F','#FAF7F0','#EAA04C'],['#8F4E15','#FEF6EA','#19683F'],['#3F4B44','#FAF7F0','#E08A2E']];
  const [ink,bg,accent] = palettes[index % palettes.length];
  return '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">' +
    '<rect width="512" height="512" rx="80" fill="' + bg + '"/>' +
    '<circle cx="256" cy="224" r="150" fill="none" stroke="' + ink + '" stroke-width="3"/>' +
    '<path d="M235 100Q255 65 285 84Q263 108 235 100" fill="' + accent + '"/>' +
    '<text x="256" y="259" font-family="Georgia,serif" font-size="108" text-anchor="middle" fill="' + ink + '">' + initials + '</text>' +
    '<text x="256" y="416" font-family="sans-serif" font-size="22" letter-spacing="2" text-anchor="middle" fill="' + ink + '">' + tag.replace(/&/g,'&amp;') + '</text></svg>';
}

async function prepareImages(sourceFile) {
  require('ts-node/register/transpile-only');
  const { optimizeImage } = require('../../src/modules/uploads/image-optimizer');
  const sources = JSON.parse(await fs.readFile(sourceFile, 'utf8'));
  await fs.mkdir(dir, { recursive: true });
  const report = [];
  for (const key of imageKeys) {
    assert(typeof sources[key] === 'string', 'Falta el original de ' + key);
    const original = await fs.readFile(sources[key]);
    const { image, thumbnail } = await optimizeImage(original, true);
    await fs.writeFile(path.join(dir, key + '.webp'), image, { flag: 'wx' });
    await fs.writeFile(path.join(dir, key + '-thumb.webp'), thumbnail, { flag: 'wx' });
    const meta = await sharp(image).metadata();
    report.push({ key, source: sources[key], path: url(key), width: meta.width, height: meta.height, bytes: image.length, thumbnailBytes: thumbnail.length });
  }
  for (const [index, x] of data.businesses.entries()) {
    const svg = Buffer.from(logoSvg(x.initials, x.tag, index));
    const { image } = await optimizeImage(svg);
    await fs.writeFile(path.join(dir, 'logo-' + x.key + '.webp'), image, { flag: 'wx' });
  }
  for (const [index, x] of data.people.entries()) {
    const svg = Buffer.from(logoSvg(x.initials, 'PERFIL DEMO', index));
    const { image } = await optimizeImage(svg);
    await fs.writeFile(path.join(dir, 'avatar-' + x.key + '.webp'), image, { flag: 'wx' });
  }
  await fs.writeFile(path.join(dir, 'image-manifest.json'), JSON.stringify({ generatedAt: now.toISOString(), provider: 'built-in image_gen', images: report }, null, 2), { flag: 'wx' });
  console.log(JSON.stringify({ photos: report.length, logos: data.businesses.length, avatars: data.people.length, photoBytes: report.reduce((n,x) => n + x.bytes,0), directory: dir }, null, 2));
}

async function checkAssets() {
  for (const key of imageKeys) {
    const full = await sharp(path.join(dir, key + '.webp')).metadata();
    const thumb = await sharp(path.join(dir, key + '-thumb.webp')).metadata();
    assert.equal(full.format, 'webp');
    assert(Math.max(full.width, full.height) <= 1600);
    assert(Math.max(thumb.width, thumb.height) <= 480);
  }
  for (const x of data.businesses) await fs.access(path.join(dir, 'logo-' + x.key + '.webp'));
  for (const x of data.people) await fs.access(path.join(dir, 'avatar-' + x.key + '.webp'));
}

async function verify() {
  await checkAssets();
  const [businesses, products, listings, events, jobs, coupons, people, rsvps] = await Promise.all([
    prisma.business.findMany({where:{id:prefix},include:{categories:true}}),
    prisma.product.findMany({where:{id:prefix}}),
    prisma.listing.findMany({where:{id:prefix},include:{images:true}}),
    prisma.event.findMany({where:{id:prefix}}),
    prisma.job.findMany({where:{id:prefix}}),
    prisma.coupon.findMany({where:{id:prefix}}),
    prisma.user.findMany({where:{id:prefix},select:{id:true,role:true,notificationsEnabled:true,emailNotifications:true,pushNotifications:true}}),
    prisma.eventRsvp.count({where:{id:prefix}})
  ]);
  assert.equal(businesses.length,data.businesses.length);
  assert.equal(products.length,data.products.length);
  assert.equal(listings.length,data.listings.length);
  assert.equal(events.length,data.events.length);
  assert.equal(jobs.length,data.jobs.length);
  assert.equal(coupons.length,data.coupons.length);
  assert.equal(people.length,data.people.length);
  for (const x of businesses) assert(x.logo && x.coverImage && x.status === 'VERIFIED' && x.categories.length);
  for (const x of products) assert(x.images.length && x.description.includes(data.notice));
  for (const x of listings) assert(x.images.length && x.images.every(i => i.thumbnail) && x.expiresAt > now && x.description.includes(data.notice));
  for (const x of events) assert(x.startDate > now && x.endDate > x.startDate && x.coverImage && x.description.includes(data.notice));
  for (const x of jobs) assert(x.expiresAt > now && x.description.includes(data.notice));
  for (const x of coupons) assert(x.startDate <= now && x.endDate > now && x.description.includes(data.notice));
  for (const x of people) assert(x.role === 'USER' && !x.notificationsEnabled && !x.emailNotifications && !x.pushNotifications);
  const report = {ok:true,namespace:NS,...counts(),photos:imageKeys.length,rsvps,onSale:products.filter(x=>x.compareAtPrice && Number(x.compareAtPrice)>Number(x.price) && (!x.trackStock || x.stock>0)).length,soldOut:products.filter(x=>x.trackStock && !x.stock).length,expired:0};
  console.log(JSON.stringify(report,null,2));
  return report;
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--prepare-images') {
    assert.equal(args.length,2,'Indica el JSON con los originales generados');
    return prepareImages(path.resolve(args[1]));
  }
  assert(args.length <= 1 && ['--plan','--apply','--verify',undefined].includes(args[0]), 'Argumento desconocido');
  if (args[0] === '--verify') return verify();
  const city = await prisma.city.findUnique({where:{slug:data.citySlug}});
  assert(city && city.isActive && city.hasMarketplace,'La ciudad local no está preparada');
  const merchant = await prisma.user.findUnique({where:{email:'comercio@venancioconecta.com'},select:{id:true,deletedAt:true}});
  assert(merchant && !merchant.deletedAt,'No existe el comerciante local del seed. No se creará ni modificará una cuenta real.');
  const categories = await prisma.category.findMany({select:{id:true,slug:true,parentId:true}});
  validateContent(categories);
  require('ts-node/register/transpile-only');
  const { fieldsOf, cleanAttributes } = require('../../src/modules/listings/listing-fields');
  const category = new Map(categories.map(x => [x.slug,x]));
  const listingAttributes = new Map(data.listings.map(x => [x.key,cleanAttributes(fieldsOf(category.get(x.category),categories),x.attributes)]));
  const plan = {mode:args[0] === '--apply' ? 'APPLY' : 'DRY RUN',database:'127.0.0.1:5434/venancio_conecta_db',city:city.name,namespace:NS,...counts(),photos:imageKeys.length,usesExistingMerchant:true,preservesExistingRecords:true,noMigrations:true,noExternalNotifications:true,noUtilityDataInvented:true};
  console.log(JSON.stringify(plan,null,2));
  if (args[0] === '--plan') return;
  await checkAssets();
  if (args[0] !== '--apply') return console.log('Imágenes y contenido listos. Sin cambios en la base; usa --apply para cargar.');
  // Copia local del contenido de esta colección, antes de tocarlo. No incluye otras cuentas.
  const snapshot = {at:now.toISOString(),namespace:NS,rows:{}};
  for (const model of ['user','business','product','listing','listingImage','businessImage','event','eventRsvp','job','coupon']) {
    snapshot.rows[model] = await prisma[model].findMany({where:{id:prefix}});
  }
  snapshot.rows.businessCategory = await prisma.businessCategory.findMany({where:{businessId:prefix}});
  const backups = path.join(dir,'backups');
  await fs.mkdir(backups,{recursive:true});
  const backup = path.join(backups,'before-' + now.toISOString().replace(/[:.]/g,'-') + '.json');
  await fs.writeFile(backup,JSON.stringify(snapshot,null,2),{flag:'wx',mode:0o600});
  const randomPassword = await bcrypt.hash(crypto.randomBytes(48).toString('hex'),12);
  await prisma.$transaction(async tx => {
    for (const [index,x] of data.people.entries()) {
      const base = {firstName:x.firstName,lastName:x.lastName,avatar:url('avatar-'+x.key),bio:note(x.bio),role:'USER',status:'ACTIVE',city:city.name,state:city.state,cityId:city.id,language:'pt',emailVerified:true,emailVerifiedAt:now,notificationsEnabled:false,emailNotifications:false,pushNotifications:false};
      await tx.user.upsert({where:{id:id('person',x.key)},update:base,create:{id:id('person',x.key),email:x.key+'.demo@pertora.invalid',password:randomPassword,...base}});
    }
    for (const [index,x] of data.businesses.entries()) {
      const openingHours = Object.fromEntries(['monday','tuesday','wednesday','thursday','friday','saturday','sunday'].map(d => [d,{open:x.hours[0],close:x.hours[1],closed:false}]));
      const base = {userId:merchant.id,cityId:city.id,name:x.name,slug:'demo-'+x.key,description:note(x.description),businessType:x.type,logo:url('logo-'+x.key),coverImage:url(x.photo),phone:'',whatsapp:null,email:null,website:null,address:'Endereço demonstrativo · Centro',city:city.name,state:city.state,latitude:city.latitude ?? -29.6064,longitude:city.longitude ?? -52.1936,status:'VERIFIED',verifiedAt:now,acceptsOrders:true,hasDelivery:x.delivery,hasPickup:true,deliveryFee:x.fee,minOrderValue:x.min,preparationMinutes:x.prep,openingHours,plan:'FREE',isFeatured:false};
      const businessId=id('business',x.key);
      await tx.business.upsert({where:{id:businessId},update:base,create:{id:businessId,...base,createdAt:new Date(now.getTime()-index*60000)}});
      await tx.businessCategory.upsert({where:{businessId_categoryId:{businessId,categoryId:category.get(x.category).id}},update:{isPrimary:true},create:{businessId,categoryId:category.get(x.category).id,isPrimary:true}});
      const imageId=id('businessimage',x.key);
      await tx.businessImage.upsert({where:{id:imageId},update:{url:url(x.photo)},create:{id:imageId,businessId,url:url(x.photo),order:0,caption:'Imagem demonstrativa gerada por IA'}});
    }
    for (const [index,x] of data.products.entries()) {
      const [key,business,name,description,section,price,compareAtPrice,photo,unit,stock,trackStock]=x;
      const base={kind:data.productKinds[key],businessId:id('business',business),name,description:note(description),section,price,compareAtPrice,images:[url(photo)],unit,stock,trackStock,isActive:true,isFeatured:false,sku:'DEMO-'+key.toUpperCase(),order:index};
      await tx.product.upsert({where:{id:id('product',key)},update:base,create:{id:id('product',key),...base}});
    }
    for (const [index,x] of data.listings.entries()) {
      const base={title:x.title,description:note(x.description),categoryId:category.get(x.category).id,type:x.type,price:x.price,originalPrice:x.originalPrice ?? null,currency:'BRL',userId:id('person',x.person),cityId:city.id,city:city.name,state:city.state,location:'Localização demonstrativa · Venâncio Aires',status:'ACTIVE',publishedAt:now,expiresAt:day(90),condition:x.condition ?? null,isNegotiable:x.negotiable ?? true,attributes:listingAttributes.get(x.key),isFeatured:false};
      const listingId=id('listing',x.key);
      await tx.listing.upsert({where:{id:listingId},update:base,create:{id:listingId,...base,createdAt:new Date(now.getTime()-index*120000)}});
      const meta=await sharp(path.join(dir,x.photo+'.webp')).metadata();
      const imageBase={listingId,url:url(x.photo),thumbnail:url(x.photo+'-thumb'),order:0,caption:'Imagem demonstrativa gerada por IA',width:meta.width,height:meta.height};
      await tx.listingImage.upsert({where:{id:id('listingimage',x.key)},update:imageBase,create:{id:id('listingimage',x.key),...imageBase}});
    }
    for (const x of data.events) {
      const startDate=day(x.days,x.hour);
      const base={businessId:id('business',x.business),cityId:city.id,title:x.title,description:note(x.description),type:'BUSINESS',coverImage:url(x.photo),images:[url(x.photo)],location:'Espaço demonstrativo · '+data.businesses.find(b=>b.key===x.business).name,address:'Endereço fictício · Venâncio Aires',startDate,endDate:new Date(startDate.getTime()+x.duration*3600000),timezone:city.timezone,isFree:x.free,price:x.price ?? null,maxAttendees:x.capacity,status:'PUBLISHED'};
      await tx.event.upsert({where:{id:id('event',x.key)},update:base,create:{id:id('event',x.key),...base}});
    }
    for (const [index,x] of data.jobs.entries()) {
      const daily=x.type==='DAILY';
      const base={title:x.title,description:note(x.description),type:x.type,businessId:x.business ? id('business',x.business) : null,userId:x.person ? id('person',x.person) : null,cityId:city.id,location:x.remote?'Remoto · demonstração':'Local de demonstração · Venâncio Aires',isRemote:x.remote ?? false,salaryMin:x.min,salaryMax:x.max,salaryPeriod:daily?'day':x.period ?? 'month',showSalary:true,requirements:x.requirements,responsibilities:x.responsibilities,benefits:x.benefits,status:'ACTIVE',positions:x.positions ?? 1,startDate:daily?day(x.days):null,endDate:daily?day(x.days):null,includesMeals:x.meals ?? false,includesTransport:false,publishedAt:now,expiresAt:daily?new Date(day(x.days+1,0).getTime()-1):day(60)};
      await tx.job.upsert({where:{id:id('job',x.key)},update:base,create:{id:id('job',x.key),...base,createdAt:new Date(now.getTime()-index*60000)}});
    }
    for (const x of data.coupons) {
      const base={businessId:id('business',x.business),title:x.title,description:note(x.description),code:x.code,type:x.type,discountValue:x.value,maxDiscount:x.max ?? null,minPurchase:x.min,image:url(x.photo),maxUsage:100,maxUsagePerUser:1,startDate:day(-1,0),endDate:day(60,23),status:'ACTIVE',terms:'Exclusivo para testes locais. Uma utilização por perfil de demonstração; não cumulativo. '+data.notice};
      await tx.coupon.upsert({where:{id:id('coupon',x.key)},update:base,create:{id:id('coupon',x.key),...base}});
    }
    for (const [index,event] of data.events.entries()) {
      // Participantes demonstrativos reais na relação; a API calcula o total a partir dela.
      for (const person of data.people.slice(0,index%4)) {
        const rsvpId=id('rsvp',event.key+'_'+person.key);
        const base={eventId:id('event',event.key),userId:id('person',person.key),status:'GOING',attendees:1};
        await tx.eventRsvp.upsert({where:{id:rsvpId},update:base,create:{id:rsvpId,...base}});
      }
    }
    for (const x of data.people) {
      const userId=id('person',x.key);
      await tx.user.update({where:{id:userId},data:{totalListings:await tx.listing.count({where:{userId,deletedAt:null,status:'ACTIVE'}})}});
    }
  },{maxWait:10000,timeout:60000});
  console.log('Carga concluída. Cópia anterior da coleção: '+backup);
  const result=await verify();
  await fs.writeFile(path.join(dir,'last-load.json'),JSON.stringify({at:now.toISOString(),backup,...result},null,2));
}

main().catch(error=>{console.error(error instanceof Error ? error.message : String(error));process.exitCode=1;}).finally(()=>prisma.$disconnect());
