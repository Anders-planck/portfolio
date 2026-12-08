import { createAnthropic } from '@ai-sdk/anthropic'
import { APICallError, type LanguageModel, simulateReadableStream } from 'ai'

import type { AiProviderSettings, FakeAiFailure } from '../env'
import type { AiModelId } from './modes'

/**
 * The model a run talks to (ADR 0006, ADR 0011): Claude through the AI SDK's
 * Anthropic provider, or on a local backend the fake model, so tests and e2e
 * never reach the real API. The fake answers from the text it is given, or
 * with `FAKE_AI_REPLY`, and can be told to fail.
 */

const FAKE_STATUS_OF_FAILURE: Readonly<
  Record<Exclude<FakeAiFailure, 'refusal'>, number>
> = {
  timeout: 408,
  'rate-limit': 429,
}

const TEXT_IN_PROMPT = /<text>\n([\s\S]*)\n<\/text>/

const FAKE_USAGE = {
  inputTokens: { total: 120, noCache: 120, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 40, text: 40, reasoning: 0 },
} as const

/** The slices a fake reply streams in, so a run has something to follow. */
const FAKE_SLICE_COUNT = 3

function isTextPart(part: unknown): part is { text: string } {
  return (
    typeof part === 'object' &&
    part !== null &&
    'text' in part &&
    typeof part.text === 'string'
  )
}

function readTextOfPrompt(
  prompt: readonly { role: string; content: unknown }[],
): string {
  const user = prompt.filter((message) => message.role === 'user').at(-1)
  const parts: unknown[] = Array.isArray(user?.content) ? user.content : []
  const joined = parts
    .filter(isTextPart)
    .map(({ text }) => text)
    .join('\n')
  return TEXT_IN_PROMPT.exec(joined)?.[1] ?? ''
}

function toSlices(json: string): string[] {
  const size = Math.ceil(json.length / FAKE_SLICE_COUNT)
  return Array.from({ length: FAKE_SLICE_COUNT }, (_, position) =>
    json.slice(position * size, (position + 1) * size),
  ).filter((slice) => slice !== '')
}

function toFakeModel(
  settings: Extract<AiProviderSettings, { kind: 'fake' }>,
): LanguageModel {
  return {
    specificationVersion: 'v4',
    provider: 'fake',
    modelId: 'fake-model',
    supportedUrls: {},
    doGenerate: () => Promise.reject(new Error('The fake model only streams')),
    doStream: (options) => {
      const { failure } = settings
      if (failure !== null && failure !== 'refusal') {
        return Promise.reject(
          new APICallError({
            message: `Fake ${failure}`,
            url: 'fake://model',
            requestBodyValues: {},
            statusCode: FAKE_STATUS_OF_FAILURE[failure],
          }),
        )
      }
      const source = readTextOfPrompt(options.prompt)
      const text = settings.reply ?? `Proposta dell’assistente: ${source}`
      const json = JSON.stringify({
        text,
        rationale: 'Proposta di prova, nessun numero aggiunto.',
      })
      const isRefusal = failure === 'refusal'
      return Promise.resolve({
        stream: simulateReadableStream({
          chunks: [
            { type: 'text-start' as const, id: 'text-1' },
            ...toSlices(isRefusal ? '' : json).map((delta) => ({
              type: 'text-delta' as const,
              id: 'text-1',
              delta,
            })),
            { type: 'text-end' as const, id: 'text-1' },
            {
              type: 'finish' as const,
              finishReason: {
                unified: isRefusal
                  ? ('content-filter' as const)
                  : ('stop' as const),
                raw: undefined,
              },
              usage: FAKE_USAGE,
            },
          ],
        }),
      })
    },
  }
}

export function toLanguageModel(
  settings: AiProviderSettings,
  modelId: AiModelId,
): LanguageModel {
  return settings.kind === 'fake'
    ? toFakeModel(settings)
    : createAnthropic({ apiKey: settings.apiKey })(modelId)
}
