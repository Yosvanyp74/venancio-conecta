import { PrismaClient, UserRole, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient({ log: ['error'] });

async function main() {
  console.log('🌱 Seeding database...');

  // Crear usuario admin
  const adminPassword = await bcrypt.hash('admin123456', 10);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@venancioconecta.com' },
    update: {},
    create: {
      email: 'admin@venancioconecta.com',
      password: adminPassword,
      firstName: 'Admin',
      lastName: 'Venancio',
      role: UserRole.ADMIN,
      status: UserStatus.ACTIVE,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      phoneVerified: true,
      phone: '+5500000000000',
    },
  });
  console.log(`✅ Admin user created: ${admin.email}`);

  // Crear usuario moderador
  const modPassword = await bcrypt.hash('moderator123456', 10);
  const moderator = await prisma.user.upsert({
    where: { email: 'moderador@venancioconecta.com' },
    update: {},
    create: {
      email: 'moderador@venancioconecta.com',
      password: modPassword,
      firstName: 'Moderador',
      lastName: 'Venancio',
      role: UserRole.MODERATOR,
      status: UserStatus.ACTIVE,
      emailVerified: true,
      emailVerifiedAt: new Date(),
    },
  });
  console.log(`✅ Moderator user created: ${moderator.email}`);

  // Crear usuario de prueba
  const userPassword = await bcrypt.hash('user123456', 10);
  const user = await prisma.user.upsert({
    where: { email: 'usuario@venancioconecta.com' },
    update: {},
    create: {
      email: 'usuario@venancioconecta.com',
      password: userPassword,
      firstName: 'Usuario',
      lastName: 'Prueba',
      role: UserRole.USER,
      status: UserStatus.ACTIVE,
      emailVerified: true,
      emailVerifiedAt: new Date(),
      phoneVerified: true,
      phone: '+5500000000001',
      city: 'Venancio Aires',
      state: 'RS',
    },
  });
  console.log(`✅ Test user created: ${user.email}`);

  // Crear categorías principales
  const categories = [
    {
      nameEs: 'Vehiculos',
      namePt: 'Veículos',
      slug: 'vehiculos',
      icon: 'car',
      color: '#3B82F6',
      order: 1,
    },
    {
      nameEs: 'Inmuebles',
      namePt: 'Imóveis',
      slug: 'inmuebles',
      icon: 'home',
      color: '#10B981',
      order: 2,
    },
    {
      nameEs: 'Electronica',
      namePt: 'Eletrônica',
      slug: 'electronica',
      icon: 'phone-portrait-outline',
      color: '#8B5CF6',
      order: 3,
    },
    {
      nameEs: 'Hogar y Muebles',
      namePt: 'Casa e Móveis',
      slug: 'hogar-muebles',
      icon: 'bed-outline',
      color: '#F59E0B',
      order: 4,
    },
    {
      nameEs: 'Ropa y Accesorios',
      namePt: 'Roupas e Acessórios',
      slug: 'ropa-accesorios',
      icon: 'shirt',
      color: '#EC4899',
      order: 5,
    },
    {
      nameEs: 'Servicios',
      namePt: 'Serviços',
      slug: 'servicios',
      icon: 'construct-outline',
      color: '#14B8A6',
      order: 6,
    },
    {
      nameEs: 'Empleos',
      namePt: 'Empregos',
      slug: 'empleos',
      icon: 'briefcase',
      color: '#6366F1',
      order: 7,
    },
    {
      nameEs: 'Mascotas',
      namePt: 'Animais',
      slug: 'mascotas',
      icon: 'paw-outline',
      color: '#F97316',
      order: 8,
    },
    {
      nameEs: 'Deportes',
      namePt: 'Esportes',
      slug: 'deportes',
      icon: 'barbell-outline',
      color: '#EF4444',
      order: 9,
    },
    {
      nameEs: 'Otros',
      namePt: 'Outros',
      slug: 'otros',
      icon: 'ellipsis-horizontal-outline',
      color: '#6B7280',
      order: 10,
    },
  ];

  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        nameEs: cat.nameEs,
        namePt: cat.namePt,
        icon: cat.icon,
        color: cat.color,
        order: cat.order,
        level: 0,
        isActive: true,
        isVisible: true,
      },
      create: {
        nameEs: cat.nameEs,
        namePt: cat.namePt,
        slug: cat.slug,
        icon: cat.icon,
        color: cat.color,
        order: cat.order,
        level: 0,
        isActive: true,
        isVisible: true,
      },
    });
  }
  console.log(`✅ ${categories.length} categories created`);

  // Subcategorías de Vehículos
  const vehiculosCat = await prisma.category.findUnique({
    where: { slug: 'vehiculos' },
  });
  if (vehiculosCat) {
    const subCats = [
      {
        nameEs: 'Autos',
        namePt: 'Carros',
        slug: 'autos',
        order: 1,
      },
      {
        nameEs: 'Motos',
        namePt: 'Motos',
        slug: 'motos',
        order: 2,
      },
      {
        nameEs: 'Camiones',
        namePt: 'Caminhões',
        slug: 'camiones',
        order: 3,
      },
      {
        nameEs: 'Repuestos',
        namePt: 'Peças',
        slug: 'repuestos-vehiculos',
        order: 4,
      },
    ];
    for (const sub of subCats) {
      await prisma.category.upsert({
        where: { slug: sub.slug },
        update: {
          nameEs: sub.nameEs,
          namePt: sub.namePt,
          parentId: vehiculosCat.id,
          level: 1,
          order: sub.order,
          isActive: true,
          isVisible: true,
        },
        create: {
          nameEs: sub.nameEs,
          namePt: sub.namePt,
          slug: sub.slug,
          parentId: vehiculosCat.id,
          level: 1,
          order: sub.order,
          isActive: true,
          isVisible: true,
        },
      });
    }
    console.log(`✅ Subcategories for Vehículos created`);
  }

  // Subcategorías de Electrónica
  const electronicaCat = await prisma.category.findUnique({
    where: { slug: 'electronica' },
  });
  if (electronicaCat) {
    const subCats = [
      {
        nameEs: 'Celulares',
        namePt: 'Celulares',
        slug: 'celulares',
        order: 1,
      },
      {
        nameEs: 'Computadoras',
        namePt: 'Computadores',
        slug: 'computadoras',
        order: 2,
      },
      {
        nameEs: 'Consolas y Videojuegos',
        namePt: 'Consoles e Videogames',
        slug: 'consolas-videojuegos',
        order: 3,
      },
      {
        nameEs: 'Audio y Video',
        namePt: 'Áudio e Vídeo',
        slug: 'audio-video',
        order: 4,
      },
      {
        nameEs: 'Accesorios Electronicos',
        namePt: 'Acessórios Eletrônicos',
        slug: 'accesorios-electronicos',
        order: 5,
      },
    ];
    for (const sub of subCats) {
      await prisma.category.upsert({
        where: { slug: sub.slug },
        update: {
          nameEs: sub.nameEs,
          namePt: sub.namePt,
          parentId: electronicaCat.id,
          level: 1,
          order: sub.order,
          isActive: true,
          isVisible: true,
        },
        create: {
          nameEs: sub.nameEs,
          namePt: sub.namePt,
          slug: sub.slug,
          parentId: electronicaCat.id,
          level: 1,
          order: sub.order,
          isActive: true,
          isVisible: true,
        },
      });
    }
    console.log(`✅ Subcategories for Electrónica created`);
  }

  // Subcategorías de Servicios
  const serviciosCat = await prisma.category.findUnique({
    where: { slug: 'servicios' },
  });
  if (serviciosCat) {
    const subCats = [
      {
        nameEs: 'Plomeria',
        namePt: 'Hidráulica',
        slug: 'plomeria',
        order: 1,
      },
      {
        nameEs: 'Electricidad',
        namePt: 'Eletricidade',
        slug: 'electricidad',
        order: 2,
      },
      {
        nameEs: 'Limpieza',
        namePt: 'Limpeza',
        slug: 'limpieza',
        order: 3,
      },
      {
        nameEs: 'Reparaciones',
        namePt: 'Reparos',
        slug: 'reparaciones',
        order: 4,
      },
      {
        nameEs: 'Clases y Tutorias',
        namePt: 'Aulas e Tutorias',
        slug: 'clases-tutorias',
        order: 5,
      },
      {
        nameEs: 'Diseno y Tecnologia',
        namePt: 'Design e Tecnologia',
        slug: 'diseno-tecnologia',
        order: 6,
      },
    ];
    for (const sub of subCats) {
      await prisma.category.upsert({
        where: { slug: sub.slug },
        update: {
          nameEs: sub.nameEs,
          namePt: sub.namePt,
          parentId: serviciosCat.id,
          level: 1,
          order: sub.order,
          isActive: true,
          isVisible: true,
        },
        create: {
          nameEs: sub.nameEs,
          namePt: sub.namePt,
          slug: sub.slug,
          parentId: serviciosCat.id,
          level: 1,
          order: sub.order,
          isActive: true,
          isVisible: true,
        },
      });
    }
    console.log(`✅ Subcategories for Servicios created`);
  }

  console.log('🎉 Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
