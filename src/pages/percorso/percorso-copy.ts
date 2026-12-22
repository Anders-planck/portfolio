import type { Locale } from '../../shared/i18n/locale'

/**
 * The words only Percorso shows around the owner's content (ADR 0013): the
 * eyebrows of its opening and closing chapters, the skills labels, the
 * word for a step that has not ended and the link to the work.
 */
export interface PercorsoCopy {
  openingEyebrow: string
  closingEyebrow: string
  closingTitle: string
  /** Under the closing title: what the skills and languages are. */
  skills: { frontend: string; backend: string; infra: string }
  /** Names the figures of the opening chapter. */
  statsLabel: string
  /** What the cursor ring says over the way to the work. */
  cursorOpen: string
  /** The end of a step that is still going on. */
  ongoing: string
  workLink: string
}

export const PERCORSO_COPY: Record<Locale, PercorsoCopy> = {
  it: {
    openingEyebrow: 'Percorso',
    closingEyebrow: 'Competenze e lingue',
    closingTitle: 'Cosa porto con me',
    skills: { frontend: 'Frontend', backend: 'Backend', infra: 'Infra' },
    statsLabel: 'In breve',
    cursorOpen: 'Apri',
    ongoing: 'oggi',
    workLink: 'Guarda i lavori →',
  },
  en: {
    openingEyebrow: 'Career path',
    closingEyebrow: 'Skills and languages',
    closingTitle: 'What I bring with me',
    skills: { frontend: 'Frontend', backend: 'Backend', infra: 'Infra' },
    statsLabel: 'At a glance',
    cursorOpen: 'Open',
    ongoing: 'today',
    workLink: 'See the work →',
  },
  fr: {
    openingEyebrow: 'Parcours',
    closingEyebrow: 'Compétences et langues',
    closingTitle: 'Ce que j’emporte avec moi',
    skills: { frontend: 'Frontend', backend: 'Backend', infra: 'Infra' },
    statsLabel: 'En bref',
    cursorOpen: 'Ouvrir',
    ongoing: 'aujourd’hui',
    workLink: 'Voir les projets →',
  },
  de: {
    openingEyebrow: 'Werdegang',
    closingEyebrow: 'Kompetenzen und Sprachen',
    closingTitle: 'Was ich mitbringe',
    skills: { frontend: 'Frontend', backend: 'Backend', infra: 'Infra' },
    statsLabel: 'Auf einen Blick',
    cursorOpen: 'Öffnen',
    ongoing: 'heute',
    workLink: 'Projekte ansehen →',
  },
}
