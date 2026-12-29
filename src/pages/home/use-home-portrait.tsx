import { Stack } from '@astryxdesign/core/Stack'
import { useCallback, useEffect, useState } from 'react'

import type { HomeSection } from '../../entities/home/home-query-options'
import { Ritratto, type RitrattoGesture } from '../../shared/ui/ritratto'

/** Each chapter's gesture and height in rem (board Home, `fai.py`). */
const HOME_PORTRAITS: Record<
  HomeSection['kind'],
  { gesture: RitrattoGesture; heightRem: number }
> = {
  profile: { gesture: 'lavora', heightRem: 18 },
  faces: { gesture: 'numeri', heightRem: 21 },
  projects: { gesture: 'indica', heightRem: 13 },
  page: { gesture: 'scrive', heightRem: 18 },
  milestones: { gesture: 'mappa', heightRem: 15.5 },
  contacts: { gesture: 'ciao', heightRem: 26 },
}

/**
 * The Home's portrait, chapter by chapter; once the reader writes (a
 * `mailto:` link), the contacts' greeting turns into the letter.
 */
export function useHomePortrait(kinds: readonly HomeSection['kind'][]) {
  const [hasWritten, setHasWritten] = useState(false)
  useEffect(() => {
    const noteWriting = (event: MouseEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest('a[href^="mailto:"]')
      ) {
        setHasWritten(true)
      }
    }
    document.addEventListener('click', noteWriting)
    return () => {
      document.removeEventListener('click', noteWriting)
    }
  }, [])
  return useCallback(
    (chapterIndex: number) => {
      const kind = kinds[chapterIndex]
      if (kind === undefined) {
        return null
      }
      const { gesture, heightRem } = HOME_PORTRAITS[kind]
      const shownGesture = kind === 'contacts' && hasWritten ? 'posta' : gesture
      return (
        <Stack className="absolute bottom-0 left-frame">
          <Ritratto
            key={shownGesture}
            gesture={shownGesture}
            heightRem={heightRem}
          />
        </Stack>
      )
    },
    [kinds, hasWritten],
  )
}
