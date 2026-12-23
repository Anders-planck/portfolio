import { createServer, type IncomingMessage } from 'node:http'
import type { AddressInfo } from 'node:net'

/** How long the rest of a page is held back. */
const PAUSE_MS = 600

/** Entrance animations would change the frames on their own. */
const STILL_STYLE = '<style>*{animation:none!important}</style>'

async function read(origin: string, request: IncomingMessage) {
  const response = await fetch(`${origin}${request.url ?? '/'}`, {
    headers: {
      accept: request.headers.accept ?? '*/*',
      'accept-encoding': 'identity',
    },
  })
  return {
    status: response.status,
    type: response.headers.get('content-type') ?? '',
    body: Buffer.from(await response.arrayBuffer()),
  }
}

/**
 * The app behind a slow line: stylesheets and fonts are cached, and `hold`
 * sends the next pages in two pieces, cut where it says, without scripts.
 */
export async function startSlowDocumentServer(origin: string) {
  let cut: ((html: string) => number) | undefined
  const server = createServer((request, response) => {
    void read(origin, request).then(({ status, type, body }) => {
      const isScript = type.includes('javascript')
      const isPage = type.includes('text/html')
      response.writeHead(status, {
        'content-type': type,
        'cache-control': isPage || isScript ? 'no-store' : 'max-age=3600',
      })
      if (isScript && cut !== undefined) {
        response.end()
        return
      }
      if (!isPage) {
        response.end(body)
        return
      }
      const html = body.toString().replace('</head>', `${STILL_STYLE}</head>`)
      if (cut === undefined) {
        response.end(html)
        return
      }
      const at = cut(html)
      response.write(html.slice(0, at))
      setTimeout(() => response.end(html.slice(at)), PAUSE_MS)
    })
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  return {
    origin: `http://127.0.0.1:${String(port)}`,
    hold: (where: (html: string) => number) => {
      cut = where
    },
    release: () => {
      cut = undefined
    },
    close: () => {
      server.closeAllConnections()
      server.close()
    },
  }
}
