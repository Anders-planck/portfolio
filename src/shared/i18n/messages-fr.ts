import type { Messages } from './messages'

export const MESSAGES_FR: Messages = {
  site: {
    name: 'Anders Planck',
    wordmark: 'anders/planck',
    description: 'Frontend et full-stack en TypeScript.',
  },
  navigation: {
    label: 'Navigation principale',
    footerLabel: 'Navigation du site',
    work: 'Projets',
    notes: 'Notes',
    careerPath: 'Parcours',
    cv: 'CV · PDF',
    openMenu: 'Ouvrir le menu',
    closeMenu: 'Fermer le menu',
    menuName: 'Principale',
  },
  language: {
    name: 'Français',
    code: 'FR',
    menuLabel: 'Langue',
    menuButtonLabel: (code) => `Langue: ${code}`,
    menuHint: 'Changer de langue vous laisse sur la même page.',
  },
  translationFallback: {
    title: (shownLanguage) =>
      `Cette page n’est pas encore traduite : vous la lisez en ${shownLanguage}.`,
    description: 'Les menus et la navigation restent dans la langue choisie.',
    languages: { it: 'italien', en: 'anglais', fr: 'français', de: 'allemand' },
  },
  home: {
    emptyTitle: 'La page d’accueil n’est pas encore publiée.',
  },
  homePreview: {
    title: 'Aperçu de l’accueil',
  },
  percorso: {
    blockHint: 'Faites défiler : chaque étape est une face du bloc.',
    title: 'Parcours',
    description:
      'Les étapes de mon parcours : études, entreprises et projets, une étape par face du bloc.',
    emptyTitle: 'Le parcours n’est pas encore publié.',
  },
  metric: {
    unavailable: 'n.d.',
  },
  siteNotice: {
    language: 'Bonjour ! Le site est maintenant en français.',
    offline:
      'Vous êtes hors ligne. Ce que vous avez déjà ouvert reste lisible.',
    idle: 'Si vous faites une pause, moi aussi.',
    awake: 'Me revoilà.',
    close: 'Fermer',
  },
  pageWaiting: {
    title: 'Un instant, ça arrive.',
  },
  pageError: {
    title: 'Quelque chose n’a pas fonctionné.',
    body: 'La page ne s’est pas chargée. Réessayez dans un instant.',
    retry: 'Réessayer',
  },
  immersive: {
    chapterIndexLabel: 'Chapitres',
    chapterNavigationLabel: 'Chapitre',
    previousChapter: 'Chapitre précédent',
    nextChapter: 'Chapitre suivant',
    stageHint:
      'Faites glisser le bloc pour le tourner · défilez pour changer de chapitre',
    blockLabel: 'Bloc',
    blockKeyboardHint:
      'Appuyez sur une face pour l’amener devant ; les flèches gauche et droite tournent le bloc.',
    blockCursorLabel: 'Glisser',
    slabCursorLabel: 'Ouvrir',
    scrollHint: 'Faites défiler pour démonter le bloc',
    slabHint: 'Survolez une plaque, puis cliquez : le projet s’ouvre',
    chapterEyebrow: (chapterNumber, eyebrow) => `${chapterNumber} / ${eyebrow}`,
    chapterIndexStep: (chapterNumber, eyebrow) => `${chapterNumber} ${eyebrow}`,
    chapterPosition: (chapterNumber, lastChapterNumber, eyebrow) =>
      `${chapterNumber} / ${lastChapterNumber} · ${eyebrow}`,
  },
  immersiveDemo: {
    title: 'Démo du moteur immersif',
    description:
      'Une page d’essai du moteur des pages immersives, avec des textes provisoires.',
  },
  notFound: {
    documentTitle: (siteName) => `Page introuvable · ${siteName}`,
    eyebrow: 'Erreur 404',
    title: 'Cette page n’existe pas, ou plus.',
    body: 'Le bloc s’est défait. Revenons là où tout est à sa place.',
    homeLink: 'Retour à l’accueil',
    workLink: 'Voir les projets',
  },
  notes: {
    title: 'Notes',
    intro:
      'Comment je construis du logiciel avec des agents sans en perdre le contrôle, et ce que j’apprends des projets. Écrites en Markdown, en quatre langues quand je les traduis.',
    topics: {
      ai: 'IA',
      mobile: 'Mobile',
      architecture: 'Architecture',
    },
    readingTime: (minutes) => `${minutes} min`,
    cardMeta: (topic, readingTime) => `${topic} · ${readingTime}`,
    readCursor: 'Lire',
    metricVerifiedAt: (date) => `vérifié le ${date}`,
    metricUnavailable: 'donnée indisponible',
  },
  projects: {
    title: 'Projets',
    intro:
      'Les projets sur lesquels j’ai travaillé : ce que j’ai construit, comment, où intervient l’IA et les limites dites clairement.',
    kinds: {
      work: 'Travail',
      'open-source': 'Open source',
      client: 'Client réel',
      personal: 'Projet personnel',
      prototype: 'Prototype',
    },
    stages: {
      production: 'En production',
      development: 'En développement',
      design: 'Spécification et design',
    },
  },
}
