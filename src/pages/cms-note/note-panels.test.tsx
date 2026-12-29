// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { EDITABLE_NOTE } from '../../entities/note/note-draft.fixture'
import { projectChoicesQueryOptions } from '../../entities/project/project-draft'
import type { NotePublishing } from '../../features/publish-note/use-note-publishing'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { NotePublicationPanel, NoteSettingsPanel } from './note-panels'

vi.mock('./note-assistants', () => ({ NoteAssistants: () => null }))
vi.mock('../../features/publish-note/publish-note-controls', () => ({
  PublishNoteControls: ({ revision }: { revision: number }) => (
    <p>{`pubblica la revisione ${String(revision)}`}</p>
  ),
}))

afterEach(cleanup)

test('the settings panel leads on to publication', () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity } },
  })
  queryClient.setQueryData(projectChoicesQueryOptions().queryKey, [])
  const onPublication = vi.fn()
  render(
    <QueryClientProvider client={queryClient}>
      <NoteSettingsPanel
        noteKey="note"
        locale="it"
        draft={EDITABLE_NOTE}
        form={{
          fields: EDITABLE_NOTE.fields,
          content: EDITABLE_NOTE.content,
          editFields: vi.fn(),
          editContent: vi.fn(),
        }}
        assistedField="summary"
        onPublication={onPublication}
        onClose={vi.fn()}
      />
    </QueryClientProvider>,
  )

  fireEvent.click(
    screen.getByRole('button', {
      name: CMS_NOTE_MESSAGES.editor.goToPublication,
    }),
  )

  expect(onPublication).toHaveBeenCalledOnce()
  expect(screen.getByText('Il metodo')).toBeDefined()
})

test('the publication panel shows the state, the checks and the controls', () => {
  render(
    <NotePublicationPanel
      noteKey="note-a"
      draft={EDITABLE_NOTE}
      publishing={{} as NotePublishing}
      isPublishDisabled={false}
      pausedIn={null}
      locale="it"
      onReachSummary={vi.fn()}
      onClose={vi.fn()}
    />,
  )

  expect(screen.getByText(CMS_NOTE_MESSAGES.editor.notPublished)).toBeDefined()
  expect(screen.getByText(CMS_MESSAGES.notes.editor.checksPassed)).toBeDefined()
  expect(screen.getByText('pubblica la revisione 4')).toBeDefined()
})
