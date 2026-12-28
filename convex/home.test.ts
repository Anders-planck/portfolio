import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { api } from './_generated/api'
import type { RenderedText } from './model/home/view'
import { createOwnerBackend, type SignedInBackend } from './owner.fixture'
import { keepBlockingFindings } from './publish.fixture'
import { publishSeed } from './seed.fixture'

const PREVIEW_SECRET = 'test-preview-secret-of-at-least-32-bytes'
const HOME_PAGE = { collection: 'page', key: 'home' } as const
const HOME_SCENE = { collection: 'scene', key: 'home' } as const

type Backend = SignedInBackend

/** The owner's backend with the seed Profile and Home published. */
async function createSeededBackend() {
  const backend = await createOwnerBackend()
  await publishSeed(backend)
  return backend
}

async function readHome(backend: Backend) {
  const home = await backend.query(api.home.getPublished, { locales: ['it'] })
  if (home.status !== 'ready') {
    throw new Error('Expected a published Home')
  }
  return home
}

/** The text a reader sees, an unavailable figure left blank. */
const textOf = (segments: RenderedText | undefined) =>
  (segments ?? [])
    .map((segment) => (segment.kind === 'unavailable' ? '' : segment.text))
    .join('')

async function readChapterTitles(backend: Backend) {
  return (await readHome(backend)).chapters.map((chapter) =>
    textOf(chapter.title),
  )
}

async function readEditablePage(backend: Backend) {
  const draft = await backend.query(api.content.getEditableDraft, {
    ...HOME_PAGE,
    locale: 'it',
  })
  if (draft.collection !== 'page') {
    throw new Error('Expected the page draft')
  }
  return draft
}

/** Saves the Italian copy with one chapter's title changed. */
async function saveChapterTitle(
  backend: Backend,
  chapterKey: string,
  title: string,
) {
  const { content } = await readEditablePage(backend)
  return backend.mutation(api.content.saveDraft, {
    edit: {
      ...HOME_PAGE,
      localeEdit: {
        locale: 'it',
        content: {
          chapters: content.chapters.map((chapter) =>
            chapter.chapterKey === chapterKey ? { ...chapter, title } : chapter,
          ),
        },
      },
    },
  })
}

function publishPage(backend: Backend, revision: number) {
  return backend.mutation(api.content.publish, {
    selection: [{ ...HOME_PAGE, revision }],
    note: '',
    requestId: crypto.randomUUID(),
  })
}

describe('Home chapters', () => {
  test('a chapter edit stays off Home until it is published', async () => {
    const backend = await createSeededBackend()
    const { revision } = await saveChapterTitle(backend, 'ai', 'Rivedo io.')

    expect(await readChapterTitles(backend)).not.toContain('Rivedo io.')
    await publishPage(backend, revision)
    expect(await readChapterTitles(backend)).toContain('Rivedo io.')
  })

  test('a reordered and partly hidden chapter list is what Home shows', async () => {
    const backend = await createSeededBackend()
    const { fields } = await readEditablePage(backend)
    const [hero, discipline, ...rest] = fields.chapters
    if (hero === undefined || discipline === undefined) {
      throw new Error('Expected the seeded chapters')
    }
    const { revision } = await backend.mutation(api.content.saveDraft, {
      edit: {
        ...HOME_PAGE,
        fields: {
          chapters: [discipline, { ...hero, isVisible: false }, ...rest],
        },
      },
    })
    await publishPage(backend, revision)

    const keys = (await readHome(backend)).chapters.map(
      (chapter) => chapter.key,
    )
    expect(keys).toEqual(['discipline', 'lavori', 'ai', 'percorso', 'contatti'])
  })

  test('a chapter left out of the list is deleted with its copy', async () => {
    const backend = await createSeededBackend()
    const { fields } = await readEditablePage(backend)
    await backend.mutation(api.content.saveDraft, {
      edit: {
        ...HOME_PAGE,
        fields: {
          chapters: fields.chapters.filter((chapter) => chapter.key !== 'ai'),
        },
      },
    })

    const { content } = await readEditablePage(backend)
    expect(content.chapters.map((chapter) => chapter.chapterKey)).not.toContain(
      'ai',
    )
  })

  test('a free number in a chapter title blocks the publish (ADR 0004)', async () => {
    const backend = await createSeededBackend()
    const { revision } = await saveChapterTitle(backend, 'lavori', 'Tutti i 9')

    expect(
      keepBlockingFindings(await publishPage(backend, revision)),
    ).toMatchObject({
      status: 'blocked',
      findings: [
        expect.objectContaining({
          rule: 'free-numeral',
          field: 'chapters.lavori.title',
        }),
      ],
    })
  })

  test('an invalid chapter list is refused', async () => {
    const backend = await createSeededBackend()
    const chapter = {
      key: 'Bad Key',
      scrollShare: 10,
      isVisible: true,
      source: 'page' as const,
    }

    await expect(
      backend.mutation(api.content.saveDraft, {
        edit: { ...HOME_PAGE, fields: { chapters: [chapter] } },
      }),
    ).rejects.toThrow()
  })

  test('copy for a chapter the page does not have is refused', async () => {
    const backend = await createSeededBackend()

    await expect(
      backend.mutation(api.content.saveDraft, {
        edit: {
          ...HOME_PAGE,
          localeEdit: {
            locale: 'it',
            content: {
              chapters: [
                {
                  chapterKey: 'nope',
                  eyebrow: '',
                  title: '',
                  body: '',
                  points: [],
                  ctas: [],
                },
              ],
            },
          },
        },
      }),
    ).rejects.toThrow()
  })
})

describe('Home chapter labels', () => {
  test('an eyebrow or an index name over its limit is refused', async () => {
    const backend = await createSeededBackend()
    const { content } = await readEditablePage(backend)
    const saveLavori = (edit: { eyebrow?: string; indexLabel?: string }) =>
      backend.mutation(api.content.saveDraft, {
        edit: {
          ...HOME_PAGE,
          localeEdit: {
            locale: 'it',
            content: {
              chapters: content.chapters.map((chapter) =>
                chapter.chapterKey === 'lavori'
                  ? { ...chapter, ...edit }
                  : chapter,
              ),
            },
          },
        },
      })

    await expect(
      saveLavori({ indexLabel: 'Lavori scelti, dal 2019 a oggi' }),
    ).rejects.toThrow('over their limit')
    await expect(
      saveLavori({ eyebrow: 'Lavori scelti, dal 2019 a oggi' }),
    ).rejects.toThrow('over their limit')
    await expect(
      saveLavori({ indexLabel: 'Lavori scelti, dal 2019' }),
    ).resolves.toHaveProperty('revision')
  })
})

describe('Home chapter copy and addresses', () => {
  test('a call to action that is not a safe address blocks the publish', async () => {
    const backend = await createSeededBackend()
    const { content } = await readEditablePage(backend)
    const { revision } = await backend.mutation(api.content.saveDraft, {
      edit: {
        ...HOME_PAGE,
        localeEdit: {
          locale: 'it',
          content: {
            chapters: content.chapters.map((chapter) =>
              chapter.chapterKey === 'lavori'
                ? {
                    ...chapter,
                    ctas: [{ label: 'Vai', href: 'javascript:alert(1)' }],
                  }
                : chapter,
            ),
          },
        },
      },
    })

    expect(
      keepBlockingFindings(await publishPage(backend, revision)),
    ).toMatchObject({
      status: 'blocked',
      findings: [expect.objectContaining({ rule: 'unsafe-address' })],
    })
  })

  test('copy edited in one chapter of a new locale leaves the other chapters in Italian', async () => {
    const backend = await createSeededBackend()
    const { revision } = await backend.mutation(api.content.saveDraft, {
      edit: {
        ...HOME_PAGE,
        localeEdit: {
          locale: 'fr',
          content: {
            chapters: [
              {
                chapterKey: 'percorso',
                eyebrow: 'Parcours',
                title: 'De Ferrare, pas à pas.',
                body: '',
                points: [],
                ctas: [],
              },
            ],
          },
        },
      },
    })
    await publishPage(backend, revision)

    const home = await backend.query(api.home.getPublished, {
      locales: ['fr', 'it'],
    })
    if (home.status !== 'ready') {
      throw new Error('Expected a published Home')
    }
    const titles = home.chapters.map((chapter) => textOf(chapter.title))
    expect(titles).toContain('De Ferrare, pas à pas.')
    expect(titles).toContain('Gli strati\ndello stesso lavoro.')
  })
})

describe('Home scene', () => {
  test("a face's label and the scene's motion reach Home once published", async () => {
    const backend = await createSeededBackend()
    const { revision } = await backend.mutation(api.content.saveDraft, {
      edit: {
        ...HOME_SCENE,
        fields: { size: 'large' },
        localeEdit: {
          locale: 'it',
          content: {
            faces: [
              { faceKey: 'frontend', label: 'Interfacce' },
              { faceKey: 'backend', label: 'Backend' },
              { faceKey: 'mobile', label: 'Mobile nativo' },
              { faceKey: 'ai', label: 'AI controllata' },
            ],
          },
        },
      },
    })
    await backend.mutation(api.content.publish, {
      selection: [{ ...HOME_SCENE, revision }],
      note: '',
      requestId: crypto.randomUUID(),
    })

    const home = await readHome(backend)
    expect(home.block.size).toBe('large')
    expect(textOf(home.faces[0]?.label)).toBe('Interfacce')
    expect(home.faces[0]?.colorToken).toBe('surface')
    expect(home.faces[1]?.colorToken).toBe('blue')
  })

  test('motion for a chapter the page does not have blocks the publish', async () => {
    const backend = await createSeededBackend()
    const { revision } = await backend.mutation(api.content.saveDraft, {
      edit: {
        ...HOME_SCENE,
        fields: {
          chapterMotion: [{ chapterKey: 'renamed', turnDeg: 90, scale: 1 }],
        },
      },
    })

    expect(
      keepBlockingFindings(
        await backend.mutation(api.content.publish, {
          selection: [{ ...HOME_SCENE, revision }],
          note: '',
          requestId: crypto.randomUUID(),
        }),
      ),
    ).toMatchObject({
      status: 'blocked',
      findings: [expect.objectContaining({ rule: 'scene-motion-chapter' })],
    })
  })

  test('scene settings out of range are refused', async () => {
    const backend = await createSeededBackend()

    await expect(
      backend.mutation(api.content.saveDraft, {
        edit: {
          ...HOME_SCENE,
          fields: { drag: { isEnabled: true, pitchLimitDeg: 90 } },
        },
      }),
    ).rejects.toThrow()
  })

  test('a face label over its limit is refused', async () => {
    const backend = await createSeededBackend()

    await expect(
      backend.mutation(api.content.saveDraft, {
        edit: {
          ...HOME_SCENE,
          localeEdit: {
            locale: 'it',
            content: {
              faces: [
                { faceKey: 'backend', label: 'Backend distribuito e cloud' },
              ],
            },
          },
        },
      }),
    ).rejects.toThrow('out of their limits')
  })
})

describe('Home preview', () => {
  beforeEach(() => {
    vi.stubEnv('PREVIEW_TOKEN_SECRET', PREVIEW_SECRET)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.useRealTimers()
  })

  async function createPreviewOfChapterDraft(backend: Backend) {
    await saveChapterTitle(backend, 'ai', 'In bozza.')
    const { token } = await backend.mutation(api.content.createPreviewToken, {
      ...HOME_PAGE,
      locale: 'it',
    })
    return token
  }

  test('preview shows Home with the draft while the public reads the release', async () => {
    const backend = await createSeededBackend()
    const token = await createPreviewOfChapterDraft(backend)

    const preview = await backend.action(api.home.getPreview, {
      token,
      locales: ['it'],
    })

    if (preview.status !== 'shown' || preview.home.status !== 'ready') {
      throw new Error('Expected a shown preview')
    }
    expect(
      preview.home.chapters.map((chapter) => textOf(chapter.title)),
    ).toContain('In bozza.')
    expect(await readChapterTitles(backend)).not.toContain('In bozza.')
  })

  test('a preview of the appearance draft shows the published Home', async () => {
    const backend = await createSeededBackend()
    await backend.mutation(api.content.saveDraft, {
      edit: { collection: 'appearance', key: 'site', fields: {} },
    })
    const { token } = await backend.mutation(api.content.createPreviewToken, {
      collection: 'appearance',
      key: 'site',
      locale: 'it',
    })

    const preview = await backend.action(api.home.getPreview, {
      token,
      locales: ['it'],
    })

    if (preview.status !== 'shown') {
      throw new Error('Expected a shown preview')
    }
    expect(preview.collection).toBe('appearance')
    expect(preview.home).toEqual(
      await backend.query(api.home.getPublished, { locales: ['it'] }),
    )
  })

  test('a preview link read after its hour is expired', async () => {
    vi.useFakeTimers()
    const backend = await createSeededBackend()
    const token = await createPreviewOfChapterDraft(backend)
    vi.advanceTimersByTime(2 * 60 * 60 * 1000)

    expect(
      await backend.action(api.home.getPreview, { token, locales: ['it'] }),
    ).toEqual({ status: 'expired' })
  })

  test('a token for a document with no draft says so', async () => {
    const backend = await createOwnerBackend()
    const { token } = await backend.mutation(api.content.createPreviewToken, {
      ...HOME_SCENE,
      locale: 'it',
    })

    expect(
      await backend.action(api.home.getPreview, { token, locales: ['it'] }),
    ).toEqual({ status: 'no-draft' })
  })

  test('a token this backend did not sign is refused', async () => {
    const backend = await createSeededBackend()

    await expect(
      backend.action(api.home.getPreview, {
        token: 'forged.token',
        locales: ['it'],
      }),
    ).rejects.toThrow()
  })
})
