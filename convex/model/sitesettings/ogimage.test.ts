import { expect, test } from 'vitest'

import { toLargestSource, toPublicSeo } from './ogimage'
import { toServedSiteSettings } from './serve'

test.each([
  [{ src: 'a.jpg', srcSet: null }, 'a.jpg'],
  [{ src: 'a.jpg', srcSet: '' }, 'a.jpg'],
  [{ src: 'a.jpg', srcSet: 's.jpg 640w, l.jpg 1280w' }, 'l.jpg'],
])('a crawler is given the largest source of %o', (sources, url) => {
  expect(toLargestSource(sources)).toBe(url)
})

test('each image id becomes the image, or nothing when it cannot be served', () => {
  const { seo } = toServedSiteSettings(null, ['it'])
  const image = { url: 'l.jpg', alt: 'Una bussola' }

  const served = toPublicSeo(
    {
      ...seo,
      home: { ...seo.home, ogMediaId: 'shown' },
      notes: { ...seo.notes, ogMediaId: 'gone' },
    },
    new Map([['shown', image]]),
  )

  expect(served.home).toEqual({ title: '', description: '', ogImage: image })
  expect(served.notes.ogImage).toBeNull()
  expect(served.projects.ogImage).toBeNull()
})
