const assert = require('node:assert/strict');
const origin='http://127.0.0.1:4200';
async function request(route,city='venancio-aires'){
 const response=await fetch(origin+'/api'+route,{headers:{'X-City':city},signal:AbortSignal.timeout(15000)});
 return {status:response.status,body:await response.json()};
}
(async()=>{
 const first=await request('/products/storefronts?limit=3');
 assert.equal(first.status,200);assert.equal(first.body.data.length,3);assert.equal(first.body.meta.total,10);
 for(const row of first.body.data){
  assert(row.products.length>0);assert(row.business.acceptsOrders);
  assert(!('userId' in row.business)&&!('verificationDocuments' in row.business));
  assert(row.products.every(p=>p.isActive&&!p.deletedAt));
 }
 const next=await request('/products/storefronts?page=2&limit=3');
 assert(!next.body.data.some(x=>first.body.data.some(y=>x.business.id===y.business.id)));
 const unknown=await request('/products/storefronts?limit=3','pertora-test-unknown-city');
 assert.equal(unknown.body.data.length,0);
 const search=await request('/products/storefronts?search=chimarrao');
 assert(search.body.data.some(x=>x.business.slug==='demo-mate-mel'));
 const restaurant=await request('/products/storefronts?type=RESTAURANT&limit=12');
 assert.equal(restaurant.body.data.length,5);assert(restaurant.body.data.every(x=>x.business.businessType==='RESTAURANT'));
 for(const query of ['limit=0','limit=13','page=-1','type=INVALID','unexpected=1']){
  assert.equal((await request('/products/storefronts?'+query)).status,400,query);
 }
 const pages={};
 for(const route of ['/','/shopping','/offers','/businesses','/businesses?type=RESTAURANT','/businesses/demo-pao-da-praca','/listings/demo_pertora_v1_listing_hatch','/events','/jobs','/coupons','/utilities','/search']){
  const response=await fetch('http://127.0.0.1:4201'+route,{signal:AbortSignal.timeout(45000)});assert.equal(response.status,200,route);await response.text();pages[route]=200;
 }
 console.log(JSON.stringify({ok:true,storefronts:first.body.meta.total,pagination:'OK',cityIsolation:'OK',accentInsensitiveSearch:'OK',restaurantFilter:'OK',invalidQueries:'5 rechazadas',pages},null,2));
})().catch(e=>{console.error(e.message);process.exitCode=1;});
