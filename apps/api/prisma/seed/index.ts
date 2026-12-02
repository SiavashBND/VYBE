import { PrismaClient } from '@prisma/client';
import { seedBase } from './base';
import { seedDemo } from './demo';

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    await seedBase(prisma);
    const demo = process.env.SEED_DEMO === 'true';
    if (demo) {
      if (process.env.NODE_ENV === 'production')
        throw new Error('Refusing to seed demo data in production');
      await seedDemo(prisma);
    }
    console.log(JSON.stringify({ msg: 'seed complete', demo }));
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
