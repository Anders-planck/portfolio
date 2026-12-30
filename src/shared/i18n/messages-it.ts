import type { Messages } from './messages'

export const MESSAGES_IT: Messages = {
  site: {
    name: 'Anders Planck',
    wordmark: 'anders/planck',
    description: 'Frontend e full-stack in TypeScript.',
  },
  navigation: {
    label: 'Navigazione principale',
    footerLabel: 'Navigazione del sito',
    work: 'Lavori',
    notes: 'Note',
    careerPath: 'Percorso',
    cv: 'CV · PDF',
    openMenu: 'Apri il menu',
    closeMenu: 'Chiudi il menu',
    menuName: 'Principale',
  },
  language: {
    name: 'Italiano',
    code: 'IT',
    menuLabel: 'Lingua',
    menuButtonLabel: (code) => `Lingua: ${code}`,
    menuHint: 'Cambiando lingua resti sulla stessa pagina.',
  },
  translationFallback: {
    title: (shownLanguage) =>
      `Questa pagina non è ancora tradotta: la leggi in ${shownLanguage}.`,
    description: 'Menu e navigazione restano nella lingua che hai scelto.',
    languages: { it: 'italiano', en: 'inglese', fr: 'francese', de: 'tedesco' },
  },
  home: {
    emptyTitle: 'La home non è ancora pubblicata.',
  },
  homePreview: {
    title: 'Anteprima della home',
  },
  percorso: {
    blockHint: 'Scorri: ogni tappa è una faccia del blocco.',
    title: 'Percorso',
    description:
      'Le tappe del mio percorso: studi, aziende e progetti, una tappa per ogni faccia del blocco.',
    emptyTitle: 'Il percorso non è ancora pubblicato.',
  },
  metric: {
    unavailable: 'n/d',
  },
  siteNotice: {
    language: 'Ciao! Ora il sito è in italiano.',
    offline: 'Sei senza rete. Quello che hai già aperto si legge ancora.',
    idle: 'Se ti fermi tu, mi fermo anch’io.',
    awake: 'Eccomi, ci sono.',
    close: 'Chiudi',
  },
  pageWaiting: {
    title: 'Un attimo, sta arrivando.',
  },
  pageError: {
    title: 'Qualcosa non ha funzionato.',
    body: 'La pagina non si è caricata. Riprova tra poco.',
    retry: 'Riprova',
  },
  immersive: {
    chapterIndexLabel: 'Capitoli',
    chapterNavigationLabel: 'Capitolo',
    previousChapter: 'Capitolo precedente',
    nextChapter: 'Capitolo successivo',
    stageHint: 'Trascina il blocco per girarlo · scorri per cambiare capitolo',
    blockLabel: 'Blocco',
    blockKeyboardHint:
      'Premi una faccia per portarla davanti; le frecce sinistra e destra girano il blocco.',
    blockCursorLabel: 'Trascina',
    slabCursorLabel: 'Apri',
    scrollHint: 'Scorri per smontare il blocco',
    slabHint: 'Passa sopra una lastra, poi clicca: si apre il progetto',
    chapterEyebrow: (chapterNumber, eyebrow) => `${chapterNumber} / ${eyebrow}`,
    chapterIndexStep: (chapterNumber, eyebrow) => `${chapterNumber} ${eyebrow}`,
    chapterPosition: (chapterNumber, lastChapterNumber, eyebrow) =>
      `${chapterNumber} / ${lastChapterNumber} · ${eyebrow}`,
  },
  immersiveDemo: {
    title: 'Demo del motore immersivo',
    description:
      'Pagina di prova del motore delle pagine immersive, con testi segnaposto.',
  },
  notFound: {
    documentTitle: (siteName) => `Pagina non trovata · ${siteName}`,
    eyebrow: 'Errore 404',
    title: 'Questa pagina non esiste, o non più.',
    body: 'Il blocco si è smontato. Torniamo dove le cose sono al loro posto.',
    homeLink: 'Torna alla home',
    workLink: 'Vai ai lavori',
  },
  notes: {
    title: 'Note',
    intro:
      'Come costruisco software con gli agenti senza perdere il controllo, e cosa imparo dai progetti. Scritte in Markdown, in quattro lingue quando le traduco.',
    topics: {
      ai: 'AI',
      mobile: 'Mobile',
      architecture: 'Architettura',
    },
    readingTime: (minutes) => `${minutes} min`,
    cardMeta: (topic, readingTime) => `${topic} · ${readingTime}`,
    readCursor: 'Leggi',
    metricVerifiedAt: (date) => `verificato il ${date}`,
    metricUnavailable: 'dato non disponibile',
  },
  projects: {
    title: 'Lavori',
    intro:
      'I progetti su cui ho lavorato: cosa ho costruito, come, dove c’è l’AI e i limiti detti chiaro.',
    kinds: {
      work: 'Lavoro',
      'open-source': 'Open source',
      client: 'Cliente reale',
      personal: 'Progetto mio',
      prototype: 'Prototipo',
    },
    stages: {
      production: 'In produzione',
      development: 'In sviluppo',
      design: 'Specifica e design',
    },
  },
}
