/**
 * The copy of CMS Traduzioni (ADR 0013: page-only copy lives in its route
 * chunk; the CMS is Italian only).
 */
export const TRANSLATIONS_MESSAGES = {
  title: 'Traduzioni',
  intro:
    'Se cambi l’italiano, la traduzione torna da aggiornare. Dove manca, il sito mostra l’inglese o l’italiano.',
  loadFailed: 'Non riesco a leggere le traduzioni: ricarica la pagina.',
  legend: 'Stati di una traduzione',
  matrix: {
    tableLabel: 'Stato delle traduzioni per contenuto',
    empty: 'Nessun contenuto da tradurre: scrivi prima il testo in italiano.',
    columns: { content: 'Contenuto', source: 'IT' },
    sourceCell: 'originale',
    noFields: '—',
    openCell: (content: string, language: string, state: string) =>
      `Apri ${content} in ${language}: ${state}`,
    collections: {
      profile: 'Profilo e percorso',
      page: 'Home · capitoli',
      scene: 'Home · scena 3D',
      project: 'Progetto',
      note: 'Nota',
      milestone: 'Tappa',
      appearance: 'Tema e animazioni',
      siteSettings: 'Navigazione e SEO',
    },
    untitled: 'senza titolo',
    named: (kind: string, title: string) => `${kind} · ${title}`,
  },
  states: {
    missing: 'Manca',
    'to-review': 'Da rivedere',
    stale: 'Da aggiornare',
    reviewed: 'Rivista',
  },
  cell: {
    allMissing: 'Manca',
    someMissing: (count: number) =>
      count === 1 ? '1 manca' : `${String(count)} mancano`,
    stale: (count: number) =>
      count === 1 ? 'Da aggiornare' : `${String(count)} da aggiornare`,
    toReview: (count: number) => `${String(count)} da rivedere`,
    allReviewed: 'Rivista',
  },
  summary: {
    missing: (count: number) =>
      count === 1 ? '1 testo mancante' : `${String(count)} testi mancanti`,
    stale: (count: number) =>
      count === 1
        ? '1 testo da aggiornare'
        : `${String(count)} testi da aggiornare`,
    toReview: (count: number) =>
      count === 1
        ? '1 testo da rivedere'
        : `${String(count)} testi da rivedere`,
    reviewed: 'tutto rivisto',
  },
  editor: {
    title: (content: string, language: string) => `${content} · ${language}`,
    loadFailed: 'Non riesco a leggere questo contenuto: riprova.',
    gone: 'Questo contenuto non c’è più.',
    nothing: 'Questo contenuto non ha ancora testi in italiano.',
    sourceCaption: 'Italiano · originale',
    copySource: 'Copia l’originale',
    copySourceFor: (field: string) => `Copia l’originale in ${field}`,
    markReviewed: 'Segna come rivista',
    markReviewedFor: (field: string) => `Segna come rivista: ${field}`,
    markAllReviewed: 'Segna tutto come rivisto',
    saved: 'Salvato',
    saveFailed: 'Non salvato: riprova.',
    stale: 'Il contenuto è cambiato altrove: riprova a salvare.',
    refused: 'Questo testo non si può più tradurre da qui.',
    tooLong: 'Il testo è troppo lungo per essere salvato.',
    nothingToMark:
      'Non c’è nulla da segnare come rivisto: scrivi prima la traduzione.',
  },
  glossary: {
    title: 'Glossario del sito',
    loadFailed: 'Non riesco a leggere il glossario: ricarica la pagina.',
    fullRule: 'Regola per intero',
    listLabel: 'Glossario del sito',
    hint: 'L’assistente lo legge prima di ogni traduzione',
    count: (count: number) =>
      count === 1 ? '1 termine' : `${String(count)} termini`,
    keep: 'Non tradurre',
    translate: (en: string, fr: string, de: string) =>
      `EN ${en} · FR ${fr} · DE ${de}`,
    empty: 'Nessun termine nel glossario.',
    remove: 'Rimuovi',
    removeTerm: (term: string) => `Rimuovi ${term}`,
    add: {
      title: 'Aggiungi un termine',
      term: 'Termine',
      rule: 'Regola',
      keep: 'Non tradurre',
      translate: 'Traduzioni',
      en: 'EN',
      fr: 'FR',
      de: 'DE',
      submit: 'Aggiungi al glossario',
    },
    outcomes: {
      saved: 'Termine salvato.',
      'empty-term': 'Scrivi il termine.',
      'too-long': 'Un termine o una traduzione è troppo lungo.',
      'reserved-term': 'Questo testo non può stare nel glossario.',
      'limit-reached': 'Hai raggiunto il numero massimo di termini.',
      failed: 'Non salvato: riprova.',
    },
  },
  languages: { it: 'IT', en: 'EN', fr: 'FR', de: 'DE' },
  languageNames: { en: 'Inglese', fr: 'Francese', de: 'Tedesco' },
} as const
