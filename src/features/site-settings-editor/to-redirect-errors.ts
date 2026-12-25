import type { DraftFinding } from '../../entities/release/draft-checks'
import { toFindingText } from '../../entities/release/to-finding-text'
import type { SiteRedirect } from '../../entities/site-settings/site-settings-draft'

/**
 * Why each redirect cannot be published, by position: the first finding on
 * its addresses, while the address it is about is still the one written.
 */
export function toRedirectErrors(
  findings: readonly DraftFinding[],
  redirects: readonly SiteRedirect[],
): (string | null)[] {
  return redirects.map((redirect, position) => {
    const finding = findings.find(({ field, address }) => {
      const [, at, part] = field.split('.')
      return (
        at === String(position) &&
        (part === 'from' || part === 'to') &&
        address === redirect[part]
      )
    })
    return finding === undefined ? null : toFindingText(finding.rule)
  })
}
