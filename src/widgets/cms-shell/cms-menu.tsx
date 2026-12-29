import { Center } from '@astryxdesign/core/Center'
import { Link } from '@astryxdesign/core/Link'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useLocation } from '@tanstack/react-router'
import { type ReactNode, useId } from 'react'

import { SignOutButton } from '../../features/owner-auth/sign-out-button'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { toInitials } from '../../shared/text/to-initials'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsOfflineNote } from '../../shared/ui/cms/cms-offline-note'
import { useIsPhoneCms } from '../../shared/ui/cms/use-cms-viewport'
import { useIsOnline } from '../../shared/ui/cms/use-is-online'
import { CMS_MENU_GROUPS, type CmsMenuCounts } from './cms-menu-groups'

const COPY = CMS_MESSAGES.shellFrame

export interface CmsMenuProps {
  /** Undefined until read: the menu shows no number rather than a wrong one. */
  counts: CmsMenuCounts | undefined
  ownerName: string
  /** Beside the brand on the phone's menu page: the close button. */
  closeButton?: ReactNode
  onNavigate?: () => void
}

/**
 * The CMS menu: "Vedi il sito" first, then the four groups and who is signed
 * in. The sidebar on computers, a whole page on phones.
 */
export function CmsMenu({
  counts,
  ownerName,
  closeButton,
  onNavigate,
}: CmsMenuProps) {
  const isPhone = useIsPhoneCms()
  const isOnline = useIsOnline()
  return (
    <>
      <HStack align="center" justify="between">
        <CmsBrand onNavigate={onNavigate} />
        {closeButton}
      </HStack>
      <Link
        href="/"
        hasUnderline={false}
        color="primary"
        weight="semibold"
        className={`bg-neutral mb-2 block rounded-md px-2.5 ${isPhone ? 'mt-2' : ''}`}
      >
        <HStack
          as="span"
          align="center"
          justify="between"
          className={isPhone ? 'h-11' : 'h-9'}
        >
          {CMS_MESSAGES.navigation.viewSite}
          <HStack className={isPhone ? '' : 'text-secondary'}>
            <CmsIcon name="external" />
          </HStack>
        </HStack>
      </Link>
      {CMS_MENU_GROUPS.map((group) => (
        <MenuGroup
          key={group.title}
          group={group}
          counts={counts}
          onNavigate={onNavigate}
        />
      ))}
      <HStack
        align="center"
        className={`gap-2.5 border-border-strong border-t px-2 pt-2.5 ${isPhone ? 'mt-4' : 'mt-auto'}`}
      >
        <Center className="bg-border-strong size-8 shrink-0 rounded-full">
          <Text type="body" size="xsm" weight="bold" display="block">
            {toInitials(ownerName)}
          </Text>
        </Center>
        <VStack className="min-w-0">
          <Text type="body" weight="semibold" maxLines={1}>
            {ownerName}
          </Text>
          {!isPhone && (
            <Text type="body" size="xsm" color="secondary">
              {COPY.ownerRole}
            </Text>
          )}
        </VStack>
        <HStack className="ml-auto">
          <SignOutButton
            {...(isPhone ? {} : { size: 'sm', variant: 'ghost' })}
          />
        </HStack>
      </HStack>
      <CmsOfflineNote isOnline={isOnline} action="signOut" />
    </>
  )
}

export function CmsBrand({
  onNavigate,
}: {
  onNavigate?: (() => void) | undefined
}) {
  const isPhone = useIsPhoneCms()
  return (
    <Link
      href={CMS_PATHNAME}
      hasUnderline={false}
      color="primary"
      {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
      className={`block ${isPhone ? 'p-1' : 'px-2 pt-1 pb-3'}`}
    >
      <HStack as="span" align="center" className="gap-2.5">
        <HStack
          as="span"
          justify="center"
          align="center"
          className="bg-accent-bg size-9 shrink-0 rounded-full"
          aria-hidden="true"
        >
          <Text type="body" size="sm" weight="bold" className="text-on-accent">
            {COPY.initials}
          </Text>
        </HStack>
        <VStack as="span">
          {/* The boards set it on the body's line, not on its own. */}
          <Text type="body" display="block">
            <Text type="body" size="xsm" color="secondary">
              {COPY.privateLabel}
            </Text>
          </Text>
          <Text
            type="body"
            size="lg"
            weight="semibold"
            display="block"
            className="leading-(--cms-tight-leading)"
          >
            {COPY.siteName}
          </Text>
        </VStack>
      </HStack>
    </Link>
  )
}

function MenuGroup({
  group,
  counts,
  onNavigate,
}: {
  group: (typeof CMS_MENU_GROUPS)[number]
  counts: CmsMenuCounts | undefined
  onNavigate: (() => void) | undefined
}) {
  const titleId = useId()
  return (
    <VStack as="section" aria-labelledby={titleId}>
      <Text
        type="body"
        size="xsm"
        weight="semibold"
        color="secondary"
        id={titleId}
        display="block"
        className="px-2.5 pt-2 pb-1"
      >
        {group.title}
      </Text>
      {group.screens.map((screen) => (
        <MenuItem
          key={screen.href}
          screen={screen}
          count={screen.countKey && counts?.[screen.countKey]}
          onNavigate={onNavigate}
        />
      ))}
    </VStack>
  )
}

function MenuItem({
  screen,
  count,
  onNavigate,
}: {
  screen: (typeof CMS_MENU_GROUPS)[number]['screens'][number]
  count: number | undefined
  onNavigate: (() => void) | undefined
}) {
  const { pathname } = useLocation()
  const isPhone = useIsPhoneCms()
  const countId = useId()
  const isOnIt = isOnScreen(pathname, screen.href)
  return (
    <Link
      href={screen.href}
      hasUnderline={false}
      color="primary"
      weight={isOnIt ? 'semibold' : 'medium'}
      {...(isPhone ? { size: 'lg' as const } : {})}
      {...(onNavigate === undefined ? {} : { onClick: onNavigate })}
      {...(isOnIt ? { 'aria-current': 'page' as const } : {})}
      {...(count === undefined ? {} : { 'aria-describedby': countId })}
      className={`hover:bg-overlay-hover block rounded-md px-2.5 ${isOnIt ? 'bg-overlay-pressed' : ''}`}
    >
      <HStack
        as="span"
        align="center"
        className={`gap-2.5 ${isPhone ? 'h-11' : 'h-8.25'}`}
      >
        <HStack
          as="span"
          aria-hidden="true"
          className={`size-1.5 rounded-full ${isOnIt ? 'bg-(--color-text-primary)' : ''}`}
        >
          {null}
        </HStack>
        {screen.label}
        {count !== undefined && count > 0 && (
          <Text
            type="body"
            size="xsm"
            weight="semibold"
            color="secondary"
            id={countId}
            aria-hidden="true"
            className="ml-auto"
          >
            {count}
          </Text>
        )}
      </HStack>
    </Link>
  )
}

/** Whether the page shows the screen or one of its pages (`/cms/note/…`). */
function isOnScreen(pathname: string, screenHref: string) {
  return (
    pathname === screenHref ||
    (screenHref !== CMS_PATHNAME && pathname.startsWith(`${screenHref}/`))
  )
}
