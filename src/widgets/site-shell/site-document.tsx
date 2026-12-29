import { Theme } from '@astryxdesign/core/theme'
import {
  HeadContent,
  Scripts,
  useLocation,
  useMatch,
  useRouter,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { defaultThemeSlug, themes } from '../../astryx-themes'
import { toHtmlDataThemeFromMode } from '../../entities/appearance/appearance'
import { toFontsHref } from '../../entities/appearance/to-fonts-href'
import {
  AppearancePreviewContext,
  useAppearance,
} from '../../entities/appearance/use-appearance'
import { useLocale } from '../../shared/i18n/use-locale'
import { isCmsPathname } from '../../shared/router/is-cms-pathname'
import { SiteShell } from './site-shell'

const SITE_THEME = themes[defaultThemeSlug]

/**
 * Without scripts the page has no immersive state (`globals.css`): the mark
 * stays only where no script runs. The warning's switch, as the script takes
 * it off before React hydrates.
 */
const NO_SCRIPTS_MARK = {
  'data-no-scripts': '',
  suppressHydrationWarning: true,
}
/** The public pages grow with the window (`globals.css`); the CMS does not. */
const SITE_SCALE_MARK = { 'data-site-scale': '' }
const TAKE_NO_SCRIPTS_OFF =
  "document.documentElement.removeAttribute('data-no-scripts')"

/**
 * The HTML document of every page: the locale on `<html lang>`, the
 * published appearance (ADR 0010), or the draft on Home's preview, and the
 * shell around the page. The CMS brings its own shell, so it gets the
 * document without the site's.
 */
export function SiteDocument({ children }: { children: ReactNode }) {
  const previewToken = useMatch({
    from: '/{-$locale}/anteprima',
    shouldThrow: false,
    select: (match) => match.search.token,
  })
  const { appearance, css } = useAppearance(previewToken)
  const { mode, fonts } = appearance.theme
  const fontsHref = toFontsHref(fonts)
  const locale = useLocale()
  const isCms = isCmsPathname(
    useLocation({ select: (location) => location.pathname }),
  )
  // The request's CSP nonce (src/start.ts), for the one inline script here.
  const nonce = useRouter().options.ssr?.nonce
  return (
    // The mode is on <html> from the server; <Theme> keeps it in sync. So is
    // `data-no-scripts`, until the first script below takes it off.
    <html
      lang={locale}
      data-astryx-theme={SITE_THEME.name}
      data-theme={toHtmlDataThemeFromMode(mode)}
      {...NO_SCRIPTS_MARK}
      {...(isCms ? {} : SITE_SCALE_MARK)}
    >
      <head>
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: TAKE_NO_SCRIPTS_OFF }}
        />
        <HeadContent />
        {fontsHref === undefined ? null : (
          <link rel="stylesheet" href={fontsHref} />
        )}
        {/* After the built theme stylesheet, so the params win by order. */}
        {css === undefined ? null : (
          <style data-appearance="" dangerouslySetInnerHTML={{ __html: css }} />
        )}
      </head>
      {/* Hides the system cursor only while Cursor draws its own. */}
      <body className="data-custom-cursor:**:cursor-none">
        <Theme theme={SITE_THEME} mode={mode}>
          <AppearancePreviewContext value={previewToken}>
            {isCms ? children : <SiteShell>{children}</SiteShell>}
          </AppearancePreviewContext>
        </Theme>
        <Scripts />
      </body>
    </html>
  )
}
