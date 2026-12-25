import { useQueries, useQuery } from '@tanstack/react-query'

import { appearanceDraftQueryOptions } from '../../entities/appearance/appearance-draft'
import { profileDraftQueryOptions } from '../../entities/profile/profile-draft'
import {
  isWiderThanPhone,
  toWidestWord,
} from '../../features/theme-editor/phone-title-fit'
import { useDisplayWordMeasure } from '../../features/theme-editor/use-display-word-measure'
import { LOCALES } from '../../shared/i18n/locale'

/** Whether the Home's title lines fit the phone, as far as it is measured. */
export type TitleFit =
  | { kind: 'reading' }
  | { kind: 'failed' }
  | { kind: 'measured'; isTooWide: (line: string) => boolean }

/**
 * Whether a line of the Home's title has a word the phone cannot hold at 5xl,
 * at Tema's scale and in its heading font; measured again when either changes.
 * La larghezza dei titoli si controlla solo nel CMS, perché serve il font; il
 * server non la ricontrolla (features/theme-editor/README.md).
 */
export function useTitleFit(): TitleFit {
  const appearance = useQuery(appearanceDraftQueryOptions())
  const theme = appearance.data?.fields.theme
  const measure = useDisplayWordMeasure(theme?.fonts.heading)

  if (appearance.isError || measure.kind === 'failed') {
    return { kind: 'failed' }
  }
  if (theme === undefined || measure.kind === 'reading') {
    return { kind: 'reading' }
  }
  return {
    kind: 'measured',
    isTooWide: (line) => {
      const widest = toWidestWord([line], measure.measureEm)
      return (
        widest !== null &&
        isWiderThanPhone(widest.widthEm, theme.basePx, theme.ratio)
      )
    },
  }
}

/**
 * How many saved title lines the phone cannot hold, across the locales (a
 * line written the same in two locales is one line to fix); null when the
 * lines could not be measured.
 */
export function useTitleTooWideBlocks(): number | null {
  const fit = useTitleFit()
  const drafts = useQueries({
    queries: LOCALES.map((locale) => profileDraftQueryOptions(locale)),
  })
  if (fit.kind === 'failed') {
    return null
  }
  if (fit.kind === 'reading') {
    return 0
  }
  const lines = drafts.flatMap(({ data }) =>
    data === undefined
      ? []
      : [data.content.titleLine1, data.content.titleLine2],
  )
  return new Set(lines.filter(fit.isTooWide)).size
}
