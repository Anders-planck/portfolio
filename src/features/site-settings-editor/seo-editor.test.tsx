// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  SITE_SETTINGS_CONTENT,
  SITE_SETTINGS_LIMITS,
} from '../../entities/site-settings/site-settings.fixture'
import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { SeoEditor } from './seo-editor'
import type { BuiltInSeo } from './seo-types'

afterEach(cleanup)
runWithoutWebAnimations()

const page = (title: string) => ({ title, description: '' })
const BUILT_IN: BuiltInSeo = {
  home: page('Anders Planck'),
  projects: page('Lavori · Anders Planck'),
  careerPath: page('Percorso · Anders Planck'),
  notes: page('Note · Anders Planck'),
  project: page('{title} · Anders Planck'),
  note: page('{title} · Anders Planck'),
  notFound: page('Pagina non trovata'),
}

function renderSeo() {
  const onChange = vi.fn()
  render(
    <SeoEditor
      seo={SITE_SETTINGS_CONTENT.seo}
      builtIn={BUILT_IN}
      localeName="IT"
      limits={SITE_SETTINGS_LIMITS}
      imageChoices={{ kind: 'ready', choices: [] }}
      onChange={onChange}
    />,
  )
  return onChange
}

const open = (name: string) => {
  fireEvent.click(screen.getByRole('button', { name: `SEO · ${name}` }))
}

test('a page with no title of its own shows the built-in one', () => {
  renderSeo()

  expect(screen.getByText('Percorso · Anders Planck')).toBeDefined()
  expect(screen.getAllByText('{titolo} · Anders Planck')).toHaveLength(2)
})

test('typing in a row hands the whole SEO with only that page changed', () => {
  const onChange = renderSeo()

  open('Home')
  fireEvent.change(
    within(screen.getByRole('dialog')).getByLabelText('Titolo · Home'),
    { target: { value: 'Ciao' } },
  )

  expect(onChange).toHaveBeenCalledWith({
    ...SITE_SETTINGS_CONTENT.seo,
    home: { ...SITE_SETTINGS_CONTENT.seo.home, title: 'Ciao' },
  })
})
