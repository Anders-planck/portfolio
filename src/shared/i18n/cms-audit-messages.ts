/**
 * Copy of the audit side of the CMS: Attività, Accessi and Panoramica (the
 * CMS is in Italian, see `cms-messages.ts`). Functions take the values they
 * interpolate.
 */
export const CMS_AUDIT_MESSAGES = {
  activity: {
    title: 'Attività',
    description: 'Le ultime cento azioni, dalla più recente.',
    empty: 'Ancora nessuna attività.',
    today: 'Oggi',
    yesterday: 'Ieri',
    /** The checks the owner can set, by their name in Regole. */
    rules: {
      placeholder: 'Segnaposto',
      'project-ai-section': 'Sezione AI dei progetti',
      'translation-coverage': 'Traduzioni mancanti',
      'image-weight': 'Immagini pesanti',
      'unreviewed-ai': 'Testi AI non rivisti',
    },
    entries: {
      published: 'Pubblicazione',
      documents: (count: string) =>
        count === '1' ? '1 documento' : `${count} documenti`,
      scheduled: 'Pubblicazione programmata',
      scheduledFor: (when: string) => `Per il ${when}`,
      scheduleApplied: 'Andata online',
      scheduleFailed: 'Pubblicazione programmata non riuscita',
      failedRules: 'I controlli la bloccano',
      failedConflict: 'C’erano contenuti più recenti',
      failedTrash: 'Un file era nel Cestino',
      rolledBack: 'Sito riportato indietro',
      rolledBackTo: (when: string) => `Com’era dopo il ${when}`,
      rolledBackToUnknown: 'A una pubblicazione precedente',
      versionRestored: 'Versione ripristinata',
      movedToTrash: 'Eliminato',
      restoredFromTrash: 'Ripristinato dal cestino',
      /** A media back in Media (AttivitaMedia). */
      mediaRestored: 'Ripristinato',
      deletedForever: 'Eliminato per sempre',
      document: (kind: string, key: string) => `${kind} «${key}»`,
      signedIn: 'Accesso',
      signedInWith: 'Con GitHub',
      sessionRevoked: 'Sessione terminata',
      allSessionsRevoked: 'Tutte le sessioni terminate',
      sessions: (count: string) =>
        count === '1' ? '1 sessione' : `${count} sessioni`,
      ruleChanged: 'Regola cambiata',
      termAdded: 'Termine riservato aggiunto',
      termRemoved: 'Termine riservato rimosso',
      termHidden: 'Il termine non è mostrato',
    },
  },
  sessions: {
    title: 'Accessi',
    description: 'Chi può entrare e da dove sei collegato.',
    owner: {
      description: 'Proprietario: l’unico account che può entrare',
    },
    label: 'Sessioni aperte',
    empty: 'Nessuna sessione aperta.',
    started: (when: string) => `Iniziata il ${when}`,
    lastActive: (when: string) => `Ultima attività il ${when}`,
    current: 'Questo browser',
    revoke: 'Termina',
    revokeFor: (started: string) =>
      `Termina la sessione iniziata il ${started}`,
    revokeAll: 'Termina tutte le sessioni',
    revokeAllTitle: 'Terminare tutte le sessioni?',
    revokeAllDescription:
      'Esci da ogni browser, anche da questo. Per rientrare serve di nuovo GitHub.',
    revokeCurrentTitle: 'Terminare questa sessione?',
    revokeCurrentDescription:
      'È la sessione di questo browser: esci subito. Per rientrare accedi di nuovo con GitHub.',
    revokeCurrentConfirm: 'Termina questa sessione',
    confirm: 'Termina tutte',
    cancel: 'Annulla',
    failed: 'Non riuscito: riprova.',
  },
  overview: {
    title: 'Panoramica',
    description: 'Cosa è online, cosa aspetta e cosa va sistemato.',
    viewSite: 'Vedi il sito',
    reviewAndPublish: 'Rivedi e pubblica',
    tiles: {
      drafts: 'Da pubblicare',
      documents: (total: number, newCount: number) => {
        const noun = total === 1 ? 'documento' : 'documenti'
        if (newCount === 0) {
          return noun
        }
        const never = newCount === 1 ? 'mai pubblicato' : 'mai pubblicati'
        return `${noun} · ${String(newCount)} ${never}`
      },
      checks: 'Controlli',
      blocks: (count: number) =>
        count === 1 ? '1 blocco' : `${String(count)} blocchi`,
      warns: (count: number) =>
        count === 1 ? 'e un avviso' : `e ${String(count)} avvisi`,
      clean: 'Nessun problema',
      warnings: (count: number) =>
        count === 1 ? '1 avviso' : `${String(count)} avvisi`,
      noBlocks: 'nessun blocco',
      sources: 'Fonti dei numeri',
      healthy: (healthy: number, total: number) =>
        `${String(healthy)} su ${String(total)}`,
      proposals: 'Proposte AI',
      toReview: 'da rivedere',
    },
    lastRelease: {
      title: 'Ultima pubblicazione',
      online: 'Online ora',
      none: 'Ancora niente online',
      noneHint: 'Pubblica la prima volta da Pubblica.',
      rollback: 'Ritorno indietro',
      scheduled: (count: string, next: string) =>
        `${count} ${count === '1' ? 'programmata' : 'programmate'} · la prossima il ${next}`,
      noScheduled: 'nessuna programmata',
      open: 'Vedi le pubblicazioni',
    },
    drafts: {
      title: 'Da pubblicare',
      allPublished: 'Tutto pubblicato',
      isNew: 'Nuovo',
      isChanged: 'Modificato',
      isBlocked: 'Bloccato',
    },
    live: {
      title: 'Online, ma non rispetta più le regole',
      clean: 'Tutto il contenuto online rispetta le regole.',
      open: 'Apri',
      openDocument: (title: string) => `Apri ${title}`,
      /** A row's title, the rule's name; the checks in Regole keep theirs. */
      ruleNames: { 'metric-without-value': 'Fonte senza valore' },
    },
    /** A scheduled release that failed (MainAvvisi). */
    failed: {
      title: 'Non è andata online',
      scheduledFor: (when: string, cause: string) =>
        `programmata per ${when}, ${cause}`,
      causes: {
        rules: 'bloccata dai controlli',
        conflict: 'c’erano contenuti più recenti',
        file: 'c’erano contenuti più recenti',
        trash: 'un file era nel Cestino',
      },
      open: 'Apri Pubblica',
    },
    sources: {
      title: 'Fonti dei numeri',
      healthy: 'Tutte aggiornate',
      problems: (count: string) => `${count} da controllare`,
      /** Only what is there: a zero says nothing. */
      detail: (failing: number, expired: number, awaiting: number) =>
        [
          failing > 0 && `${String(failing)} in errore`,
          expired === 1 && '1 scaduta',
          expired > 1 && `${String(expired)} scadute`,
          awaiting > 0 && `${String(awaiting)} senza lettura`,
        ]
          .filter(Boolean)
          .join(' · '),
      open: 'Apri Fonti',
    },
    ai: {
      title: 'Assistente AI',
      notConfigured: 'Non configurato',
      notConfiguredDetail:
        'Manca la chiave del modello: finché non c’è, nessuna proposta parte.',
      pending: 'Proposte da rivedere',
      month: (requests: string) =>
        `Questo mese · ${requests} ${requests === '1' ? 'richiesta' : 'richieste'}`,
      spend: (spent: string, budget: string) => `${spent} su ${budget}`,
      budget: 'Budget del mese usato',
    },
  },
} as const
