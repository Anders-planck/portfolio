import type { SiteRedirect } from '../../entities/site-settings/site-settings-draft'

export const STATUSES = ['301', '302'] as const

export function toStatus(value: string): SiteRedirect['status'] {
  return value === '302' ? 302 : 301
}
