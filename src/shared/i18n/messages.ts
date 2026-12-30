import type { Locale } from './locale'

/**
 * The copy of the site shell in one locale (DATA-05). Page content comes from
 * Convex; this holds only the words the shell itself shows. Every locale
 * file satisfies this type, so none can miss a key.
 */
export interface Messages {
  site: {
    /** The owner's name, as the title of the home page and of the site. */
    name: string
    /** The wordmark in the header and the footer. */
    wordmark: string
    description: string
  }
  navigation: {
    label: string
    footerLabel: string
    work: string
    notes: string
    careerPath: string
    cv: string
    openMenu: string
    closeMenu: string
    /** The accessible name of the phone menu. */
    menuName: string
  }
  language: {
    /** This locale's own name, as the language menu lists it. */
    name: string
    /** The short code on the menu button. */
    code: string
    menuLabel: string
    /** The menu button's accessible name; it contains the visible code. */
    menuButtonLabel: (code: string) => string
    menuHint: string
  }
  translationFallback: {
    title: (shownLanguage: string) => string
    description: string
    /** Each language's name as this locale writes it inside `title`. */
    languages: Record<Locale, string>
  }
  home: {
    /** Shown while Home's page or scene is not published. */
    emptyTitle: string
  }
  /** The head of Home's draft preview; its body copy is in its route chunk (ADR 0013). */
  homePreview: {
    title: string
  }
  /** The head of Percorso and its empty state; the rest is in its route chunk (ADR 0013). */
  percorso: {
    /** After the lead, only where the Block turns (immersive layout). */
    blockHint: string
    title: string
    description: string
    /** Shown while the Profile or every step is not published. */
    emptyTitle: string
  }
  metric: {
    /** Where a figure has no verified reading (never a guessed number). */
    unavailable: string
  }
  /** What the portrait says over the page (board Avviso). */
  siteNotice: {
    language: string
    offline: string
    idle: string
    awake: string
    close: string
  }
  /** A page that takes more than a second to load (board Attesa). */
  pageWaiting: {
    title: string
  }
  pageError: {
    title: string
    body: string
    retry: string
  }
  immersive: {
    /** The accessible name of the chapter index (Stepper). */
    chapterIndexLabel: string
    /** The accessible name of the ‹ › chapter navigation group. */
    chapterNavigationLabel: string
    previousChapter: string
    nextChapter: string
    /** Under the chapter navigation: what the Block and the scroll do. */
    stageHint: string
    /** The accessible name of the Block. */
    blockLabel: string
    /** How to turn the Block without dragging it: its face buttons and keys. */
    blockKeyboardHint: string
    /** The cursor label over the Block. */
    blockCursorLabel: string
    /** The cursor label over a gallery slab. */
    slabCursorLabel: string
    /** The bottom bar's hint, beside the scroll progress. */
    scrollHint: string
    /** Over the gallery: what hovering and clicking a slab does. */
    slabHint: string
    /** A chapter's eyebrow, e.g. "01 / Discipline". */
    chapterEyebrow: (chapterNumber: string, eyebrow: string) => string
    /** A step of the chapter index, e.g. "01 Discipline". */
    chapterIndexStep: (chapterNumber: string, eyebrow: string) => string
    /** The active chapter in the ‹ › navigation, e.g. "01 / 05 · Discipline". */
    chapterPosition: (
      chapterNumber: string,
      lastChapterNumber: string,
      eyebrow: string,
    ) => string
  }
  /** The head of the engine demo page; its body copy is in its route chunk (ADR 0013). */
  immersiveDemo: {
    title: string
    description: string
  }
  notFound: {
    /** The browser tab title of the 404 page. */
    documentTitle: (siteName: string) => string
    eyebrow: string
    title: string
    body: string
    homeLink: string
    workLink: string
  }
  notes: {
    /** The Note list's heading and browser tab title. */
    title: string
    intro: string
    topics: { ai: string; mobile: string; architecture: string }
    readingTime: (minutes: string) => string
    /** Under a note in the list: its topic and reading time. */
    cardMeta: (topic: string, readingTime: string) => string
    /** The custom cursor's label over a note link. */
    readCursor: string
    metricVerifiedAt: (date: string) => string
    metricUnavailable: string
  }
  projects: {
    /** The Lavori heading and browser tab title. */
    title: string
    /** The Lavori meta description. */
    intro: string
    /** GLOSSARY "Project kind", as a slab and a filter name it. */
    kinds: {
      work: string
      'open-source': string
      client: string
      personal: string
      prototype: string
    }
    /** GLOSSARY "Project stage". */
    stages: { production: string; development: string; design: string }
  }
}
