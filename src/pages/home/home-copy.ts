import type { Locale } from '../../shared/i18n/locale'

/**
 * Copy only Home and its preview show that does not come from Convex
 * (ADR 0013: it loads with their route chunk).
 */
export interface HomeCopy {
  /** The end of a career step still going on: "mar 2026 — oggi". */
  ongoing: string
  /** Under a discipline face: its year and the project it stands for. */
  faceDetail: (year: string, projectTitle: string) => string
  preview: {
    draftNotice: string
    loading: string
    expired: string
    noDraft: string
    failed: string
  }
}

export const HOME_COPY: Record<Locale, HomeCopy> = {
  it: {
    ongoing: 'oggi',
    faceDetail: (year, projectTitle) => `${year} · ${projectTitle}`,
    preview: {
      draftNotice: 'Stai guardando una bozza: il sito pubblico non è cambiato.',
      loading: 'Caricamento dell’anteprima…',
      expired: 'Il link di anteprima è scaduto: aprine uno nuovo dal CMS.',
      noDraft: 'Non c’è nessuna bozza da mostrare.',
      failed: 'L’anteprima non si è caricata.',
    },
  },
  en: {
    ongoing: 'today',
    faceDetail: (year, projectTitle) => `${year} · ${projectTitle}`,
    preview: {
      draftNotice:
        'You are looking at a draft: the public site has not changed.',
      loading: 'Loading the preview…',
      expired: 'This preview link has expired: open a new one from the CMS.',
      noDraft: 'There is no draft to show.',
      failed: 'The preview did not load.',
    },
  },
  fr: {
    ongoing: 'aujourd’hui',
    faceDetail: (year, projectTitle) => `${year} · ${projectTitle}`,
    preview: {
      draftNotice:
        'Vous regardez un brouillon : le site public n’a pas changé.',
      loading: 'Chargement de l’aperçu…',
      expired:
        'Ce lien d’aperçu a expiré : ouvrez-en un nouveau depuis le CMS.',
      noDraft: 'Il n’y a aucun brouillon à montrer.',
      failed: 'L’aperçu ne s’est pas chargé.',
    },
  },
  de: {
    ongoing: 'heute',
    faceDetail: (year, projectTitle) => `${year} · ${projectTitle}`,
    preview: {
      draftNotice:
        'Du siehst einen Entwurf: Die öffentliche Seite hat sich nicht geändert.',
      loading: 'Vorschau wird geladen…',
      expired: 'Dieser Vorschau-Link ist abgelaufen: Öffne im CMS einen neuen.',
      noDraft: 'Es gibt keinen Entwurf zum Anzeigen.',
      failed: 'Die Vorschau wurde nicht geladen.',
    },
  },
}
