import { useQueries } from '@tanstack/react-query'

import { profileDraftQueryOptions } from '../../entities/profile/profile-draft'
import { LOCALES } from '../../shared/i18n/locale'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'
import { toWidestWord, type WidestWord } from './phone-title-fit'
import { useDisplayWordMeasure } from './use-display-word-measure'

/** The /lavori title, the one page title the site draws at 5xl on the phone. */
const WORK_TITLES = LOCALES.map(
  (locale) => toMessagesFromLocale(locale).projects.title,
)

/** Where the measure of the phone's 5xl titles stands. */
export type PhoneTitleReading =
  | { kind: 'reading' }
  | { kind: 'measured'; widest: WidestWord | null }
  | { kind: 'failed' }

/**
 * The widest word of every title the site draws at 5xl on the phone, in
 * `family`: the /lavori title and the Home's (the Profile's two title lines),
 * in every locale.
 */
export function useWidestPhoneTitle(family: string): PhoneTitleReading {
  const drafts = useQueries({
    queries: LOCALES.map((locale) => profileDraftQueryOptions(locale)),
  })
  const measure = useDisplayWordMeasure(family)

  if (measure.kind === 'failed' || drafts.some((draft) => draft.isError)) {
    return { kind: 'failed' }
  }
  if (measure.kind === 'reading' || !drafts.every((draft) => draft.isSuccess)) {
    return { kind: 'reading' }
  }
  const titles = [
    ...WORK_TITLES,
    ...drafts.flatMap(({ data }) => [
      data.content.titleLine1,
      data.content.titleLine2,
    ]),
  ]
  return { kind: 'measured', widest: toWidestWord(titles, measure.measureEm) }
}
