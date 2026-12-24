/**
 * Copy of the CMS Media screen and of uploads (the CMS is in Italian, see
 * `cms-messages.ts`). Functions take the values they interpolate.
 */
export const CMS_MEDIA_MESSAGES = {
  title: 'Media',
  /** `maxSize` comes from the server's limits. */
  intro: (maxSize: string) =>
    `Immagini e PDF del sito, fino a ${maxSize}. Dalle foto togliamo luogo e dati della fotocamera.`,
  loadFailed: 'Non riesco a leggere i media',
  notConfiguredTitle: 'Archivio R2 non configurato.',
  notConfiguredDescription:
    'Il caricamento resta spento finché il bucket R2 e le sue chiavi non sono impostati (docs/redesign/OWNER-STEPS.md).',
  originalsOnly:
    'Le varianti AVIF/WebP si attivano con Image transformations sul dominio del sito; fino ad allora le immagini sono servite come caricate.',
  upload: {
    button: 'Carica un file',
    inputLabel: 'Carica un’immagine o un PDF',
    dropTitle: 'Trascina qui un’immagine o un PDF',
    /** `types` come from the server's limits. */
    dropHint: (types: string) => `${types}. Il caricamento parte subito.`,
    lastType: (types: string, last: string) => `${types} o ${last}`,
    onlyFirst: 'Un file alla volta: carico solo il primo.',
    typeNotAllowed: (types: string) =>
      `Tipo di file non ammesso: usa ${types}.`,
    tooLarge: (maxSize: string) =>
      `File troppo grande: il limite è ${maxSize}.`,
    uploading: (fileName: string) => `Caricamento di ${fileName}…`,
    recorded: (fileName: string) => `${fileName} caricato.`,
    retry: 'Riprova',
    problems: {
      empty: 'Il file è vuoto.',
      'bad-name': 'Il nome del file non è valido.',
      'bad-size': 'Non riesco a leggere le dimensioni dell’immagine.',
      'not-uploaded': 'Il file non è arrivato all’archivio. Riprova.',
      mismatch: 'L’archivio ha ricevuto un file diverso. Riprova.',
      'not-configured': 'L’archivio R2 non è configurato.',
      'not-stored': 'L’archivio ha rifiutato il file. Riprova.',
      'already-recorded': 'Questo file è già caricato.',
      'reserved-term':
        'Il nome del file contiene un termine riservato. Rinominalo e riprova.',
      interrupted: 'Caricamento interrotto. Riprova.',
      'unreadable-image':
        'Il browser non riesce a leggere questa immagine: esportala di nuovo e riprova.',
    },
  },
  list: {
    label: 'Media caricati',
    emptyTitle: 'Nessun media',
    emptyDescription: 'Carica il primo file.',
    pdf: 'PDF',
    unused: 'Non usato',
    moreUses: (count: number) =>
      count === 1 ? 'e un altro uso' : `e altri ${String(count)} usi`,
    complete: 'Completo',
    altNotNeeded: 'Alt non serve',
    missingItalian: 'Manca: italiano',
    missing: (locales: string) => `Manca: ${locales}`,
    toReview: (locales: string) => `Da rivedere: ${locales}`,
    notSaved: 'Non salvato',
  },
  panel: {
    missingBadge: 'Manca l’alt',
    toReviewBadge: 'Da rivedere',
    completeBadge: 'Completo',
    missingLead: 'Manca il testo alternativo.',
    missingItalian: 'La pagina che usa questa immagine non si può pubblicare.',
    missingOthers:
      'Le pagine con testi in quelle lingue non si possono pubblicare.',
    guidance: 'Descrivi cosa mostra l’immagine, senza numeri.',
    assistantHint:
      'Guarda l’immagine e propone un testo. Non aggiunge numeri: se servono, li prende dalle Fonti.',
    assistantFootnote: 'Ogni modifica resta in bozza finché non pubblichi.',
    otherAssistants: 'Assistente AI per le altre lingue',
    assistantFor: (localeName: string) => `Assistente AI · ${localeName}`,
    fieldLabel: (localeName: string) => `Alt · ${localeName}`,
    fieldMissing: 'Manca',
    fieldToReview: 'Da rivedere',
    fieldComplete: 'Completo',
    saved: 'Salvato',
    markReviewed: 'Segna come rivista',
    markReviewedFor: (localeName: string) =>
      `Segna come rivista: ${localeName}`,
    saveFailed: 'Non salvato. Riprova.',
    emptyRefused:
      'Il testo alternativo non può essere vuoto: descrivi cosa mostra l’immagine.',
    reservedTermRefused:
      'Non salvato: il testo contiene un termine riservato. Riscrivilo senza.',
    count: (length: number, maxLength: number) =>
      `${String(length)} di ${String(maxLength)} caratteri`,
    overLimit: (length: number, maxLength: number) =>
      `${String(length)} di ${String(maxLength)} caratteri: accorcia di ${String(length - maxLength)}.`,
    tooLongField: 'Troppo lungo',
    tooLongBadge: 'Non salvato',
    tooLongLead: (localeName: string) =>
      `L’alt in ${localeName} è troppo lungo.`,
    tooLongBody:
      'Finché non lo accorci non viene salvato, e la pagina che usa l’immagine non si può pubblicare.',
    usagesTitle: 'Dove è usata',
    figureTitle: 'Per inserirla in una nota',
    /** What a note writes to show the image (`::figure`). */
    figureDirective: (mediaId: string) =>
      `::figure[didascalia]{media="${mediaId}"}`,
    copy: 'Copia il codice',
    copied: 'Codice copiato',
    copyFailed: 'Non riesco a copiare: seleziona il codice.',
    open: 'Apri il file',
    unused: 'Non è usata da nessuna parte.',
    fileTitle: 'File',
    replace: 'Sostituisci il file',
    remove: 'Elimina',
    /** Under the file's buttons: what a replace keeps, and why «Elimina» waits. */
    fileNote: (places: number) =>
      `Sostituisci tiene alt, usi e codice. ${
        places === 0
          ? 'Non è usata da nessuna parte: puoi eliminarla.'
          : `È usata in ${places === 1 ? '1 posto' : `${String(places)} posti`}: toglila da lì prima di eliminarla.`
      }`,
    removeTitle: (fileName: string) => `Eliminare ${fileName}?`,
    removeDescription:
      'Il file va nel Cestino con i suoi testi alternativi: da lì puoi ripristinarlo.',
    removeCancel: 'Annulla',
    removeConfirm: 'Elimina il file',
    removeFailed: { lead: 'Eliminazione non riuscita:', text: 'riprova.' },
    /** Used since the panel opened (MediaElimina): the button goes off. */
    removeInUse: (places: number) => ({
      lead: `Nel frattempo è stata usata in ${places === 1 ? '1 posto' : `${String(places)} posti`}:`,
      text: 'toglila da lì prima di eliminarla.',
    }),
  },
  usage: {
    collections: {
      profile: 'Profilo',
      note: 'Nota',
      page: 'Pagina',
      scene: 'Scena',
      project: 'Progetto',
      milestone: 'Tappa',
      appearance: 'Tema e animazioni',
      siteSettings: 'Navigazione e SEO',
    },
    fields: { cvMediaId: 'CV', body: 'testo' },
    /** The `seo.<page>.ogMediaId` field: the image a shared link shows. */
    shareImage: 'condivisione',
    states: { draft: 'bozza', live: 'pubblicato' },
    /** A use in a release set for later: the day and time it goes out. */
    goesOut: (day: string, time: string) => `esce il ${day} alle ${time}`,
  },
  locales: { it: 'Italiano', en: 'English', fr: 'Français', de: 'Deutsch' },
} as const
