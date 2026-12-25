import { useQueries } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import { profileDraftQueryOptions } from '../../entities/profile/profile-draft'
import { LOCALES } from '../../shared/i18n/locale'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'
import { loadDisplayWordMeasure } from './load-display-word-measure'
import { toWidestWord, type WidestWord } from './phone-title-fit'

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
  const isDraftFailed = drafts.some((draft) => draft.isError)
  // One string per set of titles, so a new array each render measures nothing.
  const titles = drafts.every((draft) => draft.isSuccess)
    ? [
        ...WORK_TITLES,
        ...drafts.flatMap(({ data }) => [
          data.content.titleLine1,
          data.content.titleLine2,
        ]),
      ].join('\n')
    : undefined
  const [reading, setReading] = useState<PhoneTitleReading>({
    kind: 'reading',
  })

  useEffect(() => {
    if (titles === undefined) {
      return
    }
    let isCurrent = true
    loadDisplayWordMeasure(family).then(
      (measureEm) => {
        if (isCurrent) {
          setReading({
            kind: 'measured',
            widest: toWidestWord(titles.split('\n'), measureEm),
          })
        }
      },
      () => {
        if (isCurrent) {
          setReading({ kind: 'failed' })
        }
      },
    )
    return () => {
      isCurrent = false
    }
  }, [family, titles])

  return isDraftFailed ? { kind: 'failed' } : reading
}
