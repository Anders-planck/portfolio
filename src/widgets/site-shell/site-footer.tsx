import { LayoutFooter } from '@astryxdesign/core/Layout'
import { Link } from '@astryxdesign/core/Link'
import { Stack } from '@astryxdesign/core/Stack'
import { useQuery } from '@tanstack/react-query'

import { publishedCvQueryOptions } from '../../entities/media/published-cv-query-options'
import {
  profileQueryOptions,
  toPublishedProfile,
} from '../../entities/profile/profile-query-options'
import { useSiteSettings } from '../../entities/site-settings/use-site-settings'
import { useReveal } from '../../features/motion/use-reveal'
import { toPathnameInLocale } from '../../shared/i18n/locale'
import { useLocale } from '../../shared/i18n/use-locale'
import { useMessages } from '../../shared/i18n/use-messages'
import { toSectionLabel, toVisibleSections } from './site-sections'

/** Under 1024px every link is a finger high (issue 29). */
const LINK_CLASSES = 'max-lg:inline-flex max-lg:min-h-11 max-lg:items-center'

/**
 * From 1024px the content sits in the header's frame, the background and the
 * line stay full width; the footer's own inline padding gives way to it.
 */
const FRAME_CLASSES = 'lg:px-frame lg:*:px-0'

/**
 * The footer of every page: the wordmark home, the same sections as the
 * header, the published CV, and the contacts and social links of the published Profile (none
 * before it is published, or while it cannot be read). The shell loader
 * fills the Profile query.
 */
export function SiteFooter() {
  const locale = useLocale()
  const { site, navigation } = useMessages()
  const revealRef = useReveal<HTMLDivElement>()
  const profile = toPublishedProfile(useQuery(profileQueryOptions(locale)).data)
  const { data: cv } = useQuery(publishedCvQueryOptions())
  const { menu, labels, isCvButtonVisible } = useSiteSettings()

  return (
    <LayoutFooter
      role="contentinfo"
      label={navigation.footerLabel}
      hasDivider
      className={FRAME_CLASSES}
    >
      <Stack
        ref={revealRef}
        direction="horizontal"
        gap={6}
        align="center"
        justify="between"
        wrap="wrap"
      >
        <Link
          href={toPathnameInLocale('/', locale)}
          color="primary"
          className={LINK_CLASSES}
        >
          {site.wordmark}
        </Link>
        <Stack direction="horizontal" gap={4} wrap="wrap">
          {toVisibleSections(menu).map((section) => (
            <Link
              key={section.path}
              href={toPathnameInLocale(section.path, locale)}
              color="secondary"
              className={LINK_CLASSES}
            >
              {toSectionLabel(section, labels, navigation)}
            </Link>
          ))}
          {!isCvButtonVisible || cv === undefined || cv === null ? null : (
            <Link href={cv.url} color="secondary" className={LINK_CLASSES}>
              {labels.cv.trim() || navigation.cv}
            </Link>
          )}
        </Stack>
        {profile === null ? null : (
          <Stack direction="horizontal" gap={4} wrap="wrap">
            <Link
              href={`mailto:${profile.fields.email}`}
              color="secondary"
              className={LINK_CLASSES}
            >
              {profile.fields.email}
            </Link>
            {profile.fields.links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                color="secondary"
                className={LINK_CLASSES}
              >
                {link.label}
              </Link>
            ))}
          </Stack>
        )}
      </Stack>
    </LayoutFooter>
  )
}
