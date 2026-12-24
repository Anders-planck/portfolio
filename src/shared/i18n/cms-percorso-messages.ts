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
      openingIndexLabel: 'Nome dell’apertura nell’indice',
      closingIndexLabel: 'Nome della chiusura nell’indice',
    },
    emptyIndexHint: 'Vuoto: l’occhiello',
    row: 'Intestazione',
    rowSummary: 'Titolo, introduzione, numeri in evidenza',
    panelDescription: 'L’apertura della pagina Percorso',
    stats: {
      title: 'Numeri in evidenza',
      label: 'Etichetta',
      value: 'Valore (una metrica come {{m:chiave}}, o testo)',
      add: 'Aggiungi numero',
      remove: (label: string) => `Rimuovi ${label}`,
      moveUp: (label: string) => `Sposta su ${label}`,
      moveDown: (label: string) => `Sposta giù ${label}`,
      empty: 'Nessun numero.',
      max: (count: number) => `al massimo ${String(count)}`,
      untitled: 'numero senza etichetta',
    },
  },
  milestones: {
    section: 'Percorso',
    errorTitle: 'Non riesco a leggere le tappe',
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
    saveLost: (name: string) =>
      `Le ultime modifiche di «${name}» non sono state salvate: riaprila e riscrivile.`,
    listLabel: 'Tappe del percorso, in ordine di faccia',
    faceBadge: (faceNumber: string) => `Faccia ${faceNumber}`,
    panelDescription: (faceNumber: string) =>
      `Tappa · faccia ${faceNumber} del blocco`,
    swap: 'Scambia faccia',
    publish: 'Pubblica la tappa',
    remove: 'Elimina',
    removeFor: (name: string) => `Elimina la tappa ${name}`,
    removeTitle: (name: string) => `Eliminare la tappa ${name}?`,
    removeDescription:
      'La tappa va nel Cestino con tutte le sue lingue: da lì puoi ripristinarla.',
    removeLive: 'È pubblicata: esce dal sito con la prossima pubblicazione.',
    removeCancel: 'Annulla',
    removeConfirm: 'Elimina la tappa',
    removeFailed: { lead: 'Eliminazione non riuscita:', text: 'riprova.' },
    moveUp: (name: string) => `Scambia la faccia di ${name} con la tappa sopra`,
    moveDown: (name: string) =>
      `Scambia la faccia di ${name} con la tappa sotto`,
    moved: (name: string, faceNumber: string, otherName: string) =>
      `${name}: ora sulla faccia ${faceNumber}, scambiata con ${otherName}`,
    pair: {
      title:
        'Facce scambiate: pubblica le due tappe insieme, così nessuna faccia resta doppia sul sito.',
      action: 'Pubblica le due tappe',
    },
  },
  editor: {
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
      indexLabel: 'Nome nell’indice',
      percorsoTitle: 'Titolo su Percorso',
      note: 'Una riga sotto il ruolo',
      bullets: 'Cosa ho fatto, uno per riga',
      tags: 'Tecnologie, una per riga',
    },
    indexLabelHint: 'Vuoto: quello sulla faccia',
    percorsoTitleHint: 'Vuoto: ruolo e azienda',
    noteCount: (length: number, maxLength: number) =>
      `${String(length)} di ${String(maxLength)} caratteri`,
    noteOverLimit: (maxLength: number) =>
      `Troppo lunga: al massimo ${String(maxLength)} caratteri. Il testo non è stato salvato, accorcialo.`,
    linesHint: (maxLines: number, maxLength: number) =>
      `Al massimo ${String(maxLines)} righe, ciascuna di ${String(maxLength)} caratteri.`,
    linesOverLimit: (maxLines: number, maxLength: number) =>
      `Troppo lungo: al massimo ${String(maxLines)} righe di ${String(maxLength)} caratteri. Il testo non è stato salvato, accorcialo.`,
    wholeYear: 'Solo l’anno',
    face: (faceNumber: string) => `Faccia ${faceNumber}`,
  },
} as const
