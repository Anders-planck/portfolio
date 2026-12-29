import { expect } from '@playwright/test'

import { test } from './cms-test'
import { createUniqueWord } from './unique-word.fixture'

test('a summary typed without the network stays and is saved when it returns', async ({
  ownerPage,
}) => {
  await ownerPage.goto('/cms/note')
  await ownerPage.getByRole('button', { name: 'Nuova nota' }).click()
  await ownerPage
    .getByLabel('Titolo', { exact: true })
    .fill(`Nota senza rete ${createUniqueWord()}`)
  const saved = ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' })
  await expect(saved).toBeVisible()

  await ownerPage.context().setOffline(true)
  await ownerPage.getByLabel('Sintesi').fill('Scritta senza rete.')
  await expect(
    ownerPage.getByText('Offline: salvo appena torna la rete'),
  ).toBeVisible()
  await ownerPage.getByRole('button', { name: 'Pubblica', exact: true }).click()
  await expect(
    ownerPage.getByRole('button', { name: 'Pubblica ora' }),
  ).toBeDisabled()
  await expect(
    ownerPage.getByText('Senza rete non si pubblica: riprova quando torna.'),
  ).toBeVisible()
  await ownerPage.context().setOffline(false)

  await expect(saved).toBeVisible()
  await ownerPage.reload()
  await expect(ownerPage.getByLabel('Sintesi')).toHaveValue(
    'Scritta senza rete.',
  )
})

test('without the network a summary not saved yet asks before another page', async ({
  ownerPage,
}) => {
  await ownerPage.goto('/cms/note')
  await ownerPage.getByRole('button', { name: 'Nuova nota' }).click()
  await ownerPage
    .getByLabel('Titolo', { exact: true })
    .fill(`Nota senza rete ${createUniqueWord()}`)
  await expect(
    ownerPage.getByRole('status').filter({ hasText: 'Salvato ·' }),
  ).toBeVisible()
  const noteUrl = ownerPage.url()

  await ownerPage.context().setOffline(true)
  await ownerPage.getByLabel('Sintesi').fill('Scritta senza rete.')
  await ownerPage.getByRole('link', { name: 'Media' }).click()

  const asked = ownerPage.getByRole('dialog', {
    name: 'Uscire senza salvare?',
  })
  await asked.getByRole('button', { name: 'Resta' }).click()
  await expect(asked).toBeHidden()
  await expect(ownerPage).toHaveURL(noteUrl)
  await expect(ownerPage.getByLabel('Sintesi')).toHaveValue(
    'Scritta senza rete.',
  )
})
