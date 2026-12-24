import type { Page, WebSocketRoute } from '@playwright/test'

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
    let version: StateVersion | undefined
    socket.onMessage((message) => {
      const sent = JSON.parse(String(message)) as ClientMessage
      const answer =
        sent.type === 'Mutation' ? mutations[sent.udfPath ?? ''] : undefined
      if (answer !== undefined) {
        answerMutation(socket, { sent, answer, version, paths, stubbed })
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

/**
 * Answers a stubbed mutation at the time of the last transition seen (the
 * screens send nothing before their first query answers). A success counts
 * once the client sees a transition at that time: it carries the queries the
 * answer changes.
 */
function answerMutation(
  socket: WebSocketRoute,
  {
    sent,
    answer,
    version,
    paths,
    stubbed,
  }: {
    sent: ClientMessage
    answer: StubbedMutation
    version: StateVersion | undefined
    paths: ReadonlyMap<number, string>
    stubbed: Map<number, unknown>
  },
) {
  if (version === undefined) {
    throw new Error(`${sent.udfPath ?? ''} came before any transition`)
  }
  socket.send(JSON.stringify(toMutationResponse(sent, answer, version)))
  if (!('returns' in answer)) {
    return
  }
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

function toMutationResponse(
  sent: ClientMessage,
  answer: StubbedMutation,
  version: StateVersion,
) {
  const response = { type: 'MutationResponse', requestId: sent.requestId }
  return 'returns' in answer
    ? {
        ...response,
        success: true,
        result: answer.returns,
        ts: version.ts,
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

/** Convex's state version on the wire; only its time is read. */
interface StateVersion {
  ts: string
}

interface ServerMessage {
  type?: string
  endVersion?: StateVersion
  modifications?: { queryId: number; type: string; value?: unknown }[]
}
