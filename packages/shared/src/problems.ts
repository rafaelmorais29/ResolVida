import { z } from 'zod';

export const problemTools = {
  finances: { href: '/financas', label: 'Finanças' },
  calendar: { href: '/calendario', label: 'Calendário' },
  goals: { href: '/metas', label: 'Metas' },
  habits: { href: '/rotina', label: 'Rotina' },
} as const;

const text = (max: number) => z.string().trim().min(1).max(max);

export const problemAdviceSchema = z
  .object({
    category: text(60),
    answer: text(1600),
    risk: z.enum(['routine', 'specialist', 'urgent']),
    steps: z
      .array(
        z.object({
          title: text(180),
          details: text(360),
          tool: z.enum(['finances', 'calendar', 'goals', 'habits']).nullable(),
        }),
      )
      .max(5),
  })
  .superRefine((advice, context) => {
    if (advice.risk === 'urgent' && advice.steps.length) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['steps'],
        message: 'Urgent advice cannot include a plan',
      });
    }
  });

export type ProblemAdvice = z.infer<typeof problemAdviceSchema>;
export type ProblemSummary = {
  id: string;
  title: string;
  category: string | null;
  resolvedAt: string | null;
};
export type ProblemDetail = ProblemSummary & {
  description: string;
  steps: Array<{
    id: string;
    title: string;
    details: string | null;
    tool: string | null;
    completedAt: string | null;
    taskId: string | null;
    task: { status: string; completedAt: string | null } | null;
  }>;
  turns: Array<{ id: string; message: string | null; answer: string | null; risk: string | null }>;
};
