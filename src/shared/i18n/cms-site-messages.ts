/**
 * Copy of the CMS screens that set the site's look and wiring: Tema e
 * tipografia, Animazioni e cursore, Navigazione e SEO (mockups `cms-tema`,
 * `cms-animazioni`, `cms-navigazione`). The CMS is in Italian, see
 * `cms-messages.ts`.
 */

const SHARED = {
  loading: 'Caricamento della bozza…',
  errorTitle: 'Non riesco a leggere la bozza',
} as const

export const CMS_THEME_MESSAGES = {
  ...SHARED,
  title: 'Tema e tipografia',
  description:
    'Il tema del sito è un’estensione del tema neutral di Astryx. Si cambia qui, non nei componenti: tutto il sito usa solo token. Qui vedi i parametri salvati, non il codice generato.',
  scaleSection: 'Scala del testo',
  base: 'Base (px)',
  ratio: 'Rapporto',
  fontsSection: 'Font',
  fontsHint:
    'Solo il nome della famiglia, senza virgolette né fallback: il sito li aggiunge. Astryx non carica i font.',
  fontLabels: { heading: 'Titoli', body: 'Testo', code: 'Codice' },
  shapeSection: 'Forma e modalità',
  radius: 'Moltiplicatore dei raggi',
  radiusHint: '0 = angoli netti, 1 = quelli del tema, 3 = molto arrotondati.',
  mode: 'Modalità',
  modes: { light: 'Chiaro', dark: 'Scuro', system: 'Automatica' },
  projectColorsSection: 'Colori dei progetti',
  projectColorsHint:
    'Lastre, facce del blocco ed etichette usano questo colore in chiaro e in scuro. Il colore è parte del progetto: si pubblica con lui da Pubblica.',
  projectColumn: 'Progetto',
  tokenColumn: 'Token',
  tokenLabel: (project: string) => `Colore di ${project}`,
  tokens: {
    surface: 'surface',
    accent: 'accent',
    blue: 'blue',
    teal: 'teal',
    orange: 'orange',
    yellow: 'yellow',
  },
  colorsFailed: 'Non riesco a leggere i progetti.',
  colorSaveFailed: 'Colore non salvato: riprova.',
  noProjects: 'Nessun progetto.',
  limitsErrorTitle: 'Non riesco a leggere i limiti del tema',
} as const

export const CMS_MOTION_MESSAGES = {
  ...SHARED,
  title: 'Animazioni e cursore',
  description:
    'I tempi vengono dai token di movimento di Astryx: cambi due manopole del tema e tutto il sito si adegua. Sotto, i dettagli che sono solo nostri. «Riduci movimento» del lettore vince sempre.',
  themeSection: 'Manopole del tema (Astryx)',
  tempo: 'Tempo',
  tempoHint: 'Scala tutte le durate.',
  character: 'Carattere',
  characters: {
    crisp: 'crisp',
    standard: 'standard',
    expressive: 'expressive',
  },
  characterHint: 'expressive aggiunge un piccolo rimbalzo in entrata.',
  entrySection: 'Ingressi',
  entryDistance: 'Distanza di ingresso (px)',
  stagger: 'Cascata tra elementi (ms)',
  lineDelay: 'Ritardo tra righe del titolo (ms)',
  cursorSection: 'Cursore',
  cursorEnabled: 'Cursore personalizzato su desktop',
  cursorHint:
    'Punto di 6px + anello che lo insegue. Su touch e con «riduci movimento» non compare mai.',
  ringInertia: 'Inerzia dell’anello',
  ringInertiaHint: 'Più bassa = più lento a raggiungere il punto.',
  ringDiameter: 'Diametro: testo e spazio vuoto (px)',
  linkDiameter: 'Diametro: link e bottoni (px)',
  labelDiameter: 'Diametro: con etichetta (px)',
  magneticSection: 'Magnetico e inclinazione',
  magneticRadius: 'Raggio magnetico (px)',
  magneticStrength: 'Forza sul bottone',
  tiltPitch: 'Inclinazione schede · X (°)',
  tiltYaw: 'Inclinazione schede · Y (°)',
  limitsErrorTitle: 'Non riesco a leggere i limiti delle animazioni',
} as const

export const CMS_SITE_SETTINGS_MESSAGES = {
  ...SHARED,
  title: 'Navigazione e SEO',
  description:
    'Menu, lingue, indirizzi e come il sito appare su Google e quando lo condividi. Le bozze non vengono mai indicizzate.',
  menuSection: 'Menu principale',
  menuItem: { projects: 'Lavori', notes: 'Note', careerPath: 'Percorso' },
  menuVisible: (item: string) => `${item} visibile nel menu`,
  moveUp: (item: string) => `Sposta ${item} su`,
  moveDown: (item: string) => `Sposta ${item} giù`,
  cvButton: 'Bottone CV a destra',
  cvButtonHint: 'Porta al CV indicato in Profilo.',
  localesSection: 'Lingue',
  localesHint:
    'L’italiano è la lingua principale e resta sempre accesa. Una lingua spenta dà 404 e sparisce dal menu, da hreflang e dalla sitemap.',
  localeItalian: 'IT · principale',
  localeSwitch: (name: string) => `${name} attiva`,
  seoSection: 'SEO per pagina',
  seoHint:
    'Titolo e descrizione sono nella lingua scelta in alto; se manca, vale quella di riserva, campo per campo. Per Progetto e Nota usa {title} al posto del titolo del documento.',
  pages: {
    home: 'Home',
    projects: 'Lavori',
    careerPath: 'Percorso',
    notes: 'Note',
    project: 'Progetto (modello)',
    note: 'Nota (modello)',
    notFound: '404',
  },
  seoTitle: (page: string) => `Titolo · ${page}`,
  seoDescription: (page: string) => `Descrizione · ${page}`,
  seoImage: (page: string) => `Immagine · ${page}`,
  seoImagePlaceholder: 'Nessuna immagine',
  seoImageEmpty: 'Nessuna immagine in Media.',
  seoImageLoading: 'Caricamento di Media…',
  seoImageFailed: 'Non riesco a leggere Media.',
  titleCount: (count: number, advised: number) =>
    `${String(count)}/${String(advised)}`,
  redirectsSection: 'Indirizzi cambiati',
  redirectsHint:
    'Il sito attuale usa /projects/…: quel vecchio indirizzo funziona già. Qui aggiungi gli altri. Un :nome nel vecchio indirizzo si ripete nel nuovo; niente catene, niente indirizzi di altri siti.',
  redirectFrom: 'Vecchio indirizzo',
  redirectTo: 'Nuovo indirizzo',
  redirectStatus: 'Tipo',
  statuses: { 301: 'Permanente (301)', 302: 'Temporaneo (302)' },
  redirectAdd: 'Aggiungi un indirizzo',
  redirectRemove: (from: string) => `Togli il reindirizzamento di ${from}`,
  redirectsEmpty: 'Nessun indirizzo cambiato.',
  redirectsFull: (limit: number) => `Al massimo ${String(limit)} indirizzi.`,
  slugsSection: 'Indirizzi per lingua',
  slugsHint:
    'Un progetto o una nota può avere un indirizzo diverso in un’altra lingua, per esempio /en/lavori/compass. Chi non ha una riga mantiene il proprio indirizzo; il vecchio indirizzo porta al nuovo. Solo parole minuscole unite da trattini.',
  slugsEmpty: 'Nessun indirizzo per lingua.',
  slugKind: 'Tipo',
  slugKinds: { project: 'Progetto', note: 'Nota' },
  slugKey: (position: number) => `Chiave · riga ${String(position)}`,
  slugLocale: 'Lingua',
  slugValue: (position: number) => `Indirizzo · riga ${String(position)}`,
  slugAdd: 'Aggiungi un indirizzo per lingua',
  slugRemove: (position: number) => `Togli la riga ${String(position)}`,
  slugsFull: (limit: number) => `Al massimo ${String(limit)} indirizzi.`,
  limitsErrorTitle: 'Non riesco a leggere i limiti',
} as const
