/** Copy of the Note list's panel and of the note editor (boards Note, Nota). */
export const CMS_NOTE_MESSAGES = {
  status: { draft: 'Bozza', scheduled: 'Programmata', published: 'Pubblicata' },
  panel: {
    openEditor: 'Apri l’editor',
    remove: 'Elimina',
    removeFor: (title: string) => `Elimina ${title}`,
    removeTitle: (title: string) => `Eliminare ${title}?`,
    removeDescription:
      'La nota va nel Cestino con tutte le sue lingue: da lì puoi ripristinarla.',
    removeLive: 'È pubblicata: esce dal sito con la prossima pubblicazione.',
    removeCancel: 'Annulla',
    removeConfirm: 'Elimina la nota',
    removeFailed: { lead: 'Eliminazione non riuscita:', text: 'riprova.' },
    address: 'Indirizzo',
    noAddress: 'nessuno',
    length: 'Lunghezza',
    topic: 'Tema',
    languages: 'Lingue',
    projects: 'Progetti',
    none: 'nessuno',
    stillToWrite: 'Ancora da scrivere',
    stillToWriteHint:
      'Quando c’è del testo, qui compaiono la struttura e i minuti di lettura.',
    projectsFailed: 'Non riesco a leggere i progetti.',
    localesFailed: 'Non riesco a leggere lo stato delle lingue.',
    locale: {
      missing: 'manca',
      review: 'da rivedere',
      unpublished: 'da pubblicare',
      published: 'pubblicata',
      written: 'scritta',
    },
  },
  editor: {
    settings: 'Impostazioni',
    settingsDescription: 'Dove e come compare la nota',
    goToPublication: 'Vai a Pubblicazione',
    publish: 'Pubblica',
    blocks: (count: number) =>
      count === 1 ? '1 blocco' : `${String(count)} blocchi`,
    warnings: (count: number) =>
      count === 1 ? '1 avviso' : `${String(count)} avvisi`,
    slugHelp: (slug: string) =>
      `/note/${slug} · l’indirizzo della versione italiana.`,
    view: 'Vista',
    write: 'Scrivi',
    preview: 'Anteprima',
    toolbar: 'Inserisci nel testo',
    tools: {
      h2: { sign: 'H2', name: 'H2, titolo di sezione' },
      h3: { sign: 'H3', name: 'H3, titolo piccolo' },
      quote: { sign: '«»', name: 'Citazione' },
      list: { sign: '•', name: 'Elenco' },
      code: { sign: '</>', name: 'Codice' },
      case: { sign: 'Caso', name: 'Caso' },
      metric: { sign: 'Numero', name: 'Numero' },
      figure: { sign: 'Immagine', name: 'Immagine' },
    },
    assistant: {
      body: 'Assistente per il testo',
      summary: 'Assistente per la sintesi',
      title: 'Assistente per il titolo',
      field: (name: string) => `Campo: ${name}`,
      hint: 'Riscrive, chiarisce, trova ripetizioni o verifica il campo in cui stai scrivendo.',
      summaryModes: {
        rewrite: 'Riscrivi la sintesi',
        shorten: 'Accorcia la sintesi',
        clarity: 'Rendi più chiara la sintesi',
      },
    },
    publishedOn: (date: string) => `Pubblicata il ${date}`,
    notPublished: 'Non ancora pubblicata',
    noBlocks: 'Nessun blocco',
    dateAndTime: 'Giorno e ora',
    /** The same text changed in another tab (NotaConflitto). */
    conflict: {
      nouns: {
        title: 'titolo',
        summary: 'sintesi',
        body: 'testo',
      },
      changed: {
        title: (time: string) =>
          `Il titolo è cambiato in un’altra scheda alle ${time}.`,
        summary: (time: string) =>
          `La sintesi è cambiata in un’altra scheda alle ${time}.`,
        body: (time: string) =>
          `Il testo è cambiato in un’altra scheda alle ${time}.`,
      },
      theirs: (text: string) => `Lì dice: «${text}»`,
      keepMine: 'Tieni il mio',
      takeTheirs: 'Prendi l’altro',
    },
  },
} as const
