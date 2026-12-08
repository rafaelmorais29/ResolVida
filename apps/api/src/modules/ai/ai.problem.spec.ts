import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma/prisma.module';
import { AiService } from './ai.service';

const advice = {
  category: 'Organização de estudos',
  answer: 'Comece com um ensaio e observe o tempo restante.',
  risk: 'routine',
  steps: [{ title: 'Ensaiar', details: 'Cronometre a primeira tentativa.', tool: 'calendar' }],
};

function providerResponse(content: unknown) {
  return new Response(
    JSON.stringify({
      choices: [{ message: { content: JSON.stringify(content) } }],
      usage: { prompt_tokens: 75, completion_tokens: 25 },
    }),
  );
}

describe('AI problem provider contract', () => {
  const usage = {
    aggregate: jest.fn().mockResolvedValue({ _sum: {} }),
    create: jest.fn().mockResolvedValue({}),
  };
  const prisma = { aIAnalysis: usage } as unknown as PrismaService;
  const config = new ConfigService({ AI_PROVIDER: 'openai', OPENAI_API_KEY: 'unit-test-key' });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('valida a resposta do provedor e contabiliza o uso sem duplicar conteúdo pessoal', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch').mockResolvedValue(providerResponse(advice));
    const context = { description: 'Preciso preparar uma apresentação.' };
    const result = await new AiService(config, prisma).adviseProblem('workspace', context);
    expect(result).toEqual(advice);
    const [url, options] = fetchSpy.mock.calls[0]!;
    expect(url).toBe('https://api.openai.com/v1/chat/completions');
    expect(JSON.parse(String(options?.body))).toMatchObject({
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system' },
        { role: 'user', content: expect.stringContaining(context.description) },
      ],
    });
    expect(usage.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        output: {},
        inputTokens: 75,
        outputTokens: 25,
        promptVersion: 'problem-v1',
      }),
    });
  });

  it.each([
    { ...advice, steps: [{ ...advice.steps[0], tool: 'https://example.test' }] },
    { ...advice, risk: 'urgent' },
    { ...advice, answer: ['formato inesperado'] },
  ])('rejeita respostas fora do contrato', async (reply) => {
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(providerResponse(reply));
    await expect(new AiService(config, prisma).adviseProblem('workspace', {})).resolves.toBeNull();
  });
});
