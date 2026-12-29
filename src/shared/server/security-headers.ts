/** A nonce for one response: 16 random bytes, in base64. */
export function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return btoa(String.fromCharCode(...bytes))
}

/** Where the browser goes beyond this site, from the environment (env.ts). */
interface Origins {
  convexUrl: string
  publicOrigin: string | undefined
  uploadOrigin: string | undefined
}

/**
 * Sets the security headers on a response. Its scripts run only with the
 * nonce; the browser reaches only this site, Convex (https and wss), the
 * media's origins and Google Fonts.
 */
export function setSecurityHeaders(
  headers: Headers,
  nonce: string,
  { convexUrl, publicOrigin, uploadOrigin }: Origins,
) {
  const convexOrigin = new URL(convexUrl).origin
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    // Inline styles: the appearance's <style> and the Stage's first frame.
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    ["img-src 'self' data:", publicOrigin],
    [
      "connect-src 'self'",
      convexOrigin,
      convexOrigin.replace(/^http/, 'ws'),
      uploadOrigin,
    ],
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ]
  headers.set(
    'Content-Security-Policy',
    policy
      .map((directive) => [directive].flat().filter(Boolean).join(' '))
      .join('; '),
  )
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  )
  headers.set('Strict-Transport-Security', 'max-age=31536000')
  // A page carries its request's nonce: no shared cache may keep it.
  if (headers.get('Content-Type')?.startsWith('text/html') === true) {
    headers.set('Cache-Control', 'private, no-cache')
  }
}
