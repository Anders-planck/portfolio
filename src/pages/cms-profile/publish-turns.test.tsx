// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { usePublishDraft } from '../../entities/release/use-publish-draft'
import { PublishDraftsButton } from '../../features/publish-draft/publish-drafts-button'
import { CMS_PERCORSO_MESSAGES } from '../../shared/i18n/cms-percorso-messages'
import { MilestoneFooter } from './milestone-footer'

const publish = vi.hoisted(() => vi.fn())
vi.mock('convex/react', () => ({ useMutation: () => publish }))

afterEach(cleanup)

const FOOTER = CMS_PERCORSO_MESSAGES.milestones.publish

const PUBLISHED = { status: 'published', releaseId: 'r1', findings: [] }

function Percorso() {
  const { publishDraft } = usePublishDraft({
    collection: 'milestone',
    key: 'a',
  })
  return (
    <>
      <PublishDraftsButton
        documents={[{ collection: 'milestone', key: 'a', revision: 1 }]}
        label="Pubblica insieme"
      />
      <MilestoneFooter
        swaps={{ name: 'Tappa', up: undefined, down: undefined }}
        isSaved
        revision={1}
        publish={publishDraft}
        onRemove={() => undefined}
      />
    </>
  )
}

const isOff = (name: string) => {
  const button = screen.getByRole('button', { name })
  return (
    button.hasAttribute('disabled') ||
    button.getAttribute('aria-disabled') === 'true'
  )
}

test.each([
  ['Pubblica insieme', FOOTER],
  [FOOTER, 'Pubblica insieme'],
])('while «%s» runs, «%s» waits', async (pressed, other) => {
  let answer: (value: unknown) => void = () => undefined
  publish.mockReturnValue(
    new Promise((resolve) => {
      answer = resolve
    }),
  )
  render(<Percorso />)

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: pressed }))
    await Promise.resolve()
  })
  expect(isOff(other)).toBe(true)

  await act(async () => {
    answer(PUBLISHED)
    await Promise.resolve()
  })
  expect(isOff(other)).toBe(false)
})
