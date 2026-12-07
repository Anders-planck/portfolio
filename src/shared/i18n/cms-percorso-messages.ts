/**
 * The copy of the CMS editors of Percorso (DATA-05): the header's heading,
 * lead and stats in Profilo, and the list and form of the career steps.
 * Italian only, like the rest of the CMS (`cms-messages.ts`).
 */
export const CMS_PERCORSO_MESSAGES = {
  header: {
    section: 'Percorso · intestazione',
    description:
      'Titolo e introduzione della pagina Percorso e i numeri sotto: ogni cifra è un riferimento a una metrica, così non può dire il falso.',
    fields: {
      percorsoTitle: 'Titolo di Percorso',
      percorsoLead: 'Introduzione di Percorso',
    },
    stats: {
      title: 'Numeri in evidenza',
      label: 'Etichetta',
      value: 'Valore (una metrica come {{m:chiave}}, o testo)',
      add: 'Aggiungi numero',
      remove: (label: string) => `Rimuovi ${label}`,
      moveUp: (label: string) => `Sposta su ${label}`,
      moveDown: (label: string) => `Sposta giù ${label}`,
      empty: 'Nessun numero.',
      untitled: 'numero senza etichetta',
    },
  },
  milestones: {
    section: 'Percorso · tappe',
    description:
      'Ogni tappa è una faccia del blocco. Sul sito le tappe vanno dalla più vecchia alla più recente; qui l’ordine è quello delle facce.',
    loading: 'Caricamento delle tappe…',
    errorTitle: 'Non riesco a leggere le tappe',
    limitsLoading: 'Caricamento dei limiti…',
    limitsErrorTitle: 'Non riesco a leggere i limiti dell’editor',
    empty: 'Nessuna tappa: aggiungine una.',
    add: 'Aggiungi tappa',
    addFailed: 'Non riesco ad aggiungere la tappa: riprova.',
    limitReached: 'Hai raggiunto il numero massimo di tappe.',
    reorderFailed: 'Non riesco a spostare la tappa: riprova.',
    untitled: 'tappa senza titolo',
    /** The end of a step that is still going on. */
    ongoing: 'oggi',
    listLabel: 'Tappe del percorso',
    faceBadge: (faceNumber: string) => `Faccia ${faceNumber}`,
    edit: (name: string) => `Modifica ${name}`,
    moveUp: (name: string) => `Sposta su ${name}`,
    moveDown: (name: string) => `Sposta giù ${name}`,
    moved: (name: string, faceNumber: string) =>
      `${name}: ora sulla faccia ${faceNumber}`,
    editing: (name: string) => `Tappa · ${name}`,
    close: 'Chiudi la tappa',
  },
  editor: {
    loading: 'Caricamento della bozza…',
    errorTitle: 'Non riesco a leggere la bozza',
    periodSection: 'Periodo e faccia',
    copySection: 'Testi',
    fields: {
      startYear: 'Anno di inizio',
      startMonth: 'Mese di inizio',
      isOngoing: 'In corso',
      endYear: 'Anno di fine',
      endMonth: 'Mese di fine',
      faceNumber: 'Faccia del blocco',
      title: 'Ruolo e azienda',
      faceLabel: 'Nome breve sulla faccia',
      note: 'Una riga sotto il ruolo',
      bullets: 'Cosa ho fatto, uno per riga',
      tags: 'Tecnologie, una per riga',
    },
    linesHint: (maxLines: number, maxLength: number) =>
      `Al massimo ${String(maxLines)} righe, ciascuna di ${String(maxLength)} caratteri.`,
    wholeYear: 'Solo l’anno',
    face: (faceNumber: string) => `Faccia ${faceNumber}`,
  },
} as const
