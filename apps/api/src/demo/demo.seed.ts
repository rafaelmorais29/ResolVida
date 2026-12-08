import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../common/password';

export interface DemoSeedResult {
  userId: string;
  workspaceId: string;
}

const DEMO_EMAIL = 'demo@resolvida.app';
const DEMO_PASSWORD = 'resolvida-demo';

const dateAt = (base: Date, offsetDays: number, hour = 9, minute = 0) => {
  const value = new Date(base);
  value.setDate(value.getDate() + offsetDays);
  value.setHours(hour, minute, 0, 0);
  return value;
};

const dateOnly = (base: Date, offsetDays: number) => {
  const value = dateAt(base, offsetDays, 12);
  value.setHours(0, 0, 0, 0);
  return value;
};

/**
 * Semeia a conta de demonstração. Idempotente: se o usuário demo já existe,
 * preserva qualquer alteração feita pelo visitante.
 */
export async function seedDemo(prisma: PrismaClient): Promise<DemoSeedResult> {
  const existing = await prisma.user.findUnique({
    where: { email: DEMO_EMAIL },
    include: { memberships: { orderBy: { createdAt: 'asc' } } },
  });
  const existingMembership = existing?.memberships[0];
  if (existing && existingMembership) {
    if (!existing.passwordHash) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { passwordHash: await hashPassword(DEMO_PASSWORD) },
      });
    }
    return { userId: existing.id, workspaceId: existingMembership.workspaceId };
  }

  const now = new Date();
  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: DEMO_EMAIL,
        name: 'João Silva',
        passwordHash,
        timezone: 'America/Sao_Paulo',
        locale: 'pt-BR',
        lastLoginAt: now,
        accounts: {
          create: { provider: 'DEMO', providerAccountId: `demo-${Date.now()}` },
        },
      },
    });
    const workspace = await tx.workspace.create({
      data: {
        name: 'Vida de João',
        slug: 'demo-joao',
        plan: 'ELITE',
        ownerId: user.id,
        timezone: 'America/Sao_Paulo',
        currency: 'BRL',
        locale: 'pt-BR',
        trialEndsAt: dateAt(now, 30),
        members: { create: { userId: user.id, role: 'OWNER' } },
        lifeProfile: {
          create: {
            headline: 'Construindo liberdade com intenção, não com pressa.',
            biggestConcern: 'Sinto que trabalho muito e avanço pouco nas metas que realmente importam.',
            primaryGoal: 'Comprar um apartamento próprio em 5 anos',
            goalHorizon: '5y',
            dreams: ['Apartamento próprio', 'Liberdade financeira', 'Viajar 30 dias com a família'],
            monthlyIncome: 14500,
            hasDebt: true,
            debtAmount: 18000,
            savingsGoal: 36000,
            emergencyFund: 12000,
            riskTolerance: 'MODERATE',
            sleepTarget: '23:00',
            workStart: '09:00',
            workEnd: '18:30',
            onboardingCompleted: true,
            rawAnswers: {
              source: 'demo',
              note: 'Perfil rico para explorar toda a experiência do produto.',
            },
          },
        },
      },
    });

    const apartment = await tx.goal.create({
      data: {
        workspaceId: workspace.id,
        title: 'Entrada do apartamento',
        description: '20% de entrada em um apartamento de até R$ 450 mil.',
        status: 'ACTIVE',
        priority: 'HIGH',
        targetAmount: 90000,
        currentAmount: 28500,
        targetDate: dateAt(now, 1460, 0),
        category: 'HOUSING',
        why: 'Estabilidade para a família e liberdade para escolher onde viver.',
        createdAt: dateAt(now, -540),
      },
    });

    await tx.goal.createMany({
      data: [
        {
          workspaceId: workspace.id,
          title: 'Reserva de emergência',
          description: 'Seis meses de despesas em liquidez.',
          status: 'ACTIVE',
          priority: 'HIGH',
          targetAmount: 42000,
          currentAmount: 14800,
          targetDate: dateAt(now, 300, 0),
          category: 'FINANCE',
          createdAt: dateAt(now, -180),
        },
        {
          workspaceId: workspace.id,
          title: 'Viagem em família',
          description: '30 dias conhecendo o Nordeste sem dívida.',
          status: 'ACTIVE',
          priority: 'MEDIUM',
          targetAmount: 18000,
          currentAmount: 4200,
          targetDate: dateAt(now, 420, 0),
          category: 'LEISURE',
          createdAt: dateAt(now, -90),
        },
      ],
    });

    await tx.task.createMany({
      data: [
        {
          workspaceId: workspace.id,
          createdById: user.id,
          title: 'Pagar a parcela do carro',
          description: 'Financiamento Santander — parcela 18/48.',
          status: 'TODO',
          priority: 'URGENT',
          impact: 5,
          estimatedMinutes: 10,
          dueAt: dateAt(now, 0, 18),
          category: 'FINANCE',
          source: 'manual',
        },
        {
          workspaceId: workspace.id,
          createdById: user.id,
          title: 'Preparar a reunião de amanhã',
          description: 'Revisar os três números principais e a proposta comercial.',
          status: 'TODO',
          priority: 'HIGH',
          impact: 5,
          estimatedMinutes: 45,
          dueAt: dateAt(now, 1, 9),
          category: 'WORK',
          source: 'manual',
        },
        {
          workspaceId: workspace.id,
          createdById: user.id,
          title: 'Revisar assinaturas sem uso',
          description: 'Netflix e Adobe aparecem sem utilização há mais de 45 dias.',
          status: 'TODO',
          priority: 'MEDIUM',
          impact: 3,
          estimatedMinutes: 20,
          dueAt: dateAt(now, 1, 12),
          category: 'FINANCE',
          source: 'ai',
        },
        {
          workspaceId: workspace.id,
          createdById: user.id,
          title: 'Definir o próximo marco da entrada',
          description: 'Separar o valor do aporte mensal e automatizar no dia 6.',
          status: 'TODO',
          priority: 'HIGH',
          impact: 5,
          estimatedMinutes: 30,
          dueAt: dateAt(now, 2, 17),
          category: 'GOAL',
          source: 'ai',
        },
        {
          workspaceId: workspace.id,
          createdById: user.id,
          title: 'Enviar a proposta revisada para a Marina',
          description: 'Incluir o escopo revisado e o prazo de 15 dias.',
          status: 'TODO',
          priority: 'HIGH',
          impact: 4,
          estimatedMinutes: 25,
          dueAt: dateAt(now, -1, 17),
          category: 'WORK',
          source: 'manual',
        },
        {
          workspaceId: workspace.id,
          createdById: user.id,
          title: 'Comprar o presente da mãe',
          description: 'Aniversário no domingo.',
          status: 'TODO',
          priority: 'MEDIUM',
          impact: 3,
          estimatedMinutes: 40,
          dueAt: dateAt(now, 4, 12),
          category: 'PERSONAL',
          source: 'manual',
        },
        {
          workspaceId: workspace.id,
          createdById: user.id,
          title: 'Fechar o relatório mensal',
          description: '',
          status: 'DONE',
          priority: 'HIGH',
          impact: 4,
          dueAt: dateAt(now, -3, 18),
          completedAt: dateAt(now, -3, 16),
          category: 'WORK',
          source: 'manual',
        },
        {
          workspaceId: workspace.id,
          createdById: user.id,
          title: 'Reunião com o mentor',
          description: '',
          status: 'DONE',
          priority: 'MEDIUM',
          impact: 4,
          dueAt: dateAt(now, -5, 10),
          completedAt: dateAt(now, -5, 11),
          category: 'GROWTH',
          source: 'manual',
        },
      ],
    });

    await tx.event.createMany({
      data: [
        {
          workspaceId: workspace.id,
          title: 'Reunião de planejamento Q4',
          description: 'Apresentar o plano da unidade e alinhar metas.',
          startsAt: dateAt(now, 1, 10),
          endsAt: dateAt(now, 1, 11, 30),
          location: 'Google Meet',
          kind: 'MEETING',
          prepNeeded: true,
        },
        {
          workspaceId: workspace.id,
          title: 'Treino de força',
          startsAt: dateAt(now, 0, 19),
          endsAt: dateAt(now, 0, 20),
          location: 'Smart Fit',
          kind: 'HEALTH',
          prepNeeded: false,
        },
        {
          workspaceId: workspace.id,
          title: 'Almoço com Marina',
          startsAt: dateAt(now, 3, 12, 30),
          endsAt: dateAt(now, 3, 14),
          location: 'Bella Paulista',
          kind: 'PERSONAL',
          prepNeeded: false,
        },
        {
          workspaceId: workspace.id,
          title: 'Dentista',
          startsAt: dateAt(now, 5, 8, 30),
          endsAt: dateAt(now, 5, 9, 30),
          location: 'Clínica Vila Mariana',
          kind: 'HEALTH',
          prepNeeded: false,
        },
        {
          workspaceId: workspace.id,
          title: 'Bloco de foco — plano do apartamento',
          startsAt: dateAt(now, 2, 9),
          endsAt: dateAt(now, 2, 10, 30),
          kind: 'FOCUS',
          prepNeeded: false,
        },
      ],
    });

    const sleep = await tx.habit.create({
      data: {
        workspaceId: workspace.id,
        title: 'Dormir antes das 23h',
        frequency: 'DAILY',
        targetPerWeek: 7,
        color: '#B9A2D0',
        icon: 'moon',
      },
    });
    const exercise = await tx.habit.create({
      data: {
        workspaceId: workspace.id,
        title: 'Treinar força',
        frequency: 'WEEKLY',
        targetPerWeek: 3,
        color: '#7FB69B',
        icon: 'dumbbell',
      },
    });
    const reading = await tx.habit.create({
      data: {
        workspaceId: workspace.id,
        title: 'Ler 20 páginas',
        frequency: 'DAILY',
        targetPerWeek: 5,
        color: '#C6A87C',
        icon: 'book',
      },
    });

    const habitLogs: Array<{
      workspaceId: string;
      habitId: string;
      date: Date;
      completed: boolean;
    }> = [];
    for (let offset = 1; offset <= 28; offset += 1) {
      habitLogs.push({
        workspaceId: workspace.id,
        habitId: sleep.id,
        date: dateOnly(now, -offset),
        completed: !(offset === 1 || offset === 2 || offset % 9 === 0),
      });
      habitLogs.push({
        workspaceId: workspace.id,
        habitId: exercise.id,
        date: dateOnly(now, -offset),
        completed: offset % 3 !== 0,
      });
      habitLogs.push({
        workspaceId: workspace.id,
        habitId: reading.id,
        date: dateOnly(now, -offset),
        completed: !(offset === 1 || offset % 7 === 0),
      });
    }
    await tx.habitLog.createMany({ data: habitLogs });

    await tx.income.createMany({
      data: [
        {
          workspaceId: workspace.id,
          description: 'Salário',
          amount: 14500,
          source: 'Salário',
          recurring: true,
          receivedAt: dateOnly(now, -4),
        },
        {
          workspaceId: workspace.id,
          description: 'Projeto freelance',
          amount: 2300,
          source: 'Freelance',
          recurring: false,
          receivedAt: dateOnly(now, -12),
        },
      ],
    });

    await tx.expense.createMany({
      data: [
        {
          workspaceId: workspace.id,
          description: 'Aluguel',
          amount: 3200,
          category: 'HOUSING',
          essential: true,
          occurredAt: dateOnly(now, -8),
        },
        {
          workspaceId: workspace.id,
          description: 'Supermercado',
          amount: 1850,
          category: 'FOOD',
          essential: true,
          occurredAt: dateOnly(now, -11),
        },
        {
          workspaceId: workspace.id,
          description: 'Combustível e transporte',
          amount: 780,
          category: 'TRANSPORT',
          essential: true,
          occurredAt: dateOnly(now, -16),
        },
        {
          workspaceId: workspace.id,
          description: 'Restaurantes e delivery',
          amount: 620,
          category: 'LEISURE',
          essential: false,
          occurredAt: dateOnly(now, -6),
        },
        {
          workspaceId: workspace.id,
          description: 'Farmácia',
          amount: 340,
          category: 'HEALTH',
          essential: true,
          occurredAt: dateOnly(now, -9),
        },
        {
          workspaceId: workspace.id,
          description: 'Curso de especialização',
          amount: 250,
          category: 'EDUCATION',
          essential: true,
          occurredAt: dateOnly(now, -14),
        },
        {
          workspaceId: workspace.id,
          description: 'Parcelas e juros',
          amount: 850,
          category: 'DEBT',
          essential: true,
          occurredAt: dateOnly(now, -5),
        },
      ],
    });

    await tx.subscription.createMany({
      data: [
        {
          workspaceId: workspace.id,
          name: 'Netflix Premium',
          amount: 55.9,
          billingCycle: 'MONTHLY',
          nextChargeAt: dateOnly(now, 8),
          essential: false,
          lastUsedAt: dateOnly(now, -72),
          category: 'LEISURE',
          status: 'ACTIVE',
        },
        {
          workspaceId: workspace.id,
          name: 'Adobe Creative Cloud',
          amount: 89.9,
          billingCycle: 'MONTHLY',
          nextChargeAt: dateOnly(now, 12),
          essential: false,
          lastUsedAt: dateOnly(now, -51),
          category: 'SUBSCRIPTIONS',
          status: 'ACTIVE',
        },
        {
          workspaceId: workspace.id,
          name: 'Spotify Duo',
          amount: 34.9,
          billingCycle: 'MONTHLY',
          nextChargeAt: dateOnly(now, 3),
          essential: false,
          lastUsedAt: dateOnly(now, -2),
          category: 'LEISURE',
          status: 'ACTIVE',
        },
        {
          workspaceId: workspace.id,
          name: 'iCloud 2TB',
          amount: 12.9,
          billingCycle: 'MONTHLY',
          nextChargeAt: dateOnly(now, 18),
          essential: true,
          lastUsedAt: dateOnly(now, 0),
          category: 'SUBSCRIPTIONS',
          status: 'ACTIVE',
        },
        {
          workspaceId: workspace.id,
          name: 'Academia',
          amount: 129,
          billingCycle: 'MONTHLY',
          nextChargeAt: dateOnly(now, 6),
          essential: false,
          lastUsedAt: dateOnly(now, -1),
          category: 'HEALTH',
          status: 'ACTIVE',
        },
      ],
    });

    await tx.note.create({
      data: {
        workspaceId: workspace.id,
        title: 'Decisão: não trocar de carro em 2027',
        content:
          'O carro atual está quitando em 18 meses. Trocar agora adicionaria R$ 1.900/mês e atrasaria a entrada do apartamento em cerca de 14 meses.',
        tags: ['decisão', 'finanças', 'apartamento'],
      },
    });

    await tx.actionPlan.create({
      data: {
        workspaceId: workspace.id,
        goalId: apartment.id,
        title: 'Plano de 90 dias para a entrada do apartamento',
        description: 'Fechar o vazamento financeiro e elevar o aporte mensal sem reduzir qualidade de vida.',
        status: 'ACTIVE',
        steps: [
          { title: 'Cancelar assinaturas sem uso', done: false, impact: 'R$ 1.750/ano' },
          { title: 'Automatizar aporte no dia 6', done: false, impact: 'R$ 1.200/mês' },
          { title: 'Revisar seguro do carro', done: true, impact: 'R$ 480/ano' },
          { title: 'Definir renda extra recorrente', done: false, impact: 'R$ 800/mês' },
        ],
      },
    });

    await tx.document.create({
      data: {
        workspaceId: workspace.id,
        uploadedById: user.id,
        title: 'Contrato de financiamento do carro.pdf',
        kind: 'CONTRACT',
        url: 'demo://contrato-financiamento.pdf',
        mimeType: 'application/pdf',
        sizeBytes: 482_000,
        metadata: { demo: true, warning: 'Documento fictício para demonstração.' },
      },
    });

    return { userId: user.id, workspaceId: workspace.id };
  });

  return result;
}

export const DEMO_USER_EMAIL = DEMO_EMAIL;
