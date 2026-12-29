import { CMS_DOCUMENT_TITLE } from './cms-document-title'
import { CMS_FINDING_MESSAGES } from './cms-finding-messages'

/**
 * The copy of the CMS (DATA-05). The CMS is for the owner only and is not
 * localized, so it has one Italian catalog; the site's locales do not apply.
 */
export const CMS_MESSAGES = {
  documentTitle: CMS_DOCUMENT_TITLE,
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
    /** A screen that broke while it rendered (ErroreCms). */
    brokenTitle: 'Questa schermata non si è aperta',
    brokenBody:
      'Qualcosa si è rotto mentre la caricavo. Quello che avevi già salvato è al sicuro: ricarica la pagina o torna alla Panoramica.',
    reload: 'Ricarica',
    toOverview: 'Vai alla Panoramica',
    errorCode: (code: string) => `Codice dell’errore: ${code}`,
  },
  profile: {
    title: 'Profilo',
    description: 'Alimenta Home, Percorso e CV',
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
    titleTooWide:
      'Troppo larga per il telefono: accorcia la riga o riduci la scala in Tema.',
    /** The block a too-wide title line puts in the checks and on publish. */
    titleTooWideBlock:
      'Una riga del titolo è troppo larga per il telefono: accorciala o riduci la scala in Tema.',
    titleUnmeasured:
      'Non riesco a misurare il titolo per il telefono: ricarica la pagina.',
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
    invalid: 'Non salvato: correggi il campo segnato',
    paused: (noun: string) => `In pausa: scegli quale ${noun} tenere`,
    offline: 'Offline: salvo appena torna la rete',
  },
  /** Leaving a page, or «Esci», with something not saved (NotaEsci). */
  leave: {
    title: 'Uscire senza salvare?',
    description:
      'L’ultima modifica non è ancora salvata. Se esci adesso, si perde.',
    stay: 'Resta',
    leaveAnyway: 'Esci senza salvare',
  },
  field: {
    /** A text past its limit, under the field that holds it. */
    overLimit: (length: number, maxLength: number) =>
      `${String(length)} di ${String(maxLength)} caratteri: accorcia di ${String(length - maxLength)}.`,
  },
  publish: {
    action: 'Pubblica',
    published: 'Pubblicato: il sito mostra la bozza.',
    scheduled: 'Pubblicazione programmata.',
    stale:
      'La bozza è cambiata nel frattempo: ricontrolla e pubblica di nuovo.',
    blocked: 'Pubblicazione bloccata dai controlli',
    /** The block said beside the button that was pressed. */
    blockedBeside: {
      lead: 'Pubblicazione bloccata dai controlli.',
      /** How many blocks, then their sentences, the first in lower case. */
      line: (count: number, sentences: string) =>
        `${count === 1 ? '1 blocco' : `${String(count)} blocchi`}: ${sentences.charAt(0).toLowerCase()}${sentences.slice(1)}`,
    },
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
      errorTitle: 'Non riesco a leggere la bozza',
      localeLabel: 'Lingua dei testi',
      fields: {
        title: 'Titolo',
        summary: 'Sintesi',
        summaryHelp:
          'Una frase sotto il titolo in Note; è anche la descrizione per i motori di ricerca.',
        summaryMissing: 'Manca la sintesi: senza, la nota non si pubblica.',
        titleMissing: 'Manca il titolo: senza, la nota non si pubblica.',
        body: 'Testo in Markdown',
        bodyHelp:
          'Titoli ## e ###, elenchi, citazioni, codice. Direttive: :::case{title="…"} … :::, ::metric[etichetta]{key="…"}, ::figure[didascalia]{media="…"}. Ogni numero è un riferimento {{m:chiave}}.',
        slug: 'Slug',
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
  },
  /** How the editors word publish-rule findings (`entities/release`). */
  checks: {
    findings: CMS_FINDING_MESSAGES,
    severities: { block: 'Blocca la pubblicazione', warn: 'Avviso' },
    /** What a step lacks (`milestone-name`), under its field and beside Pubblica. */
    milestoneMissing: {
      title: 'Manca il ruolo',
      faceLabel: 'Manca il nome breve',
    },
    /** A row of an editor's Controlli says it short, before the field. */
    rowSeverities: { block: 'Blocco', warn: 'Avviso' },
    sharedField: 'tutte le lingue',
    otherFinding: (rule: string) => `Regola non rispettata: ${rule}`,
    findingWhere: (field: string, locale: string) => `${field} · ${locale}`,
  },
  release: {
    publishNow: 'Pubblica ora',
    /** Under «Pubblica ora», in another language than the conflict's. */
    pausedIn: (code: string) =>
      `In ${code} c’è un testo in pausa: scegli quale tenere, poi pubblica.`,
    scheduleAt: 'Programma la pubblicazione',
    scheduleAction: 'Programma',
    schedulePast: 'Scegli una data futura.',
    scheduledTitle: 'Pubblicazione programmata',
    scheduledFor: (date: string, time: string) =>
      `Andrà online il ${date} alle ${time}, con quello che c’è adesso nella bozza.`,
    cancelSchedule: 'Annulla la programmazione',
    /** NotaProgrammata: the cancel did not reach the server. */
    cancelScheduleFailed: {
      lead: 'Annullamento non riuscito:',
      text: 'riprova.',
    },
  },
} as const
