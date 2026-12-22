/**
 * The copy of the CMS screens that edit Home (DATA-05): Pagine e capitoli,
 * Scena 3D and the preview link. Italian only, like the rest of the CMS
 * (`cms-messages.ts`).
 */
export const CMS_HOME_MESSAGES = {
  pages: {
    title: 'Pagine e capitoli',
    description:
      'Ogni pagina immersiva è una sequenza di capitoli legati allo scroll. Qui scegli ordine, titoli, quanto scroll occupa ciascuno e da dove prende i contenuti.',
    homeHeading: 'Home · capitoli',
    loading: 'Caricamento della bozza…',
    errorTitle: 'Non riesco a leggere la bozza',
    empty: 'La pagina non ha ancora capitoli.',
    chapterHeading: (chapterNumber: string, eyebrow: string) =>
      `${chapterNumber} · ${eyebrow === '' ? 'capitolo senza nome' : eyebrow}`,
    scrollShareDescription: (range: { start: string; end: string } | null) =>
      range === null
        ? 'Più alto = capitolo più lento.'
        : `Più alto = capitolo più lento. Scroll ${range.start}–${range.end}%`,
    fields: {
      eyebrow: 'Occhiello',
      indexLabel: 'Nome nell’indice (vuoto: l’occhiello)',
      title: 'Titolo',
      body: 'Testo',
      points: 'Punti, uno per riga',
      scrollShare: 'Peso nello scroll',
      isVisible: 'Visibile',
      source: 'Contenuto da',
    },
    profileSourceNote:
      'Titolo e testo arrivano dal Profilo (hero della home): si modificano lì.',
    sources: {
      profile: 'Profilo · hero',
      faces: 'Scena 3D · facce',
      projects: (slabCount: string) => `Progetti · primi ${slabCount}`,
      page: 'Questa pagina · testo e punti',
      milestones: 'Profilo · tappe',
      contacts: 'Profilo · contatti',
    },
    ctas: {
      title: 'Inviti all’azione',
      label: 'Etichetta',
      href: 'Indirizzo',
      add: 'Aggiungi invito',
      remove: (label: string) => `Rimuovi ${label}`,
      empty: 'Nessun invito.',
      untitled: 'invito senza etichetta',
    },
    moveUp: (name: string) => `Sposta su ${name}`,
    moveDown: (name: string) => `Sposta giù ${name}`,
    moved: (name: string, position: string, total: string) =>
      `${name}: posizione ${position} di ${total}`,
  },
  scene: {
    title: 'Scena 3D',
    description:
      'Il blocco della home: facce, colori, misure e come si muove in ogni capitolo.',
    loading: 'Caricamento della bozza…',
    errorTitle: 'Non riesco a leggere la bozza',
    facesSection: 'Facce',
    faceHeading: (faceNumber: string) => `Faccia ${faceNumber}`,
    faceLabel: 'Etichetta (disciplina)',
    faceYear: 'Anno',
    faceProject: 'Progetto',
    noProject: 'Nessun progetto',
    faceColor: (colorName: string) => `Colore dal progetto: ${colorName}`,
    colorNames: {
      surface: 'neutro',
      accent: 'accento',
      blue: 'blu',
      teal: 'verde acqua',
      orange: 'arancio',
      yellow: 'giallo',
      purple: 'viola',
      gray: 'grigio',
    },
    colorsNote:
      'I colori sono del progetto e del tema: se cambi tema, il blocco lo segue.',
    motionSection: 'Movimento per capitolo',
    motionTurn: (chapterName: string) => `Rotazione · ${chapterName} (°)`,
    motionScale: (chapterName: string) => `Scala · ${chapterName}`,
    motionStageX: (chapterName: string) =>
      `Palco, a destra · ${chapterName} (rem)`,
    motionStageY: (chapterName: string) =>
      `Palco, in basso · ${chapterName} (rem)`,
    motionArrangement: (chapterName: string) => `Disposizione · ${chapterName}`,
    arrangements: {
      block: 'Blocco',
      disassemble: 'Smontato',
      gallery: 'Galleria',
    },
    motionEasing: (chapterName: string) =>
      `Ritmo della rotazione · ${chapterName}`,
    easings: { linear: 'Costante', out: 'Rallenta' },
    measuresSection: 'Misure',
    size: 'Grandezza',
    sizes: { small: 'Piccolo', medium: 'Medio', large: 'Grande' },
    perspective: 'Prospettiva',
    perspectives: { normal: 'Vicina', midrange: 'Media', distant: 'Lontana' },
    tilt: 'Inclinazione iniziale',
    tiltStep: (degrees: string) => `${degrees}°`,
    interactionSection: 'Interazione',
    dragEnabled: 'Trascina per girare (scatta sempre sulla faccia più vicina)',
    dragPitchLimit: 'Limite di inclinazione al trascinamento (°)',
    pointerEnabled: 'Segue il mouse (mai su touch né con «riduci movimento»)',
    pointerYaw: 'Segue il mouse · orizzontale (°)',
    pointerPitch: 'Segue il mouse · verticale (°)',
    pointerAfterTurn: 'Dopo il primo tocco, inclinazione massima (°)',
  },
  preview: {
    create: 'Anteprima',
    open: 'Apri l’anteprima',
    failed: 'Anteprima non creata: riprova.',
    hint: 'Il link vale un’ora e mostra la bozza salvata, non il sito pubblico.',
  },
} as const
