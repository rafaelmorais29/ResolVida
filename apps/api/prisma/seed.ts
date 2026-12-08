import { PrismaClient } from '@prisma/client';
import { seedDemo } from '../src/demo/demo.seed';

const prisma = new PrismaClient();

async function main() {
  const result = await seedDemo(prisma);
  console.log('Seed concluído.');
  console.log(`  usuário demo: ${result.userId}`);
  console.log(`  workspace:    ${result.workspaceId}`);
  console.log('  login:        demo@resolvida.app');
}

main()
  .catch((error) => {
    console.error('Falha ao semear o banco:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
