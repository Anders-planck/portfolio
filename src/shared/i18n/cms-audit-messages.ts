/**
 * Copy of the audit side of the CMS: Attività, Accessi and Panoramica (the
 * CMS is in Italian, see `cms-messages.ts`). Functions take the values they
 * interpolate.
 */
export const CMS_AUDIT_MESSAGES = {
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
