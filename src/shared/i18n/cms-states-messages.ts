/**
 * The reference page of the shared states (`/cms/stati`, boards Stati and
 * TStati). These are the boards' sample sentences, not what a screen says.
 */
export const CMS_STATES_MESSAGES = {
  title: 'Stati comuni',
  description: 'Gli stessi messaggi in tutte le schermate, nello stesso posto.',
  save: 'Salvataggio, accanto al titolo',
  publish: 'Dopo «Pubblica», sotto il titolo',
  published: 'Pubblicato: il sito mostra la bozza.',
  scheduled: 'Pubblicazione programmata.',
  stale: {
    lead: 'La bozza è cambiata nel frattempo:',
    rest: 'ricontrolla e pubblica di nuovo.',
  },
  blocked: {
    lead: 'Pubblicazione bloccata dai controlli.',
    rest: 'Manca il titolo · italiano.',
  },
  unconfirmed: { lead: 'Pubblicazione non confermata:', rest: 'riprova.' },
  preview: 'Anteprima',
  previewLink: {
    lead: 'Il link vale un’ora.',
    rest: 'Mostra la bozza salvata, non il sito pubblico.',
    open: 'Apri l’anteprima',
  },
  previewFailed: { lead: 'Anteprima non creata:', rest: 'riprova.' },
  ai: 'Assistente AI',
  writing: 'Sto scrivendo…',
  cancel: 'Annulla',
  rejectReason: 'Perché la rifiuti?',
  reject: 'Conferma il rifiuto',
  keep: 'Tienila',
  budget: {
    lead: 'Budget del mese finito.',
    rest: 'Riparte il primo del mese.',
  },
  off: {
    lead: 'Non configurato.',
    rest: 'L’assistente è spento, il resto funziona.',
  },
  loading: 'Caricamento e lettura',
  unreachable: {
    lead: 'Il CMS non risponde.',
    rest: 'Ricarica la pagina tra qualche istante.',
  },
  empty: 'Elenco vuoto',
  emptyProjects: {
    title: 'Ancora nessun progetto',
    description:
      'Il primo che crei compare qui e in Lavori quando lo pubblichi.',
    action: 'Nuovo progetto',
  },
  emptyFilter: 'Nessuna nota in questo stato',
} as const
