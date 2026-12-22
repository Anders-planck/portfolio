import { createContext } from 'react'

/** Where the shell puts an open panel: a column beside the screen. */
export const CmsPanelSlot = createContext<HTMLElement | null>(null)
