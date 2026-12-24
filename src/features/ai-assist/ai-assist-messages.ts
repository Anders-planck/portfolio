import type { AiMode, AiSuggestion } from './ai-assist-types'

/** The copy of the AI assistant panel (ADR 0013: the CMS is Italian only). */
export const AI_ASSIST_MESSAGES = {
  loading: 'Sto controllando l’assistente…',
  loadFailed: 'Non riesco a leggere l’assistente: ricarica la pagina.',
  notConfigured:
    'L’assistente non è ancora attivo: manca la chiave del servizio. Il resto del CMS funziona come sempre.',
  footnote:
    'Non aggiunge numeri: se servono, li prende dalle Fonti. Ogni modifica resta in bozza finché non pubblichi.',
  modes: {
    rewrite: 'Riscrivi',
    shorten: 'Accorcia',
    'verify-claims': 'Verifica le affermazioni',
    clarity: 'Rendi più chiaro',
    title: 'Proponi un titolo',
    repetitions: 'Trova le ripetizioni',
    translate: 'Traduci dall’italiano',
    'alt-text': 'Descrivi l’immagine',
    'seo-title': 'Proponi il titolo SEO',
    'seo-description': 'Proponi la descrizione SEO',
  } satisfies Record<AiMode, string>,
  modeGroup: 'Cosa vuoi chiedere',
  progress: 'Avanzamento della proposta',
  status: {
    running: 'Sto scrivendo la proposta…',
    ready: 'Proposta pronta: decidi tu.',
    accepted: 'Accettata: il testo è in bozza.',
    rejected: 'Rifiutata.',
    failed: 'Non è riuscita.',
    cancelled: 'Annullata.',
  } satisfies Record<AiSuggestion['status'], string>,
  steps: {
    after: 'Proposta',
    why: 'Perché',
  },
  costLine: (model: string, cost: string) => `${model} · costo stimato ${cost}`,
  /** The line over a proposal waiting for the owner (the boards). */
  readyLine: (model: string, cost: string) =>
    `Proposta pronta · ${model} · costo stimato ${cost}`,
  monthLine: (spent: string, budget: string) =>
    `Questo mese ${spent} su ${budget}`,
  accept: 'Accetta',
  reject: 'Rifiuta',
  regenerate: 'Rigenera',
  cancel: 'Annulla',
  retry: 'Riprova',
  notApplied: 'Accettata, ma non ancora nel testo.',
  applyAccepted: 'Metti nel testo',
  undo: 'Annulla l’accettazione',
  reviewHint:
    'Resta «da rivedere» finché non la rileggi e la segni come rivista.',
  reasonLabel: 'Perché la rifiuti?',
  reasonHelp: 'Serve a ricordare cosa non andava; non cambia il testo.',
  confirmReject: 'Conferma il rifiuto',
  keepProposal: 'Tienila',
  rejectedWith: (reason: string) => `Rifiutata: ${reason}`,
  stale:
    'Il testo è cambiato dopo la proposta: rigenerala per partire dal testo di adesso.',
  failures: {
    timeout: 'Il servizio ha risposto troppo tardi.',
    'rate-limit': 'Troppe richieste in poco tempo: aspetta un momento.',
    refusal: 'Il servizio ha rifiutato di rispondere a questo testo.',
    unavailable: 'Il servizio non risponde.',
    'cut-off':
      'La risposta è stata interrotta perché troppo lunga: prova con un testo più corto.',
    empty: 'La proposta era vuota.',
    'too-long': 'La proposta era più lunga del consentito.',
    'free-numeral':
      'La proposta aveva un numero scritto a mano: i numeri vengono dalle Fonti.',
    placeholder: 'La proposta aveva un segnaposto non risolto.',
    'malformed-reference':
      'La proposta aveva un riferimento a un numero rotto.',
    'unknown-metric':
      'La proposta citava un numero che non esiste nelle Fonti.',
    'invented-number':
      'La proposta aggiungeva un numero che il testo non aveva.',
    'reserved-term': 'La proposta conteneva un termine riservato.',
  } as const,
  start: {
    'not-configured':
      'L’assistente non è attivo: manca la chiave del servizio.',
    'budget-exceeded':
      'Il budget del mese è finito: riprova dal mese prossimo.',
    'no-document': 'Questo contenuto non c’è più.',
    'no-source': 'Non c’è ancora un testo da cui partire.',
    'source-too-long': 'Il testo è troppo lungo per l’assistente.',
    'mode-not-allowed': 'Questa richiesta non è possibile qui.',
    'reserved-project':
      'Questo progetto è riservato: il suo testo non esce mai verso l’assistente.',
    'reserved-term-in-source':
      'Il testo contiene un termine riservato: non lo mando all’assistente.',
    'no-image': 'Non riesco a leggere l’immagine: manca il suo indirizzo.',
    'no-suggestion': 'Questa proposta non c’è più.',
    'not-retryable': 'Questa proposta non si può ripetere.',
  } as const,
  decision: {
    'no-suggestion': 'Questa proposta non c’è più.',
    'not-allowed': 'Questa proposta è già stata decisa.',
    'reason-required': 'Scrivi perché la rifiuti.',
    'reserved-term':
      'Nel frattempo un termine della proposta è diventato riservato: non la accetto.',
    stale:
      'Il testo è cambiato (o non è ancora salvato): non lo tocco. Riprova tra un istante.',
  } as const,
  failedToRun: 'Non sono riuscito a parlare con il server: riprova.',
} as const
