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
      openingIndexLabel: 'Nome dell’apertura nell’indice (vuoto: l’occhiello)',
      closingIndexLabel: 'Nome della chiusura nell’indice (vuoto: l’occhiello)',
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
      'Ogni tappa sta su una faccia del blocco. I pulsanti scambiano la faccia con la tappa vicina e non cambiano l’ordine cronologico: sul sito le tappe vanno dalla più vecchia alla più recente.',
    loading: 'Caricamento delle tappe…',
    errorTitle: 'Non riesco a leggere le tappe',
    limitsLoading: 'Caricamento dei limiti…',
    limitsErrorTitle: 'Non riesco a leggere i limiti dell’editor',
    empty: 'Nessuna tappa: aggiungine una.',
    add: 'Aggiungi tappa',
    addFailed: 'Non riesco ad aggiungere la tappa: riprova.',
    limitReached: 'Hai raggiunto il numero massimo di tappe.',
    reorderFailed: 'Non riesco a scambiare le facce: riprova.',
    reorderStale:
      'Una delle due tappe è cambiata nel frattempo: le facce non sono state scambiate, riprova.',
    waitForSave:
      'Aspetta il salvataggio della tappa aperta per scambiare le facce.',
    untitled: 'tappa senza titolo',
    /** The end of a step that is still going on. */
    ongoing: 'oggi',
    listLabel: 'Tappe del percorso, in ordine di faccia',
    faceBadge: (faceNumber: string) => `Faccia ${faceNumber}`,
    edit: (name: string) => `Modifica ${name}`,
    moveUp: (name: string) => `Scambia la faccia di ${name} con la tappa sopra`,
    moveDown: (name: string) =>
      `Scambia la faccia di ${name} con la tappa sotto`,
    moved: (name: string, faceNumber: string, otherName: string) =>
      `${name}: ora sulla faccia ${faceNumber}, scambiata con ${otherName}`,
    editing: (name: string) => `Tappa · ${name}`,
    close: 'Chiudi la tappa',
    pair: {
      title:
        'Facce scambiate: pubblica le due tappe insieme, così nessuna faccia resta doppia sul sito.',
      action: 'Pubblica le due tappe',
    },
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
      indexLabel: 'Nome nell’indice (vuoto: quello sulla faccia)',
      percorsoTitle: 'Titolo su Percorso (vuoto: ruolo e azienda)',
      note: 'Una riga sotto il ruolo',
      bullets: 'Cosa ho fatto, uno per riga',
      tags: 'Tecnologie, una per riga',
    },
    linesHint: (maxLines: number, maxLength: number) =>
      `Al massimo ${String(maxLines)} righe, ciascuna di ${String(maxLength)} caratteri.`,
    linesOverLimit: (maxLines: number, maxLength: number) =>
      `Troppo lungo: al massimo ${String(maxLines)} righe di ${String(maxLength)} caratteri. Il testo non è stato salvato, accorcialo.`,
    wholeYear: 'Solo l’anno',
    face: (faceNumber: string) => `Faccia ${faceNumber}`,
  },
} as const
