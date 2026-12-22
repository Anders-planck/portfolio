import type { Page } from '@playwright/test'

/**
 * Answers Convex queries of a page with fixed values, on the wire: the page
 * runs the real app and the real backend, and only the named queries read the
 * data a board shows. Nothing is written, so specs stay independent.
 */
export async function stubConvexQueries(
  page: Page,
  values: Readonly<Record<string, unknown>>,
): Promise<void> {
  await page.routeWebSocket(/\/api\/.*sync/, (socket) => {
    const server = socket.connectToServer()
    const stubbed = new Map<number, unknown>()
    socket.onMessage((message) => {
      const sent = JSON.parse(String(message)) as ClientMessage
      for (const change of sent.modifications ?? []) {
        if (change.udfPath !== undefined && change.udfPath in values) {
          stubbed.set(change.queryId, values[change.udfPath])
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
  modifications?: { queryId: number; udfPath?: string }[]
}

interface ServerMessage {
  modifications?: { queryId: number; type: string; value?: unknown }[]
}
