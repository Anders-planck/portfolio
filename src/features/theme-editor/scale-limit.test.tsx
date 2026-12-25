// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { createAppearance } from '../../entities/appearance/appearance.fixture'
import { PUBLISHED_PROFILE } from '../../entities/profile/profile.fixture'
import {
  type EditableProfileDraft,
  profileDraftQueryOptions,
} from '../../entities/profile/profile-draft'
import { projectChoicesQueryOptions } from '../../entities/project/project-choices-query-options'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { LOCALES } from '../../shared/i18n/locale'
import { ThemeEditor } from './theme-editor'

vi.mock('convex/react', () => ({ useMutation: () => vi.fn() }))

const measuring = vi.hoisted(() => ({
  families: [] as string[],
  isFailing: false,
}))
vi.mock('./load-display-word-measure', async () => {
  const { measureFixtureEm } = await import('./phone-title-fit.fixture')
  return {
    loadDisplayWordMeasure: (family: string) => {
      measuring.families.push(family)
      return measuring.isFailing
        ? Promise.reject(new Error('no canvas'))
        : Promise.resolve(measureFixtureEm)
    },
  }
})

afterEach(() => {
  cleanup()
  measuring.families.length = 0
  measuring.isFailing = false
})
runWithoutWebAnimations()

const THEME = createAppearance().theme
const PROFILE_CONTENT = ((content: EditableProfileDraft['content'] | null) => {
  if (content === null) {
    throw new Error('The fixture Profile has no content')
  }
  return content
})(PUBLISHED_PROFILE.content)

function renderEditor(theme = THEME) {
  const onChange = vi.fn()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  queryClient.setQueryData(projectChoicesQueryOptions().queryKey, [])
  for (const locale of LOCALES) {
    queryClient.setQueryData(profileDraftQueryOptions(locale).queryKey, {
      collection: 'profile',
      revision: 1,
      savedAt: 0,
      fields: PUBLISHED_PROFILE.fields,
      content: PROFILE_CONTENT,
    })
  }
  render(
    <QueryClientProvider client={queryClient}>
      <ThemeEditor
        initialTheme={theme}
        isPublishable
        onPublish={() => Promise.resolve(true)}
        onChange={onChange}
      />
    </QueryClientProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: /^Scala del testo/ }))
  return { onChange }
}

const ratioSlider = () => screen.getByRole('slider', { name: 'Rapporto' })

test('the ratio goes up to where the widest phone title still fits', async () => {
  renderEditor()

  expect(await screen.findByText('Da 1,1 a 1,32')).toBeDefined()
  expect(ratioSlider().getAttribute('aria-valuemax')).toBe('1.32')
  expect(measuring.families).toContain(THEME.fonts.heading)
})

test('at the limit the slider says which title stops it', async () => {
  renderEditor({ ...THEME, basePx: 20, ratio: 1.27 })

  expect(
    await screen.findByText(
      'Con la base a 20 px il rapporto arriva fino a 1,27: oltre, il titolo «Engineer.» non sta nel telefono.',
    ),
  ).toBeDefined()
})

test('a larger base brings the ratio down to what the phone holds', async () => {
  const { onChange } = renderEditor({ ...THEME, ratio: 1.32 })
  await screen.findByText(/il titolo «Engineer\.»/)

  fireEvent.keyDown(screen.getByRole('slider', { name: 'Base' }), {
    key: 'End',
  })

  expect(onChange).toHaveBeenLastCalledWith({
    ...THEME,
    basePx: 20,
    ratio: 1.27,
  })
})

test('a measure that fails says the limit is not checked', async () => {
  measuring.isFailing = true
  renderEditor()

  expect(
    await screen.findByText(
      'Da 1,1 a 1,5: non riesco a misurare i titoli del telefono, il limite non è controllato.',
    ),
  ).toBeDefined()
})
