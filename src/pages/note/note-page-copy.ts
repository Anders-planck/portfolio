import type { Locale } from '../../shared/i18n/locale'

/** The Nota page's own copy, kept in its route chunk (ADR 0013). */
export interface NotePageCopy {
  backToNotes: string
  outlineLabel: string
  progressLabel: string
  nextNote: string
  alsoIn: string
  endingTitle: string
  endingLine: string
  moreNotes: string
}

export const NOTE_PAGE_COPY: Record<Locale, NotePageCopy> = {
  it: {
    backToNotes: 'Tutte le note',
    outlineLabel: 'In questa nota',
    progressLabel: 'Avanzamento della lettura',
    nextNote: 'Prossima nota',
    alsoIn: 'Disponibile anche in',
    endingTitle: 'Tu come lo fai?',
    endingLine: 'Se lavori in un altro modo, raccontamelo.',
    moreNotes: 'Altre note',
  },
  en: {
    backToNotes: 'All notes',
    outlineLabel: 'In this note',
    progressLabel: 'Reading progress',
    nextNote: 'Next note',
    alsoIn: 'Also available in',
    endingTitle: 'How do you do it?',
    endingLine: 'If you work another way, tell me about it.',
    moreNotes: 'More notes',
  },
  fr: {
    backToNotes: 'Toutes les notes',
    outlineLabel: 'Dans cette note',
    progressLabel: 'Progression de la lecture',
    nextNote: 'Note suivante',
    alsoIn: 'Aussi disponible en',
    endingTitle: 'Et vous, comment faites-vous ?',
    endingLine: 'Si vous travaillez autrement, racontez-le-moi.',
    moreNotes: 'Autres notes',
  },
  de: {
    backToNotes: 'Alle Notizen',
    outlineLabel: 'In dieser Notiz',
    progressLabel: 'Lesefortschritt',
    nextNote: 'Nächste Notiz',
    alsoIn: 'Auch verfügbar auf',
    endingTitle: 'Wie machst du das?',
    endingLine: 'Wenn du anders arbeitest, erzähl mir davon.',
    moreNotes: 'Weitere Notizen',
  },
}
