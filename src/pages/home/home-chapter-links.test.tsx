// @vitest-environment happy-dom
import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'

import { READY_HOME } from '../../entities/home/home.fixture'
import { renderAtPath } from '../../shared/i18n/render-at-path.fixture'
import { CallsToAction, Contacts, Lead } from './home-chapter-links'

afterEach(cleanup)

const chapterOf = (key: string) => {
  const chapter = READY_HOME.chapters.find((entry) => entry.key === key)
  if (chapter === undefined) {
    throw new Error(`No chapter ${key} in the fixture`)
  }
  return chapter
}

test('the contacts write to the email and link the profiles', async () => {
  const { section } = chapterOf('contatti')
  if (section.kind !== 'contacts') {
    throw new Error('Expected the contacts')
  }
  renderAtPath(<Contacts section={section} />, '/')

  const mail = await screen.findByRole('link', { name: 'Scrivimi' })
  expect(mail.getAttribute('href')).toBe('mailto:anders@example.com')
  expect(screen.getByRole('link', { name: 'GitHub' })).toBeDefined()
})

test('a call to action is a plain link with an arrow, or a button at the opening', async () => {
  renderAtPath(
    <CallsToAction
      chapter={chapterOf('hero')}
      locale="en"
      areButtons={false}
    />,
    '/',
  )

  const link = await screen.findByRole('link', { name: 'Tutti i lavori →' })
  expect(link.getAttribute('href')).toBe('/en/lavori')
  cleanup()
  renderAtPath(
    <CallsToAction chapter={chapterOf('hero')} locale="it" areButtons />,
    '/',
  )
  expect(
    await screen.findByRole('link', { name: 'Tutti i lavori' }),
  ).toBeDefined()
})

test('no links and no lead text leave nothing behind', () => {
  const { container } = renderAtPath(
    <>
      <CallsToAction
        chapter={{ ...chapterOf('hero'), ctas: [] }}
        locale="it"
        areButtons
      />
      <Lead text="" maxWidthClass="" />
    </>,
    '/',
  )

  expect(container.textContent).toBe('')
})
