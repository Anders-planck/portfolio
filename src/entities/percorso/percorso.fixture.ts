import type { PercorsoMilestone, ReadyPercorso } from './percorso-query-options'

/** Plain rendered prose, as Convex sends text with no metric in it. */
export function toRenderedText(text: string) {
  return [{ kind: 'text' as const, text }]
}

export function createPercorsoMilestone(
  key: string,
  faceNumber: PercorsoMilestone['faceNumber'],
  startedYear: number,
): PercorsoMilestone {
  return {
    key,
    faceNumber,
    startedOn: { year: startedYear, month: null },
    endedOn: null,
    title: toRenderedText(`Ruolo ${key}`),
    faceLabel: toRenderedText(`Faccia ${key}`),
    indexLabel: [],
    percorsoTitle: [],
    note: toRenderedText(`Nota ${key}`),
    bullets: [toRenderedText(`Punto ${key}`)],
    tags: [toRenderedText('TypeScript')],
  }
}

/** A published Percorso with two steps, a metric stat and an unavailable one. */
export const READY_PERCORSO: ReadyPercorso = {
  status: 'ready',
  shownLocale: 'it',
  title: toRenderedText('Da Ferrara, un passo alla volta.'),
  lead: toRenderedText('Ogni tappa è una faccia del blocco.'),
  openingIndexLabel: [],
  closingIndexLabel: [],
  stats: [
    {
      label: toRenderedText('Download/anno'),
      value: [
        { kind: 'metric', key: 'sdk-downloads', text: '8.489', verifiedAt: 1 },
      ],
    },
    {
      label: toRenderedText('Lingue'),
      value: [{ kind: 'unavailable', key: 'languages-count' }],
    },
  ],
  milestones: [
    createPercorsoMilestone('unife', 3, 2020),
    createPercorsoMilestone('madisoft', 1, 2026),
  ],
  skills: {
    frontend: toRenderedText('React, TypeScript'),
    backend: toRenderedText('Laravel'),
    infra: toRenderedText('Docker'),
  },
  languages: toRenderedText('Francese madrelingua · italiano · inglese'),
}
