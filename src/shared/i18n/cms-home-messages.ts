/**
 * The copy of the CMS screens that edit Home (DATA-05): Pagine e capitoli,
 * Scena 3D and the preview link. Italian only, like the rest of the CMS
 * (`cms-messages.ts`).
 */
export const CMS_HOME_MESSAGES = {
  pages: {
    title: 'Pagine e capitoli',
    description: 'I capitoli della home, nell’ordine dello scroll',
    errorTitle: 'Non riesco a leggere la bozza',
    empty: 'La pagina non ha ancora capitoli.',
    listLabel: 'Capitoli della home',
    // Numbered: with no translation the rows would all read the same.
    unnamed: (chapterNumber: string) => `capitolo ${chapterNumber} senza nome`,
    // An unnamed chapter's name already says its number.
    chapterHeading: (chapterNumber: string, name: string) =>
      name === CMS_HOME_MESSAGES.pages.unnamed(chapterNumber)
        ? name
        : `${chapterNumber} · ${name}`,
    panelDescription: (chapterNumber: string) =>
      `Capitolo ${chapterNumber} della home`,
    stripLabel: 'Quota di scroll di ogni capitolo',
    stripChapter: (name: string, percent: string) =>
      `${name}, ${percent} per cento`,
    percent: (percent: string) => `${percent}%`,
    hidden: 'Nascosto',
    scrollShareDescription: (range: { start: string; end: string } | null) =>
      range === null
        ? 'Nascosto: non occupa scroll.'
        : `Dal ${range.start}% al ${range.end}% della pagina`,
    labelCount: (length: number, maxLength: number) =>
      `${String(length)} di ${String(maxLength)} caratteri`,
    labelOverLimit: (length: number, maxLength: number) =>
      `${String(length)} di ${String(maxLength)} caratteri: accorcia di ${String(length - maxLength)}.`,
    fields: {
      eyebrow: 'Occhiello',
      indexLabel: 'Nome nell’indice',
      indexLabelHint: (count: string) => `Vuoto: l’occhiello · ${count}`,
      title: 'Titolo',
      body: 'Testo',
      points: 'Punti, uno per riga',
      scrollShare: 'Peso nello scroll',
      isVisible: 'Visibile',
      source: 'Contenuto da',
    },
    profileSource: {
      lead: 'Titolo e testo vengono dal Profilo.',
      link: 'Modificali lì',
    },
    sources: {
      profile: 'Profilo · hero',
      faces: 'Scena 3D · facce',
      projects: (slabCount: string) => `Progetti · primi ${slabCount}`,
      page: 'Questa pagina · testo e punti',
      milestones: 'Profilo · tappe',
      contacts: 'Profilo · contatti',
    },
    /** A row's source where the choice's own words are longer than it needs. */
    pageRowSource: 'Questa pagina',
    ctas: {
      title: 'Inviti all’azione',
      label: 'Etichetta',
      href: 'Indirizzo',
      add: 'Aggiungi invito',
      remove: (label: string) => `Rimuovi ${label}`,
      removeShort: 'Rimuovi',
      empty: 'Nessun invito.',
      untitled: 'invito senza etichetta',
    },
    moveUpShort: 'Sposta su',
    moveDownShort: 'Sposta giù',
    moveUp: (name: string) => `Sposta su ${name}`,
    moveDown: (name: string) => `Sposta giù ${name}`,
    moved: (name: string, position: string, total: string) =>
      `${name}: posizione ${position} di ${total}`,
  },
  scene: {
    unnamedChapter: (chapterNumber: string) => `Cap. ${chapterNumber}`,
    title: 'Scena 3D',
    description: 'Il blocco della home',
    loading: 'Caricamento della bozza…',
    errorTitle: 'Non riesco a leggere la bozza',
    facesSection: 'Facce',
    behaviourSection: 'Comportamento',
    faceDescription: (faceNumber: string) => `Faccia ${faceNumber} del blocco`,
    faceUnnamed: (faceNumber: string) => `Faccia ${faceNumber}`,
    faceLabel: 'Etichetta (disciplina)',
    faceYear: 'Anno',
    faceYearError: (min: number, max: number) =>
      `Correggi l’anno: un numero da ${String(min)} a ${String(max)}.`,
    faceProject: 'Progetto',
    noProject: 'Nessun progetto',
    faceColor: 'Colore',
    faceColorFromProject: (colorName: string) => `Dal progetto · ${colorName}`,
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
    faceColorFixed: 'Neutro',
    changeInTheme: 'Cambia in Tema',
    faceSample: 'Così appare la faccia',
    preview: 'Anteprima',
    previewLabel: (faces: string) => `Il blocco con ${faces}`,
    previewChapter: 'Capitolo',
    motionSection: 'Movimento per capitolo',
    motionDescription: 'Come si muove il blocco mentre scorri',
    chapterCount: (count: number) =>
      count === 1 ? '1 capitolo' : `${String(count)} capitoli`,
    motionTurn: 'Rotazione',
    motionTurnRange: (min: string, max: string) => `Da ${min}° a +${max}°`,
    motionScale: 'Scala',
    motionStageX: 'Palco, a destra',
    motionStageY: 'Palco, in basso',
    motionArrangement: 'Disposizione',
    arrangements: {
      block: 'Blocco',
      disassemble: 'Smontato',
      gallery: 'Galleria',
    },
    motionEasing: 'Ritmo della rotazione',
    easings: { linear: 'Costante', out: 'Rallenta' },
    midChapter: (chapterName: string) => `${chapterName}, a metà capitolo`,
    measuresSection: 'Misure',
    measuresDescription: 'Dimensione e prospettiva',
    measuresSummary: (size: string, perspective: string) =>
      `${size} · prospettiva ${perspective.toLowerCase()}`,
    size: 'Grandezza',
    sizes: { small: 'Piccolo', medium: 'Medio', large: 'Grande' },
    perspective: 'Prospettiva',
    perspectives: { normal: 'Vicina', midrange: 'Media', distant: 'Lontana' },
    tilt: 'Inclinazione iniziale',
    tiltStep: (degrees: string) => `${degrees}°`,
    interactionSection: 'Interazione',
    interactionDescription: 'Cosa succede con mouse e dita',
    interactionSummary: (isDragged: boolean, isFollowing: boolean) => {
      if (isDragged && isFollowing) {
        return 'Trascina e segue il mouse'
      }
      if (isDragged) {
        return 'Si trascina'
      }
      return isFollowing ? 'Segue il mouse' : 'Ferma'
    },
    dragEnabled: 'Trascina per girare',
    dragHint: 'Scatta sulla faccia più vicina',
    dragPitchLimit: 'Limite di inclinazione al trascinamento',
    pointerEnabled: 'Segue il mouse',
    pointerHint: 'Solo con un mouse vero, e mai con «riduci movimento»',
    pointerYaw: 'In orizzontale',
    pointerPitch: 'In verticale',
    pointerAfterTurn: 'Dopo il primo tocco, inclinazione massima',
    publish: 'Pubblica la scena',
  },
  preview: {
    create: 'Anteprima',
    open: 'Apri l’anteprima',
    failed: 'Anteprima non creata: riprova.',
    hint: 'Il link vale un’ora e mostra la bozza salvata, non il sito pubblico.',
  },
} as const
