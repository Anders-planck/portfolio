import type { Locale } from '../../shared/i18n/locale'

/**
 * Copy only a project page shows that does not come from Convex (ADR 0013:
 * it loads with the page's route chunk).
 */
export interface ProjectPageCopy {
  breadcrumbLabel: string
  /** The end of a period still going on: "mar 2026 — oggi". */
  ongoing: string
  /** The chapters' eyebrows, and the Block's face names for chapters 1–4. */
  chapters: {
    opening: string
    problem: string
    architecture: string
    ai: string
    limits: string
    next: string
  }
  headings: { architecture: string; ai: string; limits: string }
  /** The eyebrows after their number: "01 · Il problema". */
  eyebrows: {
    problem: string
    architecture: string
    ai: string
    limits: string
    next: string
  }
  aiInProduct: string
  aiInDevelopment: string
  /** In place of the product part of the AI section of a reserved project. */
  aiProductReserved: string
  learned: string
  links: { label: string; repo: string; npm: string; live: string }
  /** "n / N": the project's place among the shown projects. */
  position: (index: string, total: string) => string
  /** Under the Block while it is opened into layers. */
  layersHint: string
  statsLabel: string
  /** Under the figures: when they were last checked. */
  verifiedOn: (date: string) => string
  /** The source of the figures and when they were checked. */
  sourceOn: (source: string, date: string) => string
  /** The button to the next project, whose title stands above it. */
  openNext: string
  allWork: string
  /** Before the previous project's title. */
  previous: string
  nextProject: string
  /** What the cursor ring says over the way to the next project. */
  cursorOpen: string
}

export const PROJECT_PAGE_COPY: Record<Locale, ProjectPageCopy> = {
  it: {
    breadcrumbLabel: 'Percorso di navigazione',
    ongoing: 'oggi',
    chapters: {
      opening: 'Apertura',
      problem: 'Problema',
      architecture: 'Architettura',
      ai: 'AI',
      limits: 'Limiti',
      next: 'Prossimo',
    },
    headings: {
      architecture: 'Come è fatto',
      ai: "Dove c'è l'AI, e dove no",
      limits: 'Detto chiaro',
    },
    eyebrows: {
      problem: 'Il problema',
      architecture: 'Architettura',
      ai: 'AI',
      limits: 'Limiti e lezioni',
      next: 'Prossimo progetto',
    },
    aiInProduct: 'Nel prodotto',
    aiInDevelopment: 'Nello sviluppo',
    aiProductReserved: 'Non ne parlo: riguarda il prodotto, che è riservato.',
    learned: 'Cosa ho imparato',
    links: {
      label: 'Link del progetto',
      repo: 'Repository',
      npm: 'Pacchetto npm',
      live: 'Sito online',
    },
    position: (index, total) => `${index} / ${total}`,
    statsLabel: 'In breve',
    verifiedOn: (date) => `verificato il ${date}`,
    sourceOn: (source, date) => `${source}, al ${date}.`,
    openNext: 'Apri il progetto →',
    allWork: 'Tutti i lavori',
    previous: 'Precedente',
    layersHint: 'Passa su uno strato per trovarlo nell’elenco',
    nextProject: 'Lavoro successivo',
    cursorOpen: 'Apri',
  },
  en: {
    breadcrumbLabel: 'Breadcrumb',
    ongoing: 'today',
    chapters: {
      opening: 'Opening',
      problem: 'Problem',
      architecture: 'Architecture',
      ai: 'AI',
      limits: 'Limits',
      next: 'Next',
    },
    headings: {
      architecture: 'How it is built',
      ai: 'Where AI is, and where it is not',
      limits: 'Plainly said',
    },
    eyebrows: {
      problem: 'The problem',
      architecture: 'Architecture',
      ai: 'AI',
      limits: 'Limits and lessons',
      next: 'Next project',
    },
    aiInProduct: 'In the product',
    aiInDevelopment: 'In development',
    aiProductReserved:
      'I do not talk about it: it concerns the product, which is reserved.',
    learned: 'What I learned',
    links: {
      label: 'Project links',
      repo: 'Repository',
      npm: 'npm package',
      live: 'Live site',
    },
    position: (index, total) => `${index} / ${total}`,
    statsLabel: 'At a glance',
    verifiedOn: (date) => `checked on ${date}`,
    sourceOn: (source, date) => `${source}, as of ${date}.`,
    openNext: 'Open the project →',
    allWork: 'All work',
    previous: 'Previous',
    layersHint: 'Point at a layer to find it in the list',
    nextProject: 'Next project',
    cursorOpen: 'Open',
  },
  fr: {
    breadcrumbLabel: 'Fil d’Ariane',
    ongoing: 'aujourd’hui',
    chapters: {
      opening: 'Ouverture',
      problem: 'Problème',
      architecture: 'Architecture',
      ai: 'IA',
      limits: 'Limites',
      next: 'Suivant',
    },
    headings: {
      architecture: 'Comment c’est fait',
      ai: 'Où il y a de l’IA, et où il n’y en a pas',
      limits: 'Dit clairement',
    },
    eyebrows: {
      problem: 'Le problème',
      architecture: 'Architecture',
      ai: 'IA',
      limits: 'Limites et leçons',
      next: 'Projet suivant',
    },
    aiInProduct: 'Dans le produit',
    aiInDevelopment: 'Dans le développement',
    aiProductReserved:
      'Je n’en parle pas : cela concerne le produit, qui est réservé.',
    learned: 'Ce que j’ai appris',
    links: {
      label: 'Liens du projet',
      repo: 'Dépôt',
      npm: 'Paquet npm',
      live: 'Site en ligne',
    },
    position: (index, total) => `${index} / ${total}`,
    statsLabel: 'En bref',
    verifiedOn: (date) => `vérifié le ${date}`,
    sourceOn: (source, date) => `${source}, au ${date}.`,
    openNext: 'Ouvrir le projet →',
    allWork: 'Tous les projets',
    previous: 'Précédent',
    layersHint: 'Survolez une couche pour la trouver dans la liste',
    nextProject: 'Projet suivant',
    cursorOpen: 'Ouvrir',
  },
  de: {
    breadcrumbLabel: 'Brotkrumennavigation',
    ongoing: 'heute',
    chapters: {
      opening: 'Auftakt',
      problem: 'Problem',
      architecture: 'Architektur',
      ai: 'KI',
      limits: 'Grenzen',
      next: 'Nächstes',
    },
    headings: {
      architecture: 'So ist es gebaut',
      ai: 'Wo KI im Spiel ist, und wo nicht',
      limits: 'Klar gesagt',
    },
    eyebrows: {
      problem: 'Das Problem',
      architecture: 'Architektur',
      ai: 'KI',
      limits: 'Grenzen und Lehren',
      next: 'Nächstes Projekt',
    },
    aiInProduct: 'Im Produkt',
    aiInDevelopment: 'In der Entwicklung',
    aiProductReserved:
      'Darüber spreche ich nicht: Es betrifft das Produkt, und das ist vertraulich.',
    learned: 'Was ich gelernt habe',
    links: {
      label: 'Projektlinks',
      repo: 'Repository',
      npm: 'npm-Paket',
      live: 'Live-Seite',
    },
    position: (index, total) => `${index} / ${total}`,
    statsLabel: 'Auf einen Blick',
    verifiedOn: (date) => `geprüft am ${date}`,
    sourceOn: (source, date) => `${source}, Stand ${date}.`,
    openNext: 'Projekt öffnen →',
    allWork: 'Alle Projekte',
    previous: 'Zurück',
    layersHint: 'Zeigen Sie auf eine Schicht, um sie in der Liste zu finden',
    nextProject: 'Nächstes Projekt',
    cursorOpen: 'Öffnen',
  },
}
