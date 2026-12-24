import type { Page } from '@playwright/test'

/** A board's answer, or one that depends on what the query was asked. */
export type StubbedValue = unknown

/**
 * What a stubbed mutation answers: it fails, or it returns this, and then
 * the named queries answer anew (a restored row leaves the list).
 */
export type StubbedMutation =
  | { fails: true }
  | { returns: unknown; then?: Readonly<Record<string, unknown>> }

/**
 * `stubConvexQueries` for screens that ask one query for several documents
 * (a step's draft next to the Profile's): a function is called with the
 * query's arguments. A named mutation never reaches the server: its answer
 * is given here, so nothing is written.
 */
export async function stubConvexQueriesByArgs(
  page: Page,
  values: Readonly<Record<string, StubbedValue>>,
  mutations: Readonly<Record<string, StubbedMutation>> = {},
): Promise<void> {
  await page.routeWebSocket(/\/api\/.*sync/, (socket) => {
    const server = socket.connectToServer()
    const stubbed = new Map<number, unknown>()
    const paths = new Map<number, string>()
    let version: unknown
    socket.onMessage((message) => {
      const sent = JSON.parse(String(message)) as ClientMessage
      const answer =
        sent.type === 'Mutation' ? mutations[sent.udfPath ?? ''] : undefined
      if (answer !== undefined) {
        socket.send(JSON.stringify(toMutationResponse(sent, answer, version)))
        // A success counts once the client sees a transition at its time.
        if ('returns' in answer) {
          const then = answer.then ?? {}
          const modifications = [...paths]
            .filter(([, path]) => path in then)
            .map(([queryId, path]) => {
              stubbed.set(queryId, then[path])
              return {
                type: 'QueryUpdated',
                queryId,
                value: then[path],
                logLines: [],
                journal: null,
              }
            })
          socket.send(
            JSON.stringify({
              type: 'Transition',
              startVersion: version,
              endVersion: version,
              modifications,
            }),
          )
        }
        return
      }
      for (const change of sent.modifications ?? []) {
        if (change.udfPath !== undefined && change.udfPath in values) {
          const value = values[change.udfPath]
          paths.set(change.queryId, change.udfPath)
          stubbed.set(
            change.queryId,
            typeof value === 'function'
              ? (value as (args: unknown) => unknown)(change.args?.[0])
              : value,
          )
        }
      }
      server.send(message)
    })
    server.onMessage((message) => {
      const received = JSON.parse(String(message)) as ServerMessage
      if (received.type === 'Transition') {
        version = received.endVersion
      }
      for (const change of received.modifications ?? []) {
        if (stubbed.has(change.queryId)) {
          change.type = 'QueryUpdated'
          change.value = stubbed.get(change.queryId)
        }
      }
      socket.send(JSON.stringify(received))
    })
  })
}

function toMutationResponse(
  sent: ClientMessage,
  answer: StubbedMutation,
  version: unknown,
) {
  const response = { type: 'MutationResponse', requestId: sent.requestId }
  return 'returns' in answer
    ? {
        ...response,
        success: true,
        result: answer.returns,
        ts: (version as { ts: string }).ts,
        logLines: [],
      }
    : { ...response, success: false, result: 'Stubbed failure', logLines: [] }
}

interface ClientMessage {
  type?: string
  requestId?: number
  udfPath?: string
  modifications?: { queryId: number; udfPath?: string; args?: unknown[] }[]
}

interface ServerMessage {
  type?: string
  endVersion?: unknown
  modifications?: { queryId: number; type: string; value?: unknown }[]
}
