/**
 * The copy of CMS Regole (ADR 0013: page-only copy lives in its route chunk;
 * the CMS is Italian only).
 */
export const RULES_MESSAGES = {
  title: 'Regole di pubblicazione',
  intro: 'Girano mentre scrivi e di nuovo quando pubblichi.',
  loadFailed: 'Non riesco a leggere le regole: ricarica la pagina.',
  checks: {
    title: 'Controlli',
    listLabel: 'Controlli di pubblicazione',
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
    descriptions: {
      'metric-numbers': 'Niente numeri scritti a mano nei testi',
      placeholder: 'Testi ancora da scrivere',
      'reserved-terms': 'Confronto con l’elenco cifrato',
      'project-ai-section': 'Cosa ha fatto l’AI e cosa no',
      'alt-text': 'Serve a chi usa un lettore di schermo',
      'translation-coverage': 'Il sito mostra la lingua di riserva',
      'image-weight': 'Rallentano il primo caricamento',
      'unreviewed-ai': 'Nessun testo esce senza il tuo sì',
    },
    severities: { block: 'Blocca', warn: 'Avvisa' },
    severityLabel: (check: string) => `Se fallisce: ${check}`,
    enabledLabel: (check: string) => `Attivo: ${check}`,
    alwaysOn: 'Blocca · sempre attivo',
    saveFailed: 'Scelta non salvata: riprova.',
  },
  reservedTerms: {
    title: 'Termini riservati',
    count: (count: number) =>
      count === 1 ? '1 salvato' : `${String(count)} salvati`,
    none: 'Nessun termine salvato.',
    /** What a stored term looks like: it is never shown again. */
    mask: '••••',
    masks: 'Termini nascosti',
    storage:
      'Salvati cifrati: nemmeno tu puoi rileggerli. Per rimuoverne uno, riscrivilo.',
    fieldLabel: 'Termine',
    fieldPlaceholder: 'Al massimo quattro parole',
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
      'Riformulare e accorciare',
      'Tradurre in bozza',
      'Descrivere le immagini',
      'Proporre titoli e descrizioni',
      'Segnalare frasi da verificare',
    ],
    cannotTitle: 'Cosa non può fare',
    cannot: [
      'Aggiungere o cambiare numeri',
      'Pubblicare',
      'Leggere progetti e termini riservati',
      'Accettare le sue proposte',
    ],
  },
} as const
