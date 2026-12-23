/**
 * The copy of the CMS (DATA-05). The CMS is for the owner only and is not
 * localized, so it has one Italian catalog; the site's locales do not apply.
 */
export const CMS_MESSAGES = {
  documentTitle: 'CMS · Anders Planck',
  brand: 'CMS',
  shellFrame: {
    privateLabel: 'CMS · privato',
    siteName: 'anders/planck',
    initials: 'a/p',
    ownerRole: 'Proprietario',
    skipToContent: 'Vai al contenuto',
    openMenu: 'Apri il menu',
    closeMenu: 'Chiudi il menu',
    drafts: (count: number) =>
      count === 1
        ? '1 modifica in bozza.'
        : `${String(count)} modifiche in bozza.`,
    draftsDetail: 'Il sito pubblico non è ancora cambiato.',
    review: 'Rivedi',
    reviewAndPublish: 'Rivedi e pubblica',
  },
  navigation: {
    content: 'Contenuti',
    site: 'Sito',
    quality: 'Qualità',
    publishing: 'Pubblicazione',
    overview: 'Panoramica',
    profile: 'Profilo',
    projects: 'Progetti',
    pages: 'Pagine e capitoli',
    scene: 'Scena 3D',
    motion: 'Animazioni e cursore',
    theme: 'Tema e tipografia',
    navigation: 'Navigazione e SEO',
    media: 'Media',
    notes: 'Note',
    sources: 'Fonti dei numeri',
    rules: 'Regole di pubblicazione',
    translations: 'Traduzioni',
    viewSite: 'Vedi il sito',
    publish: 'Pubblica',
    history: 'Cronologia',
    trash: 'Cestino',
    activity: 'Attività',
    sessions: 'Accessi',
  },
  /** The locale of the copy an editor shows (the CMS itself is Italian). */
  locale: {
    label: 'Lingua dei testi',
    names: { it: 'IT', en: 'EN', fr: 'FR', de: 'DE' },
  },
  access: {
    title: 'Accedi per modificare il sito',
    description: 'Solo il proprietario del sito può entrare nel CMS.',
    signInWithGithub: 'Accedi con GitHub',
    mark: 'a/p',
    backToSite: 'Torna al sito',
    notOwnerTitle: 'Questo account non può entrare nel CMS',
    notOwnerDescription:
      'Accedi con l’account GitHub del proprietario del sito.',
    cancelledTitle: 'Accesso annullato',
    expiredTitle: 'L’accesso è scaduto: riprova.',
    failedTitle: 'Accesso non riuscito: riprova.',
    signOut: 'Esci',
  },
  shell: {
    loading: 'Caricamento del CMS…',
    errorTitle: 'Il CMS non risponde',
    errorDescription: 'Ricarica la pagina tra qualche istante.',
  },
  profile: {
    title: 'Profilo',
    description: 'Alimenta Home, Percorso e CV',
    loading: 'Caricamento della bozza…',
    whoSection: 'Chi sei',
    publish: 'Pubblica il profilo',
    heroSummary: (title: string, isAvailable: boolean) =>
      `«${title}» · ${isAvailable ? 'disponibile' : 'non disponibile'}`,
    heroDescription: 'La prima cosa che si legge',
    heroPreview: 'Così appare',
    contactDescription: 'In fondo alla home e nel CV',
    skillsDescription: 'Come nel CV',
    skillsSummary: 'Frontend, backend, infra',
    noContacts: 'Nessun contatto',
    noCv: 'Nessun CV',
    noPdfLead: 'Nessun PDF in Media.',
    noPdfLink: 'Caricalo lì',
    noPdfRest: ': poi il pulsante «CV · PDF» compare sul sito.',
    errorTitle: 'Non riesco a leggere la bozza',
    heroSection: 'Hero della home',
    contactSection: 'Contatti e link',
    skillsSection: 'Competenze e lingue',
    fields: {
      statusLabel: 'Etichetta di stato',
      availabilityLabel: 'Nome accessibile del pallino «disponibile»',
      isAvailable: 'Mostra il pallino «disponibile»',
      titleLine1: 'Titolo · riga 1',
      titleLine2: 'Titolo · riga 2',
      subtitle: 'Sottotitolo',
      name: 'Nome',
      email: 'Email',
      contactLabel: 'Testo del pulsante di contatto',
      frontend: 'Frontend',
      backend: 'Backend',
      infra: 'Infra',
      languages: 'Lingue',
    },
    cv: {
      label: 'CV',
      description:
        'Il PDF a cui portano i pulsanti «CV» del sito, scelto tra i file in Media.',
      placeholder: 'Nessun CV',
      loading: 'Caricamento dei PDF…',
      loadFailed: 'Non riesco a leggere i PDF in Media: ricarica la pagina.',
      empty: 'Nessun PDF in Media: caricalo lì.',
    },
    links: {
      title: 'Link social',
      label: 'Etichetta',
      href: 'Indirizzo',
      labelOf: (position: number) => `Etichetta del link ${String(position)}`,
      hrefOf: (position: number) => `Indirizzo del link ${String(position)}`,
      add: 'Aggiungi link',
      remove: (label: string) => `Rimuovi ${label}`,
      moveUp: (label: string) => `Sposta su ${label}`,
      moveDown: (label: string) => `Sposta giù ${label}`,
      empty: 'Nessun link.',
      /** Name of a link row whose label is still empty. */
      untitled: 'link senza etichetta',
    },
    checksSection: 'Controlli',
    checksSummary: (warnings: number, blocks: number) =>
      `${warnings === 0 ? 'Nessun avviso' : warnings === 1 ? 'Un avviso' : `${String(warnings)} avvisi`}, ${blocks === 0 ? 'nessun blocco' : blocks === 1 ? 'un blocco' : `${String(blocks)} blocchi`}`,
    checksPassed: 'Nessun problema: il profilo si può pubblicare.',
    checksLoading: 'Controllo la bozza…',
    checksFailed: 'Non riesco a controllare la bozza: ricarica la pagina.',
    /** Where a finding is, for fields without a label above. */
    findingFields: {
      cvMediaId: 'CV',
      links: 'Link social',
      stats: 'Numeri',
      content: 'Tutti i testi',
    },
  },
  save: {
    unsaved: 'Modifiche da salvare…',
    saving: 'Salvataggio…',
    saved: (time: string) => `Salvato · ${time}`,
    failed: 'Salvataggio non riuscito',
    retry: 'Riprova',
    neverSaved: 'Nessuna bozza salvata',
    blocked: (field: string) => `Correggi «${field}» per salvare.`,
  },
  publish: {
    action: 'Pubblica',
    published: 'Pubblicato: il sito mostra la bozza.',
    scheduled: 'Pubblicazione programmata.',
    stale:
      'La bozza è cambiata nel frattempo: ricontrolla e pubblica di nuovo.',
    blocked: 'Pubblicazione bloccata dai controlli',
    failed: 'Pubblicazione non riuscita',
    networkError: 'Pubblicazione non confermata: riprova.',
  },
  notes: {
    title: 'Note',
    description:
      'Articoli in Markdown. Una nota pubblicata compare anche nei progetti collegati.',
    create: 'Nuova nota',
    createFailed: 'Non riesco a creare la nota: riprova.',
    limitReached: 'Hai raggiunto il numero massimo di note.',
    loading: 'Caricamento delle note…',
    errorTitle: 'Non riesco a leggere le note',
    emptyTitle: 'Ancora nessuna nota',
    emptyFilterTitle: 'Nessuna nota in questo stato',
    statusFilterLabel: 'Filtra per stato',
    statusFilters: {
      all: 'Tutte',
      published: 'Pubblicate',
      draft: 'Bozze',
      scheduled: 'Programmate',
    },
    filterOption: (label: string, count: string) => `${label} · ${count}`,
    untitled: 'Nota senza titolo',
    localeSeparator: ' · ',
    readingTime: (minutes: string) => `${minutes} min`,
    statuses: {
      draft: 'Bozza',
      scheduled: (date: string) => `Programmata · ${date}`,
      published: (date: string) => `Pubblicata · ${date}`,
      publishedWithScheduledEdit: (date: string, editDate: string) =>
        `Pubblicata · ${date} · modifica programmata · ${editDate}`,
    },
    topics: { ai: 'AI', mobile: 'Mobile', architecture: 'Architettura' },
    editor: {
      back: 'Tutte le note',
      notFoundTitle: 'Questa nota non esiste',
      loading: 'Caricamento della bozza…',
      errorTitle: 'Non riesco a leggere la bozza',
      localeLabel: 'Lingua dei testi',
      contentSection: 'Testo',
      fields: {
        title: 'Titolo',
        summary: 'Sintesi',
        summaryHelp:
          'Una frase sotto il titolo in Note; è anche la descrizione per i motori di ricerca.',
        body: 'Testo in Markdown',
        bodyHelp:
          'Titoli ## e ###, elenchi, citazioni, codice. Direttive: :::case{title="…"} … :::, ::metric[etichetta]{key="…"}, ::figure[didascalia]{media="…"}. Ogni numero è un riferimento {{m:chiave}}.',
        slug: 'Slug',
        slugHelp:
          'L’indirizzo della nota: /note/slug, quello della versione italiana.',
        seoSlug: 'Indirizzo in questa lingua',
        seoSlugHelp:
          'L’ultima parte dell’indirizzo della nota in questa lingua, ad esempio /en/note/first. Vuoto: vale lo slug della nota.',
        topic: 'Tema',
        linkedProjects: 'Collegata a',
        linkedProjectsHelp: 'Mostrata anche nelle pagine di questi progetti.',
        noProjects: 'Nessun progetto ancora',
      },
      previewSection: 'Anteprima della bozza salvata',
      publicationSection: 'Pubblicazione',
      structureSection: 'Struttura',
      structureEmpty: 'Nessun titolo ancora.',
      readingSummary: (minutes: string, words: string) =>
        `${minutes} min · ${words} parole`,
      checksSection: 'Controlli',
      checksPassed: 'Nessun problema: la nota si può pubblicare.',
      translatedIn: (locales: string) => `Tradotta in: ${locales}`,
    },
    findingFields: {
      title: 'Titolo',
      summary: 'Sintesi',
      body: 'Testo',
      slug: 'Slug',
      seoSlug: 'Indirizzo in questa lingua',
      content: 'Tutti i testi',
    },
  },
  /** How the editors word publish-rule findings (`entities/release`). */
  checks: {
    findings: {
      'note-slug':
        'Lo slug deve essere fatto di parole minuscole unite da trattini.',
      'note-slug-taken': 'Un’altra nota usa già questo slug.',
      'slug-address':
        'L’indirizzo deve essere fatto di parole minuscole unite da trattini, da 2 a 64 caratteri.',
      'slug-duplicate':
        'Un altro documento ha già questo indirizzo in questa lingua.',
      'slug-taken': 'Un altro documento ha già questo indirizzo.',
      'note-title': 'Manca il titolo (serve almeno quello italiano).',
      'note-unknown-directive':
        'Una direttiva non esiste: usa case, metric o figure.',
      'note-malformed-directive':
        'Una riga che inizia con :: non è una direttiva valida: scrivi ::nome[etichetta]{chiave="valore"}, senza spazi né testo dopo.',
      'note-unclosed-fence': 'Un blocco di codice aperto con ``` non è chiuso.',
      'note-limit':
        'Ci sono troppe note: eliminane qualcuna prima di pubblicare.',
      'note-missing-attribute':
        'A una direttiva manca un attributo: title per case, key per metric, media per figure.',
      'note-unclosed-directive': 'Un blocco :::case non è chiuso da :::.',
      'note-nested-block':
        'Dentro un case vanno solo paragrafi, elenchi, citazioni e codice.',
      'missing-media':
        'Una figura nomina un media che non esiste: copia la direttiva dalla pagina Media.',
      'wrong-media-kind': 'Una figura deve mostrare un’immagine, non un PDF.',
      'missing-alt':
        'L’immagine della figura non ha il testo alternativo in questa lingua: scrivilo in Media.',
      'free-numeral':
        'C’è un numero scritto a mano: usa un riferimento {{m:chiave}}.',
      'unknown-metric': 'Il riferimento nomina una metrica che non esiste.',
      'malformed-metric-reference':
        'Un riferimento a metrica è scritto male: {{m:chiave}}.',
      placeholder:
        'C’è un segnaposto tra parentesi quadre: scrivi il testo vero.',
      'reserved-term': 'Qui c’è un termine riservato: riscrivi il testo senza.',
      'project-ai-section': 'La sezione AI è vuota.',
      'translation-coverage': 'Manca la traduzione.',
      'image-weight':
        'L’immagine è pesante: caricane una versione più leggera in Media.',
      'unreviewed-ai': 'Testo scritto dall’AI e non ancora rivisto.',
    },
    severities: { block: 'Blocca la pubblicazione', warn: 'Avviso' },
    sharedField: 'tutte le lingue',
    otherFinding: (rule: string) => `Regola non rispettata: ${rule}`,
    findingWhere: (field: string, locale: string) => `${field} · ${locale}`,
  },
  release: {
    publishNow: 'Pubblica ora',
    scheduleAt: 'Programma la pubblicazione',
    scheduleAction: 'Programma',
    schedulePast: 'Scegli una data futura.',
  },
} as const
