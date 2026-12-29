import { useHeldBackState } from '../../entities/draft/leave-guard'
import { SOURCES_MESSAGES } from './sources-messages'

const MESSAGES = SOURCES_MESSAGES.manualCount

/**
 * The fields holding text they reject, and what to say of each. Leaving the
 * screen with one asks first: that text is not in the count.
 */
export function useWrongFields() {
  const wrong = useHeldBackState(
    { isValueWrong: false, isDayWrong: false },
    ({ isValueWrong, isDayWrong }) => isValueWrong || isDayWrong,
  )
  const { isValueWrong, isDayWrong } = wrong.value
  const wrongFields = [
    ...(isValueWrong ? [MESSAGES.wrongValue] : []),
    ...(isDayWrong ? [MESSAGES.wrongDay] : []),
  ]
  return {
    wrongFields,
    setIsValueWrong: (isWrong: boolean) => {
      wrong.set({ ...wrong.read(), isValueWrong: isWrong })
    },
    setIsDayWrong: (isWrong: boolean) => {
      wrong.set({ ...wrong.read(), isDayWrong: isWrong })
    },
  }
}
