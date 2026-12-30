import type { Messages } from './messages'

export const MESSAGES_EN: Messages = {
  site: {
    name: 'Anders Planck',
    wordmark: 'anders/planck',
    description: 'Frontend and full-stack in TypeScript.',
  },
  navigation: {
    label: 'Main navigation',
    footerLabel: 'Site navigation',
    work: 'Work',
    notes: 'Notes',
    careerPath: 'Path',
    cv: 'CV · PDF',
    openMenu: 'Open the menu',
    closeMenu: 'Close the menu',
    menuName: 'Main',
  },
  language: {
    name: 'English',
    code: 'EN',
    menuLabel: 'Language',
    menuButtonLabel: (code) => `Language: ${code}`,
    menuHint: 'Switching language keeps you on the same page.',
  },
  translationFallback: {
    title: (shownLanguage) =>
      `This page is not translated yet: you are reading it in ${shownLanguage}.`,
    description: 'Menus and navigation stay in the language you chose.',
    languages: { it: 'Italian', en: 'English', fr: 'French', de: 'German' },
  },
  home: {
    emptyTitle: 'The home page is not published yet.',
  },
  homePreview: {
    title: 'Home preview',
  },
  percorso: {
    blockHint: 'Scroll: each step is a face of the block.',
    title: 'Career path',
    description:
      'The steps of my career: studies, companies and projects, one step for each face of the block.',
    emptyTitle: 'The career path is not published yet.',
  },
  metric: {
    unavailable: 'n/a',
  },
  siteNotice: {
    language: 'Hello! The site is in English now.',
    offline: 'You’re offline. You can still read what you’ve already opened.',
    idle: 'If you stop, I’ll stop too.',
    awake: 'I’m back.',
    close: 'Close',
  },
  pageWaiting: {
    title: 'One moment, it’s on its way.',
  },
  pageError: {
    title: 'Something went wrong.',
    body: 'The page did not load. Try again in a moment.',
    retry: 'Try again',
  },
  immersive: {
    chapterIndexLabel: 'Chapters',
    chapterNavigationLabel: 'Chapter',
    previousChapter: 'Previous chapter',
    nextChapter: 'Next chapter',
    stageHint: 'Drag the block to turn it · scroll to change chapter',
    blockLabel: 'Block',
    blockKeyboardHint:
      'Press a face to bring it to the front; the left and right arrows turn the block.',
    blockCursorLabel: 'Drag',
    slabCursorLabel: 'Open',
    scrollHint: 'Scroll to take the block apart',
    slabHint: 'Hover a slab, then click: the project opens',
    chapterEyebrow: (chapterNumber, eyebrow) => `${chapterNumber} / ${eyebrow}`,
    chapterIndexStep: (chapterNumber, eyebrow) => `${chapterNumber} ${eyebrow}`,
    chapterPosition: (chapterNumber, lastChapterNumber, eyebrow) =>
      `${chapterNumber} / ${lastChapterNumber} · ${eyebrow}`,
  },
  immersiveDemo: {
    title: 'Immersive engine demo',
    description:
      'A test page for the engine of the immersive pages, with placeholder copy.',
  },
  notFound: {
    documentTitle: (siteName) => `Page not found · ${siteName}`,
    eyebrow: 'Error 404',
    title: 'This page does not exist, or not anymore.',
    body: 'The block came apart. Let’s go back to where things are in place.',
    homeLink: 'Back to home',
    workLink: 'See the work',
  },
  notes: {
    title: 'Notes',
    intro:
      'How I build software with agents without losing control, and what I learn from projects. Written in Markdown, in four languages when I translate them.',
    topics: {
      ai: 'AI',
      mobile: 'Mobile',
      architecture: 'Architecture',
    },
    readingTime: (minutes) => `${minutes} min`,
    cardMeta: (topic, readingTime) => `${topic} · ${readingTime}`,
    readCursor: 'Read',
    metricVerifiedAt: (date) => `checked on ${date}`,
    metricUnavailable: 'figure unavailable',
  },
  projects: {
    title: 'Work',
    intro:
      'The projects I have worked on: what I built, how, where AI is involved, and the limits stated plainly.',
    kinds: {
      work: 'Work',
      'open-source': 'Open source',
      client: 'Real client',
      personal: 'Personal project',
      prototype: 'Prototype',
    },
    stages: {
      production: 'In production',
      development: 'In development',
      design: 'Spec and design',
    },
  },
}
