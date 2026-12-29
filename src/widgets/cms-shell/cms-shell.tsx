import { Button } from '@astryxdesign/core/Button'
import { Dialog } from '@astryxdesign/core/Dialog'
import { Link } from '@astryxdesign/core/Link'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { type ReactNode, useMemo, useState } from 'react'

import { LeaveGuardProvider } from '../../entities/draft/leave-guard'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsPanelSlot } from '../../shared/ui/cms/cms-panel-slot'
import { CmsNoticeSlot } from '../../shared/ui/cms/cms-shell-notice'
import {
  useIsNarrowCms,
  useIsPhoneCms,
} from '../../shared/ui/cms/use-cms-viewport'
import { CmsBrand, CmsMenu, type CmsMenuProps } from './cms-menu'
import { DraftsNotice } from './drafts-notice'

const COPY = CMS_MESSAGES.shellFrame
const CONTENT_ID = 'cms-content'

/**
 * The frame of every CMS screen after sign-in: the menu on the grey page, the
 * drafts notice, one white surface for the screen and, beside it, the place
 * where an open panel goes (`CmsPanel`).
 */
export function CmsShell({
  counts,
  ownerName,
  children,
}: {
  counts: CmsMenuProps['counts']
  ownerName: string
  children: ReactNode
}) {
  const isPhone = useIsPhoneCms()
  const isNarrow = useIsNarrowCms()
  const [panelSlot, setPanelSlot] = useState<HTMLElement | null>(null)
  const pendingCount = counts?.pendingCount ?? 0
  const [noticeSlot, setNoticeSlot] = useState<HTMLElement | null>(null)
  const [isNoticeTaken, setIsTaken] = useState(false)
  const notice = useMemo(() => ({ slot: noticeSlot, setIsTaken }), [noticeSlot])

  return (
    <LeaveGuardProvider>
      <CmsPanelSlot value={panelSlot}>
        <HStack
          align="stretch"
          // A wrapping column would grow to its widest content, past the phone.
          {...(isNarrow && !isPhone ? { wrap: 'wrap' as const } : {})}
          className={`bg-body min-h-dvh tabular-nums ${isPhone ? 'flex-col' : ''}`}
        >
          {isPhone ? (
            <PhoneHeader counts={counts} ownerName={ownerName} />
          ) : (
            <VStack
              as="nav"
              aria-label={CMS_MESSAGES.brand}
              className="sticky top-0 h-dvh w-62 shrink-0 self-start overflow-y-auto p-3"
            >
              <SkipLink />
              <CmsMenu counts={counts} ownerName={ownerName} />
            </VStack>
          )}
          <VStack
            as="main"
            id={CONTENT_ID}
            // The skip link moves the focus here.
            tabIndex={-1}
            gap={2}
            className={`min-w-0 flex-1 ${isPhone ? 'p-2' : 'basis-140 py-2 pr-2'}`}
          >
            {pendingCount > 0 && !isNoticeTaken && (
              <DraftsNotice count={pendingCount} />
            )}
            <VStack ref={setNoticeSlot} className="empty:hidden" />
            {/* A screen wider than the phone scrolls here, not the page. */}
            <VStack
              className={`gap-4.5 bg-surface min-w-0 flex-1 overflow-x-auto shadow-md ${isPhone ? 'rounded-3xl px-4 py-5' : 'rounded-xl px-7 pt-6 pb-7'}`}
            >
              <CmsNoticeSlot value={notice}>{children}</CmsNoticeSlot>
            </VStack>
          </VStack>
          <HStack ref={setPanelSlot} className="contents" />
        </HStack>
      </CmsPanelSlot>
    </LeaveGuardProvider>
  )
}

/** First in the menu or the phone header, so it sits inside a landmark. */
function SkipLink() {
  return (
    // A plain anchor, not the router's link: the browser moves the focus.
    <Link as="a" href={`#${CONTENT_ID}`} className="sr-only focus:not-sr-only">
      {COPY.skipToContent}
    </Link>
  )
}

/** The brand and the button that opens the menu as a page of its own. */
function PhoneHeader({
  counts,
  ownerName,
}: Pick<CmsMenuProps, 'counts' | 'ownerName'>) {
  const [isOpen, setIsOpen] = useState(false)
  const close = () => {
    setIsOpen(false)
  }
  return (
    <HStack as="header" align="center" justify="between" className="px-3 pt-2">
      <SkipLink />
      <CmsBrand />
      <Button
        isIconOnly
        size="lg"
        icon={<CmsIcon name="menu" size="md" />}
        label={COPY.openMenu}
        onClick={() => {
          setIsOpen(true)
        }}
      />
      <Dialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        variant="fullscreen"
        width="100%"
        maxHeight="100dvh"
        className="m-0 max-w-full rounded-none"
        padding={0}
        aria-label={CMS_MESSAGES.brand}
      >
        <VStack
          as="nav"
          aria-label={CMS_MESSAGES.brand}
          className="bg-body min-h-full px-3 pt-2 pb-5"
        >
          <CmsMenu
            counts={counts}
            ownerName={ownerName}
            onNavigate={close}
            closeButton={
              <Button
                isIconOnly
                size="lg"
                icon={<CmsIcon name="close" size="md" />}
                label={COPY.closeMenu}
                onClick={close}
              />
            }
          />
        </VStack>
      </Dialog>
    </HStack>
  )
}
