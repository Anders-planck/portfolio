// @vitest-environment happy-dom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  SITE_SETTINGS_CONTENT,
  SITE_SETTINGS_FIELDS,
  SITE_SETTINGS_LIMITS,
} from '../../entities/site-settings/site-settings.fixture'
import { SiteSettingsEditor } from './site-settings-editor'

afterEach(cleanup)

function renderEditor() {
  const onEdit = vi.fn()
  render(
    <SiteSettingsEditor
      initialFields={SITE_SETTINGS_FIELDS}
      initialContent={SITE_SETTINGS_CONTENT}
      limits={SITE_SETTINGS_LIMITS}
      imageChoices={{ kind: 'ready', choices: [] }}
      onEdit={onEdit}
    />,
  )
  return onEdit
}

test('the editor shows its five sections', () => {
  renderEditor()

  const titles = screen
    .getAllByRole('heading', { level: 2 })
    .map((heading) => heading.textContent)
  expect(titles).toEqual([
    'Menu principale',
    'SEO per pagina',
    'Lingue',
    'Indirizzi cambiati',
    'Indirizzi per lingua',
  ])
})

test('moving a menu item hands only the menu to the autosave', () => {
  const onEdit = renderEditor()

  fireEvent.click(screen.getByRole('button', { name: 'Sposta Lavori giù' }))

  expect(onEdit).toHaveBeenCalledWith({
    fields: {
      menu: [
        SITE_SETTINGS_FIELDS.menu[1],
        SITE_SETTINGS_FIELDS.menu[0],
        SITE_SETTINGS_FIELDS.menu[2],
      ],
    },
  })
})

test('the menu shows the new order after a move', async () => {
  renderEditor()

  fireEvent.click(screen.getByRole('button', { name: 'Sposta Lavori giù' }))

  await waitFor(() => {
    expect(
      screen
        .getByRole('button', { name: 'Sposta Note su' })
        .getAttribute('aria-disabled'),
    ).toBe('true')
  })
})

test('typing a SEO title hands the SEO content to the autosave', () => {
  const onEdit = renderEditor()

  fireEvent.change(screen.getByLabelText('Titolo · Home'), {
    target: { value: 'Ciao' },
  })

  expect(onEdit).toHaveBeenCalledWith({
    content: {
      seo: {
        ...SITE_SETTINGS_CONTENT.seo,
        home: { title: 'Ciao', description: '', ogMediaId: null },
      },
    },
  })
})

test('the SEO input keeps what was typed', () => {
  renderEditor()

  fireEvent.change(screen.getByLabelText('Titolo · Home'), {
    target: { value: 'Ciao' },
  })

  expect(screen.getByLabelText<HTMLInputElement>('Titolo · Home').value).toBe(
    'Ciao',
  )
})

test('turning on a language hands the whole locales to the autosave', () => {
  const onEdit = renderEditor()

  fireEvent.click(screen.getByRole('switch', { name: 'Français attiva' }))

  expect(onEdit).toHaveBeenCalledWith({
    fields: { locales: { en: true, fr: true, de: false } },
  })
})

test('adding a redirect hands it to the autosave', () => {
  const onEdit = renderEditor()

  fireEvent.click(screen.getByRole('button', { name: 'Aggiungi un indirizzo' }))

  expect(onEdit).toHaveBeenCalledWith({
    fields: { redirects: [{ from: '', to: '', status: 301 }] },
  })
})

test('adding an address per language hands it to the autosave', () => {
  const onEdit = renderEditor()

  fireEvent.click(
    screen.getByRole('button', { name: 'Aggiungi un indirizzo per lingua' }),
  )

  expect(onEdit).toHaveBeenCalledWith({
    fields: {
      localizedSlugs: [{ kind: 'project', key: '', locale: 'en', slug: '' }],
    },
  })
})
