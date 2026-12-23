// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, expect, test, vi } from 'vitest'

import type { SaveState } from '../../entities/draft/use-draft-autosave'
import { projectRowsQueryOptions } from '../../entities/project/project-draft'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { ProjectHeader } from './project-header'

// The locale switch animates; happy-dom rejects the cancel on unmount (see
// cms-note-page.test).
const animate = Object.getOwnPropertyDescriptor(Element.prototype, 'animate')
beforeAll(() => {
  Object.defineProperty(Element.prototype, 'animate', {
    value: undefined,
    configurable: true,
  })
})
afterAll(() => {
  if (animate !== undefined) {
    Object.defineProperty(Element.prototype, 'animate', animate)
  }
})
afterEach(cleanup)

function renderHeader(saveState: SaveState) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  })
  queryClient.setQueryData(projectRowsQueryOptions().queryKey, [])
  const onLocaleChange = vi.fn()
  render(
    <QueryClientProvider client={queryClient}>
      <ProjectHeader
        projectKey="expo"
        title=""
        locale="it"
        onLocaleChange={onLocaleChange}
        saveState={saveState}
        onRetry={vi.fn()}
        isPublishDisabled={saveState.kind !== 'saved'}
        onPublish={() => Promise.resolve()}
      />
    </QueryClientProvider>,
  )
  return onLocaleChange
}

test('an untitled project says so and switches language once saved', () => {
  const onLocaleChange = renderHeader({ kind: 'saved', savedAt: null })

  expect(
    screen.getByRole('heading', {
      name: CMS_PROJECT_MESSAGES.editor.untitled,
    }),
  ).toBeDefined()
  fireEvent.click(
    screen.getByRole('radio', { name: CMS_MESSAGES.locale.names.en }),
  )

  expect(onLocaleChange).toHaveBeenCalledWith('en')
})

test('the language does not switch while edits are unsaved', () => {
  const onLocaleChange = renderHeader({ kind: 'unsaved' })

  fireEvent.click(
    screen.getByRole('radio', { name: CMS_MESSAGES.locale.names.en }),
  )

  expect(onLocaleChange).not.toHaveBeenCalled()
})
