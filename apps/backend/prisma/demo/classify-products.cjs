/** Clasificación revisada de la colección demo local. Sin --apply solo muestra el plan. */
const { PrismaClient } = require('@prisma/client');
const data = require('./content.json');
const assert = require('node:assert/strict');
const prisma = new PrismaClient({ datasourceUrl: 'postgresql://postgres:postgres@127.0.0.1:5434/venancio_conecta_db?schema=public' });
(async () => {
  const rows = await prisma.product.findMany({ where: { deletedAt: null }, select: { id: true, name: true, kind: true } });
  const planned = rows.filter(x=>x.kind === null && x.id.startsWith(data.namespace+'product_')).map(x=>{
    const key=x.id.slice((data.namespace+'product_').length);
    const kind=data.productKinds[key];
    assert.ok(['FOOD','GOODS','SERVICE'].includes(kind),'Falta clasificación revisada de '+key);
    return { ...x, kind };
  });
  console.table(planned.map(x=>({article:x.name,kind:x.kind})));
  const unknown = rows.filter(x=>!x.kind && !planned.some(y=>y.id===x.id));
  if (unknown.length) console.log('Sin clasificar; requieren revisión manual:',unknown.map(x=>({id:x.id,name:x.name})));
  if (!process.argv.includes('--apply')) { console.log('Plan; no se escribió nada.'); return; }
  const changes = await prisma.$transaction(planned.map(x=>prisma.product.updateMany({where:{id:x.id,kind:null,deletedAt:null},data:{kind:x.kind}})));
  console.log('Artículos clasificados:',changes.reduce((sum,x)=>sum+x.count,0));
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>prisma.$disconnect());
