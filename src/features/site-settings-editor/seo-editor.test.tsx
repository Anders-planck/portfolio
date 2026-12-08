// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import {
  createSeoContent,
  SITE_SETTINGS_CONTENT,
  SITE_SETTINGS_LIMITS,
} from '../../entities/site-settings/site-settings.fixture'
import { type ImageChoices, SeoEditor } from './seo-editor'

afterEach(cleanup)

const READY: ImageChoices = {
  kind: 'ready',
  choices: [{ mediaId: 'media-1', fileName: 'cover.png' }],
}

function renderSeo(
  seo = SITE_SETTINGS_CONTENT.seo,
  imageChoices: ImageChoices = READY,
) {
  const onChange = vi.fn()
  render(
    <SeoEditor
      seo={seo}
      limits={SITE_SETTINGS_LIMITS}
      imageChoices={imageChoices}
      onChange={onChange}
    />,
  )
  return onChange
}

test('every page has its own title and description inputs', () => {
  renderSeo()

  expect(screen.getByLabelText('Titolo · Home')).toBeDefined()
  expect(screen.getByLabelText('Descrizione · Nota (modello)')).toBeDefined()
  expect(screen.getByLabelText('Titolo · 404')).toBeDefined()
})

test('the counters show the length against the advised one', () => {
  renderSeo(
    createSeoContent({
      home: { title: 'Ciao', description: '', ogMediaId: null },
    }).seo,
  )

  expect(screen.getByText('4/70')).toBeDefined()
  expect(screen.getAllByText('0/155').length).toBeGreaterThan(0)
})

test('typing a title hands over the whole SEO with only that page changed', () => {
  const onChange = renderSeo()

  fireEvent.change(screen.getByLabelText('Titolo · Lavori'), {
    target: { value: 'I miei lavori' },
  })

  expect(onChange).toHaveBeenCalledWith({
    ...SITE_SETTINGS_CONTENT.seo,
    projects: { title: 'I miei lavori', description: '', ogMediaId: null },
  })
})

test('typing a description keeps the title of the page', () => {
  const onChange = renderSeo(
    createSeoContent({
      home: { title: 'Ciao', description: '', ogMediaId: null },
    }).seo,
  )

  fireEvent.change(screen.getByLabelText('Descrizione · Home'), {
    target: { value: 'Portfolio' },
  })

  expect(onChange).toHaveBeenCalledWith(
    expect.objectContaining({
      home: { title: 'Ciao', description: 'Portfolio', ogMediaId: null },
    }),
  )
})

test('while Media loads the image choices wait', () => {
  renderSeo(SITE_SETTINGS_CONTENT.seo, { kind: 'loading' })

  expect(screen.getAllByText('Caricamento di Media…').length).toBeGreaterThan(0)
})

test('with Media ready the images can be chosen', () => {
  renderSeo()

  expect(screen.getAllByText('Nessuna immagine').length).toBeGreaterThan(0)
})
