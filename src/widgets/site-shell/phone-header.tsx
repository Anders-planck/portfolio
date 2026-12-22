import { DropdownMenu, DropdownMenuItem } from '@astryxdesign/core/DropdownMenu'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useState } from 'react'

import { toPathnameInLocale } from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { LanguageMenu } from './language-menu'

interface PhoneMenuLink {
  href: string
  label: string
}

/** The menu icons of the mobile boards: three lines, and the cross. */
const MENU_PATH = 'M4 7h16M4 12h16M4 17h16'
const CLOSE_PATH = 'M6 6l12 12M18 6 6 18'

const ITEM_CLASSES = 'min-h-11 rounded-md px-3 py-0'

function MenuIcon({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
      className="size-5 shrink-0"
    >
      <path d={isOpen ? CLOSE_PATH : MENU_PATH} />
    </svg>
  )
}

/**
 * The header under 1024px (mobile boards): the wordmark, the language chip
 * and the menu with the sections and the CV.
 */
export function PhoneHeader({
  sections,
  cvLink,
}: {
  sections: readonly (PhoneMenuLink & { isCurrent: boolean })[]
  cvLink: PhoneMenuLink | null
}) {
  const locale = useLocale()
  const { site, navigation } = useMessages()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  return (
    <Stack
      direction="horizontal"
      align="center"
      gap={2}
      className="w-full border-b border-border bg-body px-4 py-3 lg:hidden"
    >
      <Link
        href={toPathnameInLocale('/', locale)}
        color="primary"
        className="flex min-h-11 flex-1 items-center no-underline"
      >
        <Text
          size="lg"
          weight="bold"
          className="font-extrabold tracking-wordmark"
        >
          {site.wordmark}
        </Text>
      </Link>
      <LanguageMenu isPhone />
      <DropdownMenu
        // A trigger of its own, so the menu keeps its name while the button's
        // says what a press does.
        renderTrigger={(triggerProps) => (
          <IconButton
            {...triggerProps}
            label={isMenuOpen ? navigation.closeMenu : navigation.openMenu}
            icon={<MenuIcon isOpen={isMenuOpen} />}
            variant="primary"
            className="size-11 rounded-md [&_svg]:size-5"
          />
        )}
        aria-label={navigation.menuName}
        menuWidth="var(--width-phone-menu)"
        alignment="end"
        isMenuOpen={isMenuOpen}
        onOpenChange={setIsMenuOpen}
        className="mt-4"
      >
        {sections.map((section) => (
          <DropdownMenuItem
            key={section.href}
            href={section.href}
            label={
              <Text
                weight={section.isCurrent ? 'semibold' : 'normal'}
                color={section.isCurrent ? 'primary' : 'secondary'}
              >
                {section.label}
              </Text>
            }
            aria-current={section.isCurrent ? 'page' : undefined}
            className={`${ITEM_CLASSES} ${section.isCurrent ? 'bg-neutral' : ''}`}
          />
        ))}
        {cvLink === null ? null : (
          <DropdownMenuItem
            href={cvLink.href}
            label={
              <Text
                weight="semibold"
                color="inherit"
                className="block w-full text-center text-on-accent"
              >
                {cvLink.label}
              </Text>
            }
            className="mt-2 min-h-11 rounded-full bg-accent-bg py-0"
          />
        )}
      </DropdownMenu>
    </Stack>
  )
}
