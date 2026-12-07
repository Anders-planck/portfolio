/**
 * The copy of CMS Regole (ADR 0013: page-only copy lives in its route chunk;
 * the CMS is Italian only).
 */
export const RULES_MESSAGES = {
  title: 'Regole di pubblicazione',
  intro:
    'I controlli che girano mentre scrivi e di nuovo quando pubblichi. Un controllo che blocca ferma la pubblicazione finché il problema non è risolto.',
  loading: 'Caricamento delle regole…',
  loadFailed: 'Non riesco a leggere le regole: ricarica la pagina.',
  checks: {
    title: 'Controlli',
    tableLabel: 'Controlli di pubblicazione',
    columns: { check: 'Controllo', severity: 'Se fallisce', enabled: 'Attivo' },
    labels: {
      'metric-numbers': 'Ogni numero ha una fonte',
      placeholder: 'Nessun segnaposto tra parentesi quadre',
      'reserved-terms': 'Nessun termine riservato',
      'project-ai-section': 'Sezione AI compilata in ogni progetto',
      'alt-text': 'Testo alternativo per ogni immagine',
      'translation-coverage': 'Traduzioni mancanti',
      'image-weight': 'Immagini troppo pesanti',
      'unreviewed-ai': 'Proposte AI non ancora riviste',
    },
    severities: { block: 'Blocca', warn: 'Avvisa' },
    severityLabel: (check: string) => `Se fallisce: ${check}`,
    enabledLabel: (check: string) => `Attivo: ${check}`,
    alwaysOn: 'Blocca · sempre attivo',
    saveFailed: 'Scelta non salvata: riprova.',
  },
  reservedTerms: {
    title: 'Termini riservati',
    count: (count: string) => `Termini salvati: ${count}`,
    none: 'Nessun termine salvato.',
    /** What a stored term looks like: it is never shown again. */
    mask: '••••••••',
    storage:
      'Salvati come impronte cifrate nel database del sito, mai nel codice: dopo il salvataggio nessuno li può rileggere, nemmeno da qui.',
    fieldLabel: 'Termine',
    fieldDescription: 'Per toglierne uno, scrivilo di nuovo e premi «Rimuovi».',
    add: 'Aggiungi',
    remove: 'Rimuovi',
    outcomes: {
      added: 'Termine aggiunto.',
      'already-present': 'Questo termine c’era già.',
      'limit-reached': 'Hai raggiunto il numero massimo di termini.',
      removed: 'Termine rimosso.',
      'not-found': 'Nessun termine salvato è scritto così.',
      empty: 'Scrivi almeno una lettera o una cifra.',
      'too-short': 'Un termine di un solo carattere comparirebbe ovunque.',
      'too-many-words': 'Un termine è al massimo di quattro parole.',
      failed: 'Non salvato: riprova.',
    },
  },
  ai: {
    canTitle: 'Cosa può fare l’AI',
    can: [
      'Riformulare, accorciare, proporre titoli',
      'Preparare traduzioni in bozza',
      'Scrivere testi alternativi e descrizioni SEO',
      'Segnalare frasi da verificare',
    ],
    cannotTitle: 'Cosa non può fare l’AI',
    cannot: [
      'Aggiungere o cambiare numeri',
      'Pubblicare da sola',
      'Leggere o scrivere i progetti riservati',
      'Accettare le sue stesse proposte',
    ],
  },
} as const
