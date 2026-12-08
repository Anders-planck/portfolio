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
      notConfigured: 'Non configurato',
      notConfiguredDetail:
        'Manca la chiave del modello: finché non c’è, nessuna proposta parte.',
      pending: (count: string) =>
        count === '1' ? '1 proposta in attesa' : `${count} proposte in attesa`,
      spend: (spent: string, budget: string, requests: string) =>
        `Questo mese ${spent} su ${budget} · ${requests} richieste`,
    },
  },
} as const
