import { CMS_MEDIA_MESSAGES } from './cms-media-messages'
import { CMS_MESSAGES } from './cms-messages'
/**
 * Copy of the CMS screens that publish and audit: Pubblica, Cronologia,
 * Cestino, Attività and Accessi (the CMS is in Italian, see
 * `cms-messages.ts`). Functions take the values they interpolate.
 */

/** What each collection of the content store is called in the CMS. */
const COLLECTION_NAMES = {
  profile: CMS_MESSAGES.navigation.profile,
  note: 'Nota',
  page: 'Pagina',
  scene: CMS_MESSAGES.navigation.scene,
  project: 'Progetto',
  milestone: 'Tappa',
  appearance: 'Tema e animazioni',
  siteSettings: CMS_MESSAGES.navigation.navigation,
} as const

const LOCALE_NAMES = {
  it: 'italiano',
  en: 'inglese',
  fr: 'francese',
  de: 'tedesco',
} as const

const COUNT_WORDS = [
  'Nessuna',
  'Una',
  'Due',
  'Tre',
  'Quattro',
  'Cinque',
  'Sei',
  'Sette',
  'Otto',
  'Nove',
  'Dieci',
]

const toCountWord = (count: number) => COUNT_WORDS[count] ?? String(count)

/** "1 campo", "2 campi". */
const counted = (count: string, one: string, many: string) =>
  `${count} ${count === '1' ? one : many}`

export const CMS_PUBLISHING_MESSAGES = {
  collections: COLLECTION_NAMES,
  loading: 'Caricamento…',
  loadFailed: 'Non riesco a leggere i dati: riprova tra qualche istante.',
  sharedFields: CMS_MESSAGES.checks.sharedField,
  localeNames: LOCALE_NAMES,
  /** A field change as the diff says it: nothing there before or after. */
  diff: {
    yes: 'Sì',
    no: 'No',
    /** The one choice no editor names: it only asks "Progetto riservato". */
    public: 'Pubblico',
    before: 'Prima',
    after: 'Dopo',
    absent: 'non scritto',
    fieldWhere: (field: string, locale: string) => `${field} · ${locale}`,
    title: 'Cosa cambia',
    showOthers: (count: string) => `Mostra gli altri ${count} campi`,
    none: 'Nessuna differenza.',
    lineBreak: 'a capo',
    lineBreakNote: '↵ è un a capo aggiunto o tolto.',
  },
  publish: {
    title: 'Pubblica',
    description: 'Scegli cosa esce. Il resto rimane in bozza.',
    ready: (count: number) =>
      count === 1
        ? 'Una modifica è pronta.'
        : count === 0
          ? 'Nessuna modifica è pronta.'
          : `${toCountWord(count)} modifiche sono pronte.`,
    heldBack: (count: number) =>
      count === 1
        ? 'Una è bloccata: resta in bozza.'
        : `${toCountWord(count)} sono bloccate: restano in bozza.`,
    toRead: (count: string) =>
      `${counted(count, 'avviso', 'avvisi')} nelle righe qui sotto.`,
    changes: {
      title: (count: string) => counted(count, 'modifica', 'modifiche'),
      empty: 'Non c’è niente da pubblicare: il sito mostra già le bozze.',
      selectAll: 'Seleziona tutto',
      selectNone: 'Deseleziona tutto',
      select: (title: string) => `Includi ${title}`,
      isNew: 'Nuovo',
      isChanged: 'Modificato',
      /** A deleted document still live (PubblicaErrori), Modificato's colour. */
      isRemoval: 'Eliminato',
      /** Where a deleted document leaves from: a stage only shows in Percorso. */
      leavesFrom: (collection: string) =>
        collection === 'milestone' ? 'esce da Percorso' : 'esce dal sito',
      /** «Progetto · eliminato», «Nota · eliminata», «Tappa · eliminata». */
      deletedOn: (kind: string, collection: string, day: string) =>
        `${kind} · ${collection === 'project' ? 'eliminato' : 'eliminata'} il ${day}`,
      /** What publishing a deleted note does (PubblicaErrori, state 5). */
      noteLeaves: (slug: string) =>
        `Con questa pubblicazione la nota esce dal sito e il suo indirizzo /note/${slug} non risponde più. Resta nel Cestino: da lì puoi ripristinarla.`,
      projectLeaves: (key: string) =>
        `Con questa pubblicazione il progetto esce da Lavori e il suo indirizzo /lavori/${key} non risponde più. Resta nel Cestino: da lì puoi ripristinarlo.`,
      milestoneLeaves:
        'Con questa pubblicazione la tappa esce da Percorso. Resta nel Cestino: da lì puoi ripristinarla.',
      openTrash: 'Apri il Cestino',
      blocked: 'Bloccato',
      /** Said in the second line of a new document the status calls blocked. */
      neverPublished: 'nuovo',
      fieldCount: (count: string) => counted(count, 'campo', 'campi'),
      panel: 'Dettaglio',
      openEditor: 'Apri l’editor',
      /** A media whose file waits to replace the live one (PubblicaMedia). */
      replacedFile: 'Media · file sostituito',
      file: 'File',
      allLocales: 'tutte le lingue',
      fileBefore: 'Prima: anteprima',
      fileAfter: 'Dopo: anteprima',
      fileStays: (places: string | null) =>
        places === null
          ? 'Alt e codice restano gli stessi. Per ora non è usata da nessuna parte.'
          : `Alt, usi e codice restano gli stessi. Dopo la pubblicazione il sito mostra il file nuovo in ${places}.`,
      openMedia: 'Apri in Media',
    },
    checks: {
      passed: 'Nessun problema nei documenti scelti.',
      blocks: 'Blocca la pubblicazione.',
      warns: (rule: string | null) =>
        rule === null ? 'Avviso.' : `Avviso · ${rule.toLowerCase()}.`,
    },
    release: {
      title: 'Pubblicazione',
      note: 'Nota della pubblicazione',
      notePlaceholder: 'Facoltativa: ti aiuta a ritrovarla',
      publishNow: CMS_MESSAGES.release.publishNow,
      scheduleAt: 'Programma per',
      schedule: CMS_MESSAGES.release.scheduleAction,
      past: CMS_MESSAGES.release.schedulePast,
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
      kinds: { publish: 'Pubblicazione', rollback: 'Ritorno indietro' },
      statuses: {
        current: 'Online ora',
        published: 'Pubblicata',
        scheduled: 'Programmata',
        failedRules: 'Non riuscita: bloccata dai controlli',
        failedConflict: 'Non riuscita: contenuti più recenti già pubblicati',
        failedTrash: 'Non riuscita: un file è nel Cestino',
      },
      /** A failed release's line: when it was due. */
      scheduledFor: (when: string) => `Programmata per ${when}`,
      open: 'Apri',
      openFor: (title: string) => `Apri: ${title}`,
      documents: (count: string) => counted(count, 'documento', 'documenti'),
      rolledBackTo: (when: string) => `Il sito com’era dopo il ${when}`,
      rolledBackToUnknown: 'Un’altra pubblicazione',
      warnings: (count: string) => counted(count, 'avviso', 'avvisi'),
      andMore: (names: string, others: number) =>
        `${names} e ${others === 1 ? 'un altro' : `altri ${String(others)}`}`,
    },
    rollback: {
      action: 'Torna qui',
      actionFor: (when: string) => `Torna qui: pubblicazione del ${when}`,
      title: 'Tornare a questa pubblicazione?',
      description: (when: string) =>
        `Il sito torna com’era il ${when}. Le tue bozze non cambiano e i controlli non girano di nuovo: dopo, qui sotto vedi se qualcosa online non rispetta più le regole.`,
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
        `Dopo il ritorno, ${count === '1' ? '1 contenuto online non rispetta' : `${count} contenuti online non rispettano`} più le regole (elenco sopra).`,
    },
  },
  history: {
    title: 'Cronologia',
    description:
      'Le versioni pubblicate di ogni documento. Ripristinarne una cambia solo la bozza.',
    documents: {
      label: 'Documenti con una cronologia',
      empty: 'Ancora nessuna versione: compare dopo la prima pubblicazione.',
      versions: (count: string) => counted(count, 'versione', 'versioni'),
      truncated:
        'La lista si ferma alle versioni più recenti: i documenti più vecchi non compaiono.',
    },
    versions: {
      label: (name: string) => `Versioni di ${name}`,
      empty: 'Nessuna versione.',
      live: 'Online ora',
      noNote: 'Senza nota',
      changes: (count: string) => counted(count, 'campo', 'campi'),
      loadMore: 'Mostra versioni più vecchie',
      neverOnline: 'Mai andata online',
      failedSchedule: 'Programmata, non riuscita',
      initial: 'Versione iniziale',
      initialWhen: (when: string) =>
        `${when} · com’era prima della prima pubblicazione`,
    },
    detail: {
      fromPrevious: 'Cosa cambiava rispetto alla versione prima',
      toDraft: 'Cosa cambia in bozza se la ripristini',
      noDraft: 'Il documento non ha una bozza.',
      notFound: 'Questa versione non esiste.',
      restore: 'Ripristina in bozza',
      restoreTitle: 'Ripristinare questa versione?',
      /** Names the locales whose draft the restore deletes, when it does. */
      restoreDescription: (
        title: string,
        when: string,
        droppedLocales: readonly string[],
      ) => {
        const last = droppedLocales.at(-1) ?? ''
        const names =
          droppedLocales.length > 1
            ? `${droppedLocales.slice(0, -1).join(', ')} e ${last}`
            : last
        const sentence = (lost: string) =>
          `La bozza di ${title} torna alla versione del ${when}. Perdi le modifiche non pubblicate${lost}. Il sito non cambia finché non pubblichi.`
        if (droppedLocales.length === 0) {
          return sentence('')
        }
        // The board's sentence, then that the translation itself goes.
        return droppedLocales.length === 1
          ? `${sentence(`, compresa la bozza in ${names}`)} La versione non ha la traduzione in ${names}: viene eliminata.`
          : `${sentence(`, comprese le bozze in ${names}`)} La versione non ha le traduzioni in ${names}: vengono eliminate.`
      },
      /**
       * A version without Italian is the empty one from before the first
       * publish; only notes, projects and tappe can be deleted to leave the
       * site, so only they say how.
       */
      restoreEmptyDescription: (title: string, collection: string) => {
        // The site settings start from defaults that publish as they are.
        if (collection === 'siteSettings') {
          return `Questa versione è di prima della prima pubblicazione. Se la ripristini, la bozza di ${title} torna ai valori iniziali e perde i testi che hai scritto. Il sito non cambia finché non pubblichi.`
        }
        const deleteIt = new Map([
          ['note', 'eliminala'],
          ['milestone', 'eliminala'],
          ['project', 'eliminalo'],
        ]).get(collection)
        const empty = `Questa versione è vuota: è di prima della prima pubblicazione. Se la ripristini, la bozza di ${title} si svuota, e non puoi pubblicarla finché non la riscrivi. Il sito non cambia finché non pubblichi.`
        return deleteIt === undefined
          ? empty
          : `${empty} Per togliere ${title} dal sito, ${deleteIt} dalla sua lista e pubblica: resta nel Cestino.`
      },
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
      'Quello che elimini resta qui. Il ripristino lo rimette in bozza.',
    label: 'Bozze eliminate',
    empty: 'Il cestino è vuoto',
    emptyDescription: 'Progetti, note e tappe eliminati compaiono qui.',
    deletedAt: (kind: string, when: string) => `${kind} · eliminato il ${when}`,
    restore: 'Ripristina',
    restoreFor: (title: string) => `Ripristina ${title}`,
    deleteForever: 'Elimina per sempre',
    deleteForeverFor: (title: string) => `Elimina per sempre ${title}`,
    deleteForeverTitle: (title: string) => `Eliminare per sempre ${title}?`,
    deleteForeverDescription:
      'Non si può annullare: sparisce anche dal Cestino, con tutte le sue lingue.',
    deleteForeverCancel: 'Annulla',
    deleteForeverFailed: CMS_MEDIA_MESSAGES.panel.removeFailed,
    /** Used again since it was deleted (CestinoErrori): the button goes off. */
    deleteForeverInUse: (places: number) => ({
      lead: `È di nuovo usata in ${places === 1 ? '1 posto' : `${String(places)} posti`}:`,
      text: 'toglila da lì prima di eliminarla per sempre.',
    }),
    /** CestinoErrori, state 4. */
    deleteForeverInHistory: {
      lead: 'La mostra una pubblicazione in Cronologia:',
      text: 'resta finché puoi tornarci.',
    },
    /** A deleted media's kind; no board draws one in the Cestino yet. */
    media: CMS_MESSAGES.navigation.media,
    outcomes: {
      restored: 'Ripristinato in bozza.',
      mediaRestored: 'Ripristinato in Media.',
      'not-found': 'Non è più nel cestino.',
      'key-taken':
        'Esiste già un documento con lo stesso indirizzo: eliminalo o cambia il suo prima.',
      'limit-reached': 'Hai raggiunto il numero massimo di documenti.',
      slugTaken: (slug: string) => ({
        lead: `/note/${slug} è già di un’altra nota:`,
        text: 'cambia lì l’indirizzo, poi ripristina questa.',
      }),
      failed: 'Non riuscito: riprova.',
    },
  },
} as const
