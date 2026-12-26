/** Verificación de lectura: colección visible y archivos servidos por la API local. */
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs/promises');
const sharp = require('sharp');
const content = require('./content.json');
const NS = content.namespace;
const api = 'http://127.0.0.1:4200/api';
const server = 'http://127.0.0.1:4200';

async function get(route) {
  const response = await fetch(api + route, { headers: { 'X-City': content.citySlug }, signal: AbortSignal.timeout(20000) });
  assert.equal(response.status, 200, route + ': HTTP ' + response.status);
  return response.json();
}
const ours = rows => rows.filter(x => x.id.startsWith(NS));

async function main() {
  const report = { api: {}, files: {}, web: {} };
  const businesses = ours((await get('/businesses?status=VERIFIED&limit=100')).data);
  assert.equal(businesses.length, content.businesses.length);
  assert(businesses.every(x => x.logo && x.coverImage && x.openStatus !== null));
  report.api.businesses = businesses.length;

  const restaurants = ours((await get('/businesses?type=RESTAURANT&status=VERIFIED&limit=100')).data);
  assert.equal(restaurants.length, 5);
  report.api.restaurants = restaurants.length;

  const open = ours((await get('/businesses?status=VERIFIED&openNow=true&limit=100')).data);
  assert(open.some(x => x.id === NS + 'business_brasa-vila'));
  assert(open.every(x => x.openStatus.isOpen));
  report.api.openNow = open.length;

  const listings = ours((await get('/listings?limit=100')).data);
  assert.equal(listings.length, content.listings.length);
  assert(listings.every(x => x.images[0]?.url && x.images[0]?.thumbnail));
  report.api.listingsWithPhotos = listings.length;

  const offers = ours((await get('/products?onSale=true&limit=100')).data);
  assert.equal(offers.length, 13);
  assert(offers.every(x => Number(x.compareAtPrice) > Number(x.price) && (!x.trackStock || x.stock > 0)));
  report.api.offers = offers.length;

  const events = ours((await get('/events?upcoming=true&limit=100')).data);
  assert.equal(events.length, content.events.length);
  assert(events.every(x => new Date(x.startDate) > new Date() && x.coverImage));
  report.api.upcomingEvents = events.length;

  const jobs = ours((await get('/jobs?limit=100')).data);
  assert.equal(jobs.length, content.jobs.length);
  report.api.jobs = jobs.length;
  report.api.dailyJobs = jobs.filter(x => x.type === 'DAILY').length;

  const coupons = ours((await get('/coupons?active=true&limit=100')).data);
  assert.equal(coupons.length, content.coupons.length);
  report.api.activeCoupons = coupons.length;

  const search = await get('/search?q=cuca');
  assert(search.results?.products?.data?.some(x => x.id.startsWith(NS)), 'La búsqueda debe encontrar los productos nuevos');
  report.api.search = 'cuca: productos encontrados';

  const seo = await get('/seo/page/business/demo-pao-da-praca');
  assert.equal(seo.title, 'Pão da Praça');
  assert(seo.imagePath);
  const preview = await fetch(server + '/api' + seo.imagePath, { signal: AbortSignal.timeout(20000) });
  assert.equal(preview.status, 200);
  const jpeg = await sharp(Buffer.from(await preview.arrayBuffer())).metadata();
  assert.equal(jpeg.format, 'jpeg');
  assert.equal(jpeg.width, 1200);
  assert.equal(jpeg.height, 630);
  report.api.socialPreview = 'JPEG 1200×630';

  const catalog = (await get('/products?businessId=' + NS + 'business_pao-da-praca&limit=100')).data;
  assert.equal(catalog.length, 3);
  report.api.bakeryCatalog = catalog.length;

  const manifest = JSON.parse(await fs.readFile(path.resolve(__dirname,'../../uploads/demo/image-manifest.json'),'utf8'));
  const files = [
    ...manifest.images.flatMap(x => [x.path, x.path.replace('.webp','-thumb.webp')]),
    ...content.businesses.map(x => '/uploads/demo/logo-'+x.key+'.webp'),
    ...content.people.map(x => '/uploads/demo/avatar-'+x.key+'.webp')
  ];
  let next = 0;
  async function worker() {
    while (next < files.length) {
      const file = files[next++];
      const response = await fetch(server + file, {method:'HEAD', signal:AbortSignal.timeout(15000)});
      assert.equal(response.status,200,file);
      assert(response.headers.get('content-type')?.includes('image/webp'),file);
      assert(Number(response.headers.get('content-length'))>0,file);
    }
  }
  await Promise.all(Array.from({length:6},worker));
  report.files = {ok:files.length,missing:0,format:'WebP'};

  for (const route of ['/','/businesses','/listings','/events','/jobs','/coupons','/businesses/demo-pao-da-praca']) {
    const response = await fetch('http://127.0.0.1:4201'+route,{signal:AbortSignal.timeout(45000)});
    assert.equal(response.status,200,'Web '+route);
    // Respuesta HTTP verificada; no equivale a inspección visual del navegador.
    await response.text();
    report.web[route]=response.status;
  }
  report.visualInspection = 'Pendiente: el Mac está bloqueado';
  console.log(JSON.stringify(report,null,2));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
