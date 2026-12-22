import { useEffect, useState } from 'react'

/** An entry is being read once its heading passes this share of the screen. */
const READING_LINE = 0.3

/**
 * The Outline entry being read (mockup Nota): the last one whose heading has
 * passed the reading line, else the first. The Outline's own spy marks a
 * heading only once it reaches the top, later than the mockup does.
 */
export function useActiveEntry(ids: readonly string[]): string | undefined {
  const [active, setActive] = useState(ids[0])
  const names = ids.join(' ')

  useEffect(() => {
    const measure = () => {
      const entries = names.split(' ')
      const passed = entries.filter((id) => {
        const heading = document.getElementById(id)
        return (
          heading !== null &&
          heading.getBoundingClientRect().top <
            window.innerHeight * READING_LINE
        )
      })
      setActive(passed.at(-1) ?? entries[0])
    }
    measure()
    window.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [names])

  return active
}
