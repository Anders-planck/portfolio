import type { PageContent, PageFields } from '../../entities/page/page-draft'

/** Three of Home's chapters, as the page draft holds them. */
export const PAGE_FIELDS: PageFields = {
  chapters: [
    { key: 'hero', scrollShare: 15, isVisible: true, source: 'profile' },
    { key: 'ai', scrollShare: 16, isVisible: true, source: 'page' },
    { key: 'contatti', scrollShare: 15, isVisible: true, source: 'contacts' },
  ],
}

export const PAGE_CONTENT: PageContent = {
  chapters: [
    {
      chapterKey: 'hero',
      eyebrow: 'Hero',
      title: '',
      body: '',
      points: [],
      ctas: [{ label: 'Tutti i lavori', href: '/lavori' }],
    },
    {
      chapterKey: 'ai',
      eyebrow: 'Come uso l’AI',
      title: 'Gli agenti propongono, io rivedo.',
      body: 'Leggo il diff prima del merge.',
      points: ['Errori di architettura'],
      ctas: [],
    },
  ],
}
