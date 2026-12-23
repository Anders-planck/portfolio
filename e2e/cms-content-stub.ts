import type { Page } from '@playwright/test'

/** A board's answer, or one that depends on what the query was asked. */
export type StubbedValue = unknown

/**
 * `stubConvexQueries` for screens that ask one query for several documents
 * (a step's draft next to the Profile's): a function is called with the
 * query's arguments.
 */
export async function stubConvexQueriesByArgs(
  page: Page,
  values: Readonly<Record<string, StubbedValue>>,
): Promise<void> {
  await page.routeWebSocket(/\/api\/.*sync/, (socket) => {
    const server = socket.connectToServer()
    const stubbed = new Map<number, unknown>()
    socket.onMessage((message) => {
      const sent = JSON.parse(String(message)) as ClientMessage
      for (const change of sent.modifications ?? []) {
        if (change.udfPath !== undefined && change.udfPath in values) {
          const value = values[change.udfPath]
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

interface ClientMessage {
  modifications?: { queryId: number; udfPath?: string; args?: unknown[] }[]
}

interface ServerMessage {
  modifications?: { queryId: number; type: string; value?: unknown }[]
}
