import { useCallback } from 'react'

import { useMessages } from '../../shared/i18n/use-messages'
import {
  type RenderedText,
  toPlainTextFromRenderedText,
} from './to-plain-text-from-rendered-text'

/**
 * Reads rendered prose as the text a reader sees, with the page locale's
 * label where a figure is unavailable.
 */
export function usePlainText(): (text: RenderedText) => string {
  const { metric } = useMessages()
  return useCallback(
    (text: RenderedText) =>
      toPlainTextFromRenderedText(text, metric.unavailable),
    [metric.unavailable],
  )
}
