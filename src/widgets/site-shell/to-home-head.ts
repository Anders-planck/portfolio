import { BUILT_IN_SEO } from '../../shared/i18n/to-built-in-seo'
import { readSeo, readShellData } from './read-seo'
import { toPageHead } from './to-page-head'
import { toPersonScripts } from './to-person-scripts'

/** Home's head: its SEO and, unless the owner switched it off, the Person. */
export function toHomeHead(
  pathname: string,
  matches: Parameters<typeof readSeo>[0],
  person: Parameters<typeof toPersonScripts>[0],
) {
  const head = toPageHead(pathname, BUILT_IN_SEO.home, {
    seo: readSeo(matches, 'home'),
  })
  const shell = readShellData(matches)
  return shell?.settings.isPersonDataEnabled === true
    ? {
        ...head,
        scripts: toPersonScripts(person, shell.siteOrigin.canonicalOrigin),
      }
    : head
}
