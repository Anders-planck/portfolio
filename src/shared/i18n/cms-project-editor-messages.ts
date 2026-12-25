/** What the project editor says around its fields. */
export const CMS_PROJECT_EDITOR_MESSAGES = {
  back: 'Tutti i progetti',
  notFoundTitle: 'Questo progetto non esiste',
  loading: 'Caricamento della bozza…',
  errorTitle: 'Non riesco a leggere la bozza',
  untitled: 'Progetto senza titolo',
  sectionsLabel: 'Sezioni del progetto',
  publishProject: 'Pubblica il progetto',
  checks: {
    title: 'Controlli',
    description: 'Girano mentre scrivi',
    loading: 'Controllo in corso…',
    clean: 'Nessun blocco, nessun avviso',
    noBlocks: 'nessun blocco',
    blocks: (count: number) =>
      count === 1 ? '1 blocco' : `${String(count)} blocchi`,
    warnings: (count: number) =>
      count === 1 ? 'un avviso' : `${String(count)} avvisi`,
    blockBadge: (count: number) =>
      count === 1 ? '1 blocco' : `${String(count)} blocchi`,
    warnBadge: (count: number) =>
      count === 1 ? '1 avviso' : `${String(count)} avvisi`,
    passedSign: 'Superato',
    passed: {
      'metric-numbers': 'Ogni numero ha una fonte',
      'project-ai-section': 'Sezione AI compilata',
      placeholder: 'Nessun segnaposto',
    },
    /** A block said under the field it is on, when it says more than its row. */
    fieldErrors: {
      'project-problem-title':
        'Manca il titolo del problema: senza, il progetto non si pubblica.',
    } as Readonly<Record<string, string>>,
  },
  /** The rows of the editor and the head of each one's panel. */
  sections: {
    card: {
      title: 'Scheda',
      step: 'Scheda',
      description: 'Come si presenta il progetto',
    },
    stats: {
      title: 'Numeri',
      step: 'Numeri',
      description: '«In breve», al massimo otto',
    },
    problem: {
      title: 'Problema',
      step: 'Problema',
      description: 'Capitolo 01 · faccia 1 del blocco',
    },
    architecture: {
      title: 'Architettura',
      step: 'Architettura',
      description: 'Capitolo 02 · gli strati della pila',
    },
    ai: {
      title: 'AI',
      step: 'AI',
      description: 'Capitolo 03 · cosa ha fatto e cosa no',
    },
    limits: {
      title: 'Limiti e lezioni',
      step: 'Limiti',
      description: 'Capitolo 04 · detto chiaro',
    },
    slab: {
      title: 'Lastra 3D',
      step: 'Lastra',
      description: 'In home, in Lavori e sul blocco',
    },
    seo: {
      title: 'SEO',
      step: 'SEO',
      description: 'Se lasci vuoto valgono titolo e sottotitolo',
    },
  },
  summaries: {
    card: 'Titolo, tipo, periodo, collegamenti',
    problem: 'Titolo e testo',
    seo: 'Titolo, descrizione, indirizzo',
    noAgentShare: 'Nessun commit con un agente',
    agentShare: (count: string, total: string) =>
      `${count} di ${total} con un agente`,
    aiWritten: 'Testi scritti',
    aiEmpty: 'Da scrivere',
    limitCount: (count: number) =>
      count === 1 ? '1 limite' : `${String(count)} limiti`,
    stepCount: (count: number) =>
      count === 1 ? '1 passaggio' : `${String(count)} passaggi`,
  },
  limitsBadge: 'Vuoto',
  limitsPanelBadge: 'Manca un testo',
  preview: {
    title: 'Anteprima',
    works: 'Lavori',
    block: 'Il blocco con Problema, Architettura, AI, Limiti',
    faces: ['Problema', 'Architettura', 'AI', 'Limiti'],
    chapter: '01 · Problema',
    /** Where the problem's title goes while it has none. */
    problemTitleMissing: 'Titolo mancante',
    cover: 'La lastra con riga e numero del progetto',
    format: 'Formato',
    desktop: 'Computer',
    phone: 'Telefono',
  },
  checksFailed: 'Non riesco a leggere i controlli',
  findingFields: {
    title: 'Titolo',
    subtitle: 'Sottotitolo',
    whenText: 'Quando, in parole',
    sourceText: 'Fonte dei numeri',
    line: 'Riga della lastra',
    proof: 'Prova della lastra',
    problemTitle: 'Titolo del problema',
    problem: 'Problema',
    architectureNote: 'Nota sull’architettura',
    aiProduct: 'AI nel prodotto',
    aiDev: 'AI nello sviluppo',
    aiShareLabel: 'Cosa conta la quota di AI',
    learned: 'Cosa ho imparato',
    seoTitle: 'Titolo SEO',
    seoDescription: 'Descrizione SEO',
    seoSlug: 'Indirizzo in questa lingua',
    organization: 'Organizzazione',
    'links.repo': 'Repository',
    'links.npm': 'Pacchetto npm',
    'links.live': 'Sito online',
    content: 'Tutti i testi',
  } as Readonly<Record<string, string>>,
  /** A finding inside a list, by the list and the part of the item. */
  findingItems: {
    'stats.label': (position: string) => `Numero ${position}, etichetta`,
    'stats.value': (position: string) => `Numero ${position}, valore`,
    'architecture.title': (position: string) => `Passo ${position}, titolo`,
    'architecture.detail': (position: string) => `Passo ${position}, dettaglio`,
    'limits.': (position: string) => `Limite ${position}`,
  } as Readonly<Record<string, (position: string) => string>>,
  otherField: 'Altro campo',
} as const
