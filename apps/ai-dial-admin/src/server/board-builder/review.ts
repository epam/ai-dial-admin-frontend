import { boardBuilderApi } from '@/src/app/api/api';
import { Token } from '@/src/models/auth';
import { BoardBuilderUsage, CriticReview, ProposeResult } from '@/src/models/analytics/board-builder';
import { QueryAssistantRole } from '@/src/models/analytics/query-assistant';
import { parseCriticAnswer } from '@/src/server/board-builder/parse-contract';
import { CriticCall } from '@/src/server/board-builder/models';

export const buildCriticMessage = (question: string, subQuestions: string[], result: ProposeResult): string =>
  [
    `Question: ${JSON.stringify(question)}`,
    `Sub-questions from the plan, in widget order: ${JSON.stringify(subQuestions)}`,
    'Plan:',
    JSON.stringify(result),
  ].join('\n');

export const reviewPhase = async (
  call: CriticCall,
  token: Token,
  signal: AbortSignal,
): Promise<{ review: CriticReview | null; usage?: BoardBuilderUsage }> => {
  const response = await boardBuilderApi.chatCompletion(
    [{ role: QueryAssistantRole.User, content: buildCriticMessage(call.question, call.subQuestions, call.result) }],
    call.deployment,
    token,
    signal,
  );
  if (!response.success || !response.response) return { review: null };
  const content = response.response.choices?.[0]?.message?.content ?? '';
  return { review: parseCriticAnswer(content), usage: response.response.usage };
};
