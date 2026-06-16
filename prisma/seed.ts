import { PrismaClient } from '../src/generated/prisma/client.ts';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

const url = process.env.DATABASE_URL || 'file:./dev.db';
const adapter = new PrismaBetterSqlite3({ url });
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding sports categories...');
  
  // Upsert categories to prevent duplicates
  const football = await prisma.category.upsert({
    where: { slug: 'football' },
    update: {},
    create: { name: 'Football', slug: 'football' }
  });

  const cricket = await prisma.category.upsert({
    where: { slug: 'cricket' },
    update: {},
    create: { name: 'Cricket', slug: 'cricket' }
  });

  const basketball = await prisma.category.upsert({
    where: { slug: 'basketball' },
    update: {},
    create: { name: 'Basketball', slug: 'basketball' }
  });

  console.log('Categories seeded:', { football, cricket, basketball });

  // Clear existing matches to avoid seed clutter
  await prisma.match.deleteMany({});

  console.log('Seeding matches...');

  // Create matches
  await prisma.match.createMany({
    data: [
      {
        title: 'UEFA Champions League: Real Madrid vs Bayern Munich',
        streamUrl: 'https://test-streams.mux.dev/x36xhg/playlist.m3u8',
        thumbnail: 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=800',
        status: 'live',
        categoryId: football.id
      },
      {
        title: 'IPL T20 Cricket: Mumbai Indians vs Chennai Super Kings',
        streamUrl: 'https://test-streams.mux.dev/x36xhg/playlist.m3u8',
        thumbnail: 'https://images.unsplash.com/photo-1531415080290-bc98545ab3ef?q=80&w=800',
        status: 'live',
        categoryId: cricket.id
      },
      {
        title: 'NBA Finals: Los Angeles Lakers vs Boston Celtics',
        streamUrl: 'https://test-streams.mux.dev/x36xhg/playlist.m3u8',
        thumbnail: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?q=80&w=800',
        status: 'upcoming',
        categoryId: basketball.id
      }
    ]
  });

  console.log('Matches seeded successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
