// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import { runWithoutWebAnimations } from '../../shared/happy-dom/run-without-web-animations.fixture'
import { RedirectDialog } from './redirect-dialog'

afterEach(cleanup)
runWithoutWebAnimations()

function renderDialog() {
  const onChange = vi.fn()
  const onRemove = vi.fn()
  render(
    <RedirectDialog
      redirect={{ from: '/vecchio', to: '/nuovo', status: 301 }}
      maxAddressLength={10}
      onChange={onChange}
      onRemove={onRemove}
      onClose={vi.fn()}
    />,
  )
  return { onChange, onRemove }
}

test.each([
  ['Vecchio indirizzo', 'from'],
  ['Nuovo indirizzo', 'to'],
])('the field %s stops at the address limit', (label, part) => {
  const { onChange } = renderDialog()

  fireEvent.change(screen.getByLabelText(label), {
    target: { value: '/abcdefghijklmno' },
  })

  expect(onChange).toHaveBeenCalledWith({ [part]: '/abcdefghi' })
})

test('the redirect can be removed', () => {
  const { onRemove } = renderDialog()

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Togli il reindirizzamento di /vecchio',
    }),
  )

  expect(onRemove).toHaveBeenCalledOnce()
})
