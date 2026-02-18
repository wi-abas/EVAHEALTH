import type { CycleSummary } from '../cycle/engine';
import type { ISODate } from '../domain/dates';
import type { ChatMessage, HealthData } from '../domain/types';
import type { InsightReport } from '../insights/engine';
import { buildEvaContext, type EvaContext } from './context';
import { respondLocally } from './local-responder';
import { safetyResponse, triage } from './safety';

export type CloudClient = (args: {
  question: string;
  context: EvaContext;
  history: { role: 'user' | 'assistant'; content: string }[];
  isMinor: boolean;
}) => Promise<string>;

export type AskEvaArgs = {
  question: string;
  data: HealthData;
  cycle: CycleSummary;
  report: InsightReport;
  today: ISODate;
  /** Provided only when cloud AI is configured AND consented to. */
  cloud?: CloudClient;
  newId: () => string;
  now?: () => Date;
};

const HISTORY_TURNS = 8;

export async function askEva(args: AskEvaArgs): Promise<ChatMessage> {
  const { question, data, cycle, report, today, newId } = args;
  const now = args.now ?? (() => new Date());
  const t = triage(question);

  const fixed = safetyResponse(t, data.consent.isMinor);
  if (fixed) {
    return {
      id: newId(),
      role: 'assistant',
      content: fixed,
      createdAt: now().toISOString(),
      safety: 'emergency',
      origin: 'on-device',
    };
  }

  const context = buildEvaContext(data, cycle, report, question, today);
  const safety: ChatMessage['safety'] = t.level === 'seek-care' ? 'seek-care' : 'none';

  if (args.cloud && data.consent.cloudAiEnabled) {
    try {
      const history = data.chat
        .slice(-HISTORY_TURNS)
        .filter((m) => m.safety !== 'emergency')
        .map((m) => ({ role: m.role, content: m.content }));
      const content = await args.cloud({ question, context, history, isMinor: data.consent.isMinor });
      return {
        id: newId(),
        role: 'assistant',
        content,
        createdAt: now().toISOString(),
        sources: context.sources,
        safety,
        origin: 'cloud',
      };
    } catch {
      // Fall through to the on-device responder.
    }
  }

  return {
    id: newId(),
    role: 'assistant',
    content: respondLocally(question, context, t),
    createdAt: now().toISOString(),
    sources: context.sources,
    safety,
    origin: 'on-device',
  };
}
