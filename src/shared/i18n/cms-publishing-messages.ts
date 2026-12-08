/**
 * Copy of the CMS screens that publish and audit: Pubblica, Cronologia,
 * Cestino, Attività and Accessi (the CMS is in Italian, see
 * `cms-messages.ts`). Functions take the values they interpolate.
 */

/** What each collection of the content store is called in the CMS. */
const COLLECTION_NAMES = {
  profile: 'Profilo',
  note: 'Nota',
  page: 'Pagina',
  scene: 'Scena 3D',
  project: 'Progetto',
  milestone: 'Tappa',
  appearance: 'Tema e animazioni',
  siteSettings: 'Navigazione e SEO',
} as const

export const CMS_PUBLISHING_MESSAGES = {
  collections: COLLECTION_NAMES,
  loading: 'Caricamento…',
  loadFailed: 'Non riesco a leggere i dati: riprova tra qualche istante.',
  sharedFields: 'Tutte le lingue',
  /** A field change as the diff says it: nothing there before or after. */
  diff: {
    before: 'Prima',
    after: 'Dopo',
    absent: 'non scritto',
    fieldWhere: (field: string, locale: string) => `${field} · ${locale}`,
    columns: { field: 'Campo', before: 'Prima', after: 'Dopo' },
    label: (title: string) => `Cosa cambia in ${title}`,
    none: 'Nessuna differenza.',
  },
  publish: {
    title: 'Pubblica',
    description:
      'Rivedi cosa cambia, controlla che tutto sia a posto e pubblica: il sito si aggiorna subito, e puoi tornare indietro.',
    preview: 'Anteprima del sito',
    changes: {
      title: (count: string) => `${count} modifiche`,
      empty: 'Non c’è niente da pubblicare: il sito mostra già le bozze.',
      selectAll: 'Seleziona tutto',
      select: (title: string) => `Includi ${title}`,
      isNew: 'nuovo',
      isChanged: 'modificato',
      fieldCount: (count: string) => `${count} campi`,
      blocked: 'bloccato dai controlli',
    },
    checks: {
      title: 'Controlli',
      passed: 'Nessun problema nei documenti scelti.',
      blockSummary: (count: string) =>
        `${count} blocchi: sistemali prima di pubblicare.`,
      warnSummary: (count: string) =>
        `${count} avvisi, nessun blocco: puoi pubblicare.`,
    },
    release: {
      title: 'Pubblicazione',
      note: 'Nota della pubblicazione',
      noteDescription:
        'Per te, tra qualche mese: cosa hai cambiato e perché (facoltativa).',
      publishNow: 'Pubblica ora',
      scheduleAt: 'Programma per',
      schedule: 'Programma',
      past: 'Scegli una data futura.',
      nothingSelected: 'Scegli almeno un documento.',
      blockedSelection: 'Un documento scelto è bloccato dai controlli.',
    },
    liveViolations: {
      title: 'Online ora, ma non rispetta più le regole',
      description:
        'Questi contenuti sono già pubblicati e restano online. Correggili in bozza e pubblica di nuovo: finché non lo fai, il documento non si pubblica.',
    },
    releases: {
      title: 'Pubblicazioni',
      empty: 'Non hai ancora pubblicato niente.',
      label: 'Pubblicazioni del sito',
      columns: {
        when: 'Quando',
        what: 'Cosa',
        note: 'Nota',
        status: 'Stato',
        action: 'Azione',
      },
      noNote: 'senza nota',
      kinds: { publish: 'Pubblicazione', rollback: 'Ritorno indietro' },
      statuses: {
        current: 'Online ora',
        published: 'Pubblicata',
        scheduled: 'Programmata',
        failedRules: 'Non riuscita: i controlli la bloccano',
        failedConflict: 'Non riuscita: contenuti più recenti già pubblicati',
      },
      documents: (count: string) => `${count} documenti`,
      rolledBackTo: (when: string) => `Il sito com’era dopo il ${when}`,
      rolledBackToUnknown: 'Un’altra pubblicazione',
      warnings: (count: string) => `${count} avvisi`,
    },
    rollback: {
      action: 'Torna a questa versione',
      actionFor: (when: string) => `Torna a questa versione, ${when}`,
      title: 'Tornare a questa pubblicazione?',
      description: (when: string) =>
        `Il sito tornerà com’era dopo la pubblicazione del ${when}. Le bozze non cambiano e i controlli non girano di nuovo: dopo, qui sotto vedi se qualcosa online non rispetta più le regole.`,
      effectsTitle: 'Cosa cambia online',
      effects: {
        restored: 'torna alla versione di allora',
        republished: 'torna online',
        unpublished: 'va offline',
      },
      noEffects: 'Il sito è già com’era.',
      confirm: 'Torna indietro',
      cancel: 'Annulla',
      loadFailed: 'Non riesco a calcolare cosa cambierebbe.',
      notRollbackable:
        'Non si può tornare a questa pubblicazione: non ha una versione da rimettere online.',
      done: 'Il sito è tornato indietro.',
      failed: 'Non riuscito: riprova.',
      violationsAfter: (count: string) =>
        `Dopo il ritorno, ${count} contenuti online non rispettano più le regole (elenco sopra).`,
    },
  },
  history: {
    title: 'Cronologia',
    description:
      'Ogni versione pubblicata di ogni documento, con cosa cambiava. Ripristinare una versione la porta in bozza: poi la pubblichi come ogni modifica.',
    documents: {
      label: 'Documenti con una cronologia',
      empty: 'Ancora nessuna versione: compare dopo la prima pubblicazione.',
      versions: (count: string) => `${count} versioni`,
      columns: { name: 'Documento', count: 'Versioni', last: 'Ultima' },
      truncated:
        'La lista si ferma alle versioni più recenti: i documenti più vecchi non compaiono.',
      choose: 'Scegli un documento',
    },
    versions: {
      title: (name: string) => `Versioni di ${name}`,
      empty: 'Nessuna versione.',
      columns: {
        when: 'Versione',
        note: 'Nota',
        changes: 'Modifiche',
        live: 'Stato',
      },
      live: 'online ora',
      noNote: 'senza nota',
      changes: (count: string) => `${count} campi cambiati`,
      show: (when: string) => `Versione del ${when}`,
      loadMore: 'Mostra versioni più vecchie',
    },
    detail: {
      title: (when: string) => `Versione del ${when}`,
      fromPrevious: 'Cosa cambiava rispetto alla versione prima',
      toDraft: 'Cosa cambia in bozza se la ripristini',
      noDraft: 'Il documento non ha una bozza.',
      notFound: 'Questa versione non esiste.',
      restore: 'Ripristina in bozza',
      restoreTitle: 'Ripristinare questa versione?',
      restoreDescription:
        'La bozza di questo documento diventa uguale a questa versione e perde le modifiche non pubblicate. Il sito online non cambia finché non pubblichi.',
      /** Said only when the restore deletes the draft of some locales. */
      droppedLocales: (locales: readonly string[]) =>
        locales.length === 1
          ? `La bozza ${locales.join('')} verrà cancellata: questa versione non l’ha.`
          : `Le bozze ${locales.slice(0, -1).join(', ')} e ${locales.slice(-1).join('')} verranno cancellate: questa versione non le ha.`,
      confirm: 'Ripristina',
      cancel: 'Annulla',
      restored: 'Ripristinata in bozza: la trovi in Pubblica.',
      failed: 'Non riuscito: riprova.',
      openPublish: 'Vai a Pubblica',
    },
  },
  trash: {
    title: 'Cestino',
    description:
      'Le bozze eliminate restano qui intere: ripristinale e tornano in bozza, mai online da sole.',
    label: 'Bozze eliminate',
    empty: 'Il cestino è vuoto.',
    columns: {
      name: 'Documento',
      kind: 'Tipo',
      deletedAt: 'Eliminato',
      action: 'Azione',
    },
    restore: 'Ripristina',
    restoreFor: (title: string) => `Ripristina ${title}`,
    outcomes: {
      restored: 'Ripristinato in bozza.',
      'not-found': 'Non è più nel cestino.',
      'key-taken':
        'Esiste già un documento con lo stesso indirizzo: eliminalo o cambia il suo prima.',
      'limit-reached': 'Hai raggiunto il numero massimo di documenti.',
      failed: 'Non riuscito: riprova.',
    },
  },
} as const
