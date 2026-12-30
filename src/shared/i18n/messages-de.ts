import type { Messages } from './messages'

export const MESSAGES_DE: Messages = {
  site: {
    name: 'Anders Planck',
    wordmark: 'anders/planck',
    description: 'Frontend und Full-Stack in TypeScript.',
  },
  navigation: {
    label: 'Hauptnavigation',
    footerLabel: 'Seitennavigation',
    work: 'Projekte',
    notes: 'Notizen',
    careerPath: 'Werdegang',
    cv: 'CV · PDF',
    openMenu: 'Menü öffnen',
    closeMenu: 'Menü schließen',
    menuName: 'Hauptnavigation',
  },
  language: {
    name: 'Deutsch',
    code: 'DE',
    menuLabel: 'Sprache',
    menuButtonLabel: (code) => `Sprache: ${code}`,
    menuHint: 'Beim Sprachwechsel bleibst du auf derselben Seite.',
  },
  translationFallback: {
    title: (shownLanguage) =>
      `Diese Seite ist noch nicht übersetzt: du liest sie auf ${shownLanguage}.`,
    description: 'Menüs und Navigation bleiben in der gewählten Sprache.',
    languages: {
      it: 'Italienisch',
      en: 'Englisch',
      fr: 'Französisch',
      de: 'Deutsch',
    },
  },
  home: {
    emptyTitle: 'Die Startseite ist noch nicht veröffentlicht.',
  },
  homePreview: {
    title: 'Vorschau der Startseite',
  },
  percorso: {
    blockHint: 'Scrolle: Jede Etappe ist eine Seite des Blocks.',
    title: 'Werdegang',
    description:
      'Die Stationen meines Werdegangs: Studium, Unternehmen und Projekte, eine Station pro Seite des Blocks.',
    emptyTitle: 'Der Werdegang ist noch nicht veröffentlicht.',
  },
  metric: {
    unavailable: 'k. A.',
  },
  siteNotice: {
    language: 'Hallo! Die Seite ist jetzt auf Deutsch.',
    offline:
      'Du bist offline. Was du schon geöffnet hast, kannst du weiter lesen.',
    idle: 'Wenn du Pause machst, mache ich auch eine.',
    awake: 'Da bin ich wieder.',
    close: 'Schließen',
  },
  pageWaiting: {
    title: 'Einen Moment, gleich ist es da.',
  },
  pageError: {
    title: 'Etwas hat nicht funktioniert.',
    body: 'Die Seite wurde nicht geladen. Versuch es gleich noch einmal.',
    retry: 'Erneut versuchen',
  },
  immersive: {
    chapterIndexLabel: 'Kapitel',
    chapterNavigationLabel: 'Kapitelnavigation',
    previousChapter: 'Vorheriges Kapitel',
    nextChapter: 'Nächstes Kapitel',
    stageHint:
      'Block ziehen, um ihn zu drehen · scrollen, um das Kapitel zu wechseln',
    blockLabel: 'Block',
    blockKeyboardHint:
      'Drücke eine Seite, um sie nach vorne zu holen; die Pfeiltasten links und rechts drehen den Block.',
    blockCursorLabel: 'Ziehen',
    slabCursorLabel: 'Öffnen',
    scrollHint: 'Scrollen, um den Block zu zerlegen',
    slabHint: 'Fahre über eine Platte und klicke: Das Projekt öffnet sich',
    chapterEyebrow: (chapterNumber, eyebrow) => `${chapterNumber} / ${eyebrow}`,
    chapterIndexStep: (chapterNumber, eyebrow) => `${chapterNumber} ${eyebrow}`,
    chapterPosition: (chapterNumber, lastChapterNumber, eyebrow) =>
      `${chapterNumber} / ${lastChapterNumber} · ${eyebrow}`,
  },
  immersiveDemo: {
    title: 'Demo der immersiven Engine',
    description:
      'Eine Testseite der Engine für die immersiven Seiten, mit Platzhaltertexten.',
  },
  notFound: {
    documentTitle: (siteName) => `Seite nicht gefunden · ${siteName}`,
    eyebrow: 'Fehler 404',
    title: 'Diese Seite gibt es nicht, oder nicht mehr.',
    body: 'Der Block ist zerfallen. Zurück dorthin, wo alles an seinem Platz ist.',
    homeLink: 'Zur Startseite',
    workLink: 'Zu den Projekten',
  },
  notes: {
    title: 'Notizen',
    intro:
      'Wie ich mit Agenten Software baue, ohne die Kontrolle zu verlieren, und was ich aus Projekten lerne. Geschrieben in Markdown, in vier Sprachen, wenn ich sie übersetze.',
    topics: {
      ai: 'KI',
      mobile: 'Mobile',
      architecture: 'Architektur',
    },
    readingTime: (minutes) => `${minutes} min`,
    cardMeta: (topic, readingTime) => `${topic} · ${readingTime}`,
    readCursor: 'Lesen',
    metricVerifiedAt: (date) => `geprüft am ${date}`,
    metricUnavailable: 'Wert nicht verfügbar',
  },
  projects: {
    title: 'Projekte',
    intro:
      'Die Projekte, an denen ich gearbeitet habe: was ich gebaut habe, wie, wo KI im Spiel ist und die Grenzen klar benannt.',
    kinds: {
      work: 'Arbeit',
      'open-source': 'Open Source',
      client: 'Echter Kunde',
      personal: 'Eigenes Projekt',
      prototype: 'Prototyp',
    },
    stages: {
      production: 'In Produktion',
      development: 'In Entwicklung',
      design: 'Spezifikation und Design',
    },
  },
}
