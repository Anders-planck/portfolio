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
  activity: {
    title: 'Attività',
    description:
      'Cosa è successo al sito e al tuo accesso, dal più recente. Non contiene mai i testi dei contenuti né i termini riservati.',
    label: 'Registro delle attività',
    empty: 'Ancora nessuna attività.',
    columns: { when: 'Quando', what: 'Cosa' },
    /** The checks the owner can set, by their name in Regole. */
    rules: {
      placeholder: 'Segnaposto',
      'project-ai-section': 'Sezione AI dei progetti',
      'translation-coverage': 'Traduzioni mancanti',
      'image-weight': 'Immagini pesanti',
      'unreviewed-ai': 'Testi AI non rivisti',
    },
    entries: {
      published: (count: string) =>
        count === '1'
          ? 'Pubblicato 1 documento'
          : `Pubblicati ${count} documenti`,
      scheduled: (when: string) => `Pubblicazione programmata per il ${when}`,
      'schedule-applied': 'Pubblicazione programmata andata online',
      'schedule-failed-rules':
        'Pubblicazione programmata non riuscita: i controlli la bloccano',
      'schedule-failed-conflict':
        'Pubblicazione programmata non riuscita: c’erano contenuti più recenti',
      'rolled-back': (when: string) =>
        `Sito riportato a com’era dopo il ${when}`,
      'rolled-back-unknown': 'Sito riportato a una pubblicazione precedente',
      'version-restored': (what: string) =>
        `Versione ripristinata in bozza: ${what}`,
      'moved-to-trash': (what: string) => `Eliminato: ${what}`,
      'restored-from-trash': (what: string) =>
        `Ripristinato dal cestino: ${what}`,
      'signed-in': 'Accesso al CMS',
      'session-revoked': 'Sessione terminata',
      'all-sessions-revoked': (count: string) =>
        `Terminate tutte le sessioni (${count})`,
      'rule-setting-changed': (rule: string) => `Regola modificata: ${rule}`,
      'reserved-term-added': 'Termine riservato aggiunto',
      'reserved-term-removed': 'Termine riservato rimosso',
    },
  },
  sessions: {
    title: 'Accessi',
    description:
      'Chi può entrare nel CMS e da quali browser è entrato. Termina una sessione e quel browser esce subito.',
    owner: {
      title: 'Proprietario',
      description: (name: string, login: string) =>
        `${name} (@${login}): l’unico account che può entrare.`,
    },
    label: 'Sessioni aperte',
    empty: 'Nessuna sessione aperta.',
    columns: {
      started: 'Iniziata',
      lastActive: 'Ultima attività',
      action: 'Azione',
    },
    current: 'Questo browser',
    revoke: 'Termina',
    revokeFor: (started: string) =>
      `Termina la sessione iniziata il ${started}`,
    revokeAll: 'Termina tutte le sessioni',
    revokeAllTitle: 'Terminare tutte le sessioni?',
    revokeAllDescription:
      'Tutti i browser escono, anche questo: per rientrare accedi di nuovo con GitHub.',
    confirm: 'Termina tutte',
    cancel: 'Annulla',
    failed: 'Non riuscito: riprova.',
  },
  overview: {
    title: 'Panoramica',
    description:
      'Lo stato del sito in un colpo d’occhio: cosa è online, cosa aspetta di essere pubblicato, cosa non va.',
    viewSite: 'Vedi il sito',
    reviewAndPublish: 'Rivedi e pubblica',
    lastRelease: {
      title: 'Ultima pubblicazione',
      none: 'Ancora niente online',
      noneHint: 'Pubblica la prima volta da Pubblica.',
      rollback: 'Ritorno indietro',
      scheduled: (count: string, next: string) =>
        `${count} programmate · la prossima il ${next}`,
      noScheduled: 'Nessuna programmata',
    },
    drafts: {
      title: 'Da pubblicare',
      value: (count: string) => `${count} documenti`,
      allPublished: 'Tutto pubblicato',
      detail: (newCount: string) => `${newCount} mai pubblicati`,
      listTitle: 'In bozza',
      isNew: 'nuovo',
      isChanged: 'modificato',
      seeChanges: 'Vedi le differenze',
      empty: 'Nessuna bozza in attesa.',
    },
    checks: {
      title: 'Controlli sulle bozze',
      clean: 'Nessun problema',
      blocks: (count: string) => `${count} blocchi`,
      warns: (count: string) => `${count} avvisi`,
      blockHint: 'Impediscono di pubblicare quei documenti.',
      warnHint: 'Non impediscono di pubblicare.',
    },
    live: {
      title: 'Online ora che non rispetta le regole',
      clean: 'Tutto il contenuto online rispetta le regole.',
      description:
        'Resta online finché non lo correggi; il prossimo salvataggio di quel documento non si pubblica prima.',
    },
    sources: {
      title: 'Fonti dei numeri',
      healthy: 'Tutte aggiornate',
      problems: (count: string) => `${count} da controllare`,
      detail: (failing: string, expired: string, awaiting: string) =>
        `${failing} in errore · ${expired} scadute · ${awaiting} senza lettura`,
      open: 'Apri Fonti',
    },
    ai: {
      title: 'Assistente AI',
      value: 'Non ancora attivo',
      detail: 'Le proposte in attesa e la spesa compariranno qui.',
    },
  },
} as const
