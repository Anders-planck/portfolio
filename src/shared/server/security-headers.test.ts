import { expect, test } from 'vitest'

import { createNonce, setSecurityHeaders } from './security-headers'

const LOCAL_ORIGINS = {
  convexUrl: 'http://127.0.0.1:3210',
  publicOrigin: undefined,
  uploadOrigin: undefined,
}

function readDirective(headers: Headers, name: string) {
  return headers
    .get('Content-Security-Policy')
    ?.split('; ')
    .find((directive) => directive.startsWith(`${name} `))
}

test('the browser reaches Convex over https and wss, and the media origins', () => {
  const headers = new Headers()

  setSecurityHeaders(headers, 'abc', {
    convexUrl: 'https://happy-otter-123.convex.cloud',
    publicOrigin: 'https://media.example.com',
    uploadOrigin: 'https://0123.r2.cloudflarestorage.com',
  })

  expect(readDirective(headers, 'connect-src')).toBe(
    "connect-src 'self' https://happy-otter-123.convex.cloud wss://happy-otter-123.convex.cloud https://0123.r2.cloudflarestorage.com",
  )
  expect(readDirective(headers, 'img-src')).toBe(
    "img-src 'self' data: https://media.example.com",
  )
})

test('scripts run only with the response’s nonce', () => {
  const headers = new Headers()

  setSecurityHeaders(headers, 'abc', LOCAL_ORIGINS)

  expect(readDirective(headers, 'script-src')).toBe(
    "script-src 'self' 'nonce-abc'",
  )
})

test('a page is never kept by a shared cache', () => {
  const headers = new Headers({ 'Content-Type': 'text/html; charset=utf-8' })

  setSecurityHeaders(headers, 'abc', LOCAL_ORIGINS)

  expect(headers.get('Cache-Control')).toBe('private, no-cache')
})

test('a media origin not set is left out', () => {
  const headers = new Headers()

  setSecurityHeaders(headers, 'abc', LOCAL_ORIGINS)

  expect(readDirective(headers, 'connect-src')).toBe(
    "connect-src 'self' http://127.0.0.1:3210 ws://127.0.0.1:3210",
  )
  expect(readDirective(headers, 'img-src')).toBe("img-src 'self' data:")
})

test('a response that is not a page keeps its own caching', () => {
  const headers = new Headers({
    'Content-Type': 'application/rss+xml',
    'Cache-Control': 'public, max-age=300',
  })

  setSecurityHeaders(headers, 'abc', LOCAL_ORIGINS)

  expect(headers.get('Cache-Control')).toBe('public, max-age=300')
})

test('every nonce is new: 16 random bytes in base64', () => {
  const nonce = createNonce()

  expect(atob(nonce)).toHaveLength(16)
  expect(createNonce()).not.toBe(nonce)
})
