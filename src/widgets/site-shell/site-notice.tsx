import { IconButton } from '@astryxdesign/core/IconButton'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useLocation } from '@tanstack/react-router'
import { useEffect } from 'react'

import { toUnprefixedPathname } from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { Ritratto, type RitrattoGesture } from '../../shared/ui/ritratto'
import { type SiteNoticeKind, useSiteNotice } from './use-site-notice'

const NOTICE_GESTURES: Record<SiteNoticeKind, RitrattoGesture> = {
  language: 'lingua',
  offline: 'rete',
  idle: 'ferma',
  awake: 'sveglio',
}

/**
 * Loads the offline gesture's strip while there is a network, after the page,
 * as it is drawn only once there is none. The browser keeps it for a day
 * (`public/_headers`).
 */
function useOfflineStrip() {
  useEffect(() => {
    const load = () => {
      new Image().src = '/ritratto/a-rete.webp'
    }
    if (document.readyState === 'complete') {
      load()
      return
    }
    window.addEventListener('load', load, { once: true })
    return () => {
      window.removeEventListener('load', load)
    }
  }, [])
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 14 14"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      className="size-notice-cross stroke-(--color-accent)"
    >
      <path d="M2 2l10 10M12 2L2 12" />
    </svg>
  )
}

function NoticeWords({
  words,
  onClose,
}: {
  words: string
  onClose: () => void
}) {
  const { siteNotice } = useMessages()
  return (
    <>
      <Text as="p" weight="semibold" className="flex-1 leading-notice">
        {words}
      </Text>
      <IconButton
        label={siteNotice.close}
        icon={<CloseIcon />}
        variant="ghost"
        onClick={onClose}
        className="size-11 shrink-0 rounded-full"
      />
    </>
  )
}

/**
 * What the portrait says over any public page (board Avviso). On Home it
 * stands on the window's bottom edge, a balloon beside it; on a phone, on a
 * short window and where the page's own content reaches down there, it is in
 * a card. The page's own portrait is hidden meanwhile (`ritratto.css`). The
 * status is always in the page, so a screen reader hears what comes into it.
 */
export function SiteNotice() {
  const { notice, closeNotice } = useSiteNotice()
  const locale = useLocale()
  const { siteNotice } = useMessages()
  const isHome = useLocation({
    select: (location) => toUnprefixedPathname(location.pathname) === '/',
  })
  useOfflineStrip()
  if (notice === null) {
    return <Stack role="status">{null}</Stack>
  }
  const gesture = NOTICE_GESTURES[notice]
  // Waking up changes the pose of the same portrait; the rest enter anew.
  const portraitKey = `${locale}-${notice === 'awake' ? 'idle' : notice}`
  return (
    <Stack role="status" data-site-notice={notice}>
      {isHome && (
        <Stack
          direction="horizontal"
          align="end"
          gap={2}
          className="pointer-events-none fixed bottom-0 left-frame z-40 hidden immersive:notice-standing:flex"
        >
          <Ritratto key={portraitKey} gesture={gesture} heightRem={17} />
          <Stack
            direction="horizontal"
            align="center"
            gap={2}
            className="pointer-events-auto mb-30 max-w-84 rounded-notice rounded-bl-notice-tail bg-surface py-3 pr-2 pl-5 shadow-notice motion-safe:animate-notice"
          >
            <NoticeWords words={siteNotice[notice]} onClose={closeNotice} />
          </Stack>
        </Stack>
      )}
      <Stack
        direction="horizontal"
        align="center"
        className={`fixed inset-x-4 bottom-4 z-40 min-h-26 max-w-md [&_p]:py-4 rounded-notice border border-rim-face bg-surface pr-1 shadow-notice lg:right-auto lg:left-frame lg:w-full ${isHome ? 'immersive:notice-standing:hidden' : ''}`}
      >
        <Stack className="relative w-37 shrink-0 self-stretch">
          <Stack className="absolute bottom-0 left-3">
            <Ritratto key={portraitKey} gesture={gesture} heightRem={7.75} />
          </Stack>
        </Stack>
        <NoticeWords words={siteNotice[notice]} onClose={closeNotice} />
      </Stack>
    </Stack>
  )
}
