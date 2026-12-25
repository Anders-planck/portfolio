// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'

import type {
  ProfileContent,
  ProfileEdit,
  ProfileFields,
} from '../../entities/profile/profile-draft'
import { ProfileSectionFields } from './profile-editor'
import { useProfileForm } from './use-profile-form'

afterEach(cleanup)

const FIELDS: ProfileFields = {
  name: 'Anders Planck',
  email: 'anders@example.com',
  links: [],
  isAvailable: false,
  skills: { frontend: 'React', backend: 'PHP', infra: 'Docker' },
}

const CONTENT: ProfileContent = {
  statusLabel: 'Software Engineer · Ferrara',
  availabilityLabel: 'Disponibile',
  titleLine1: 'Software',
  titleLine2: 'Engineer.',
  subtitle: 'Frontend e full-stack in TypeScript.',
  contactLabel: 'Scrivimi',
  languages: 'Italiano',
  percorsoTitle: 'Da Ferrara.',
  percorsoLead: 'Un passo alla volta.',
  percorsoOpeningIndexLabel: '',
  percorsoClosingIndexLabel: '',
  stats: [{ label: 'Lauree', value: 'Ferrara' }],
}

/** The parts of the Profile sharing one form, as the panel shows them. */
function Sections({
  onEdit,
  isTitleLineTooWide = () => false,
}: {
  onEdit: (edit: ProfileEdit) => void
  isTitleLineTooWide?: (line: string) => boolean
}) {
  const form = useProfileForm(FIELDS, CONTENT, onEdit)
  return (['hero', 'contacts', 'skills'] as const).map((section) => (
    <ProfileSectionFields
      key={section}
      section={section}
      form={form}
      cvChoices={{ kind: 'ready', choices: [] }}
      maxStats={6}
      metricDisplays={{}}
      isTitleLineTooWide={isTitleLineTooWide}
    />
  ))
}

function renderEditor() {
  const onEdit = vi.fn()
  render(<Sections onEdit={onEdit} />)
  return onEdit
}

function typeInto(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

test('the form opens on the saved values', () => {
  renderEditor()

  expect(screen.getByLabelText<HTMLTextAreaElement>('Sottotitolo').value).toBe(
    CONTENT.subtitle,
  )
  expect(screen.getByLabelText<HTMLInputElement>('Email').value).toBe(
    FIELDS.email,
  )
})

test('a locale field edit is handed on as locale content', () => {
  const onEdit = renderEditor()

  typeInto('Titolo · riga 1', 'Senior')

  expect(onEdit).toHaveBeenCalledWith({ content: { titleLine1: 'Senior' } })
  expect(screen.getByLabelText<HTMLInputElement>('Titolo · riga 1').value).toBe(
    'Senior',
  )
})

test('shared fields are handed on as fields; skills go whole', () => {
  const onEdit = renderEditor()

  typeInto('Email', 'new@example.com')
  typeInto('Backend', 'Laravel')
  fireEvent.click(screen.getByLabelText('Mostra il pallino «disponibile»'))

  expect(onEdit).toHaveBeenCalledWith({ fields: { email: 'new@example.com' } })
  expect(onEdit).toHaveBeenCalledWith({
    fields: { skills: { ...FIELDS.skills, backend: 'Laravel' } },
  })
  expect(onEdit).toHaveBeenCalledWith({ fields: { isAvailable: true } })
})

test('a title line too wide for the phone is marked under its field', () => {
  render(
    <Sections
      onEdit={vi.fn()}
      isTitleLineTooWide={(line) => line === CONTENT.titleLine2}
    />,
  )

  const line2 = screen.getByLabelText('Titolo · riga 2')
  expect(line2.getAttribute('aria-invalid')).toBe('true')
  expect(
    screen.getByText(
      'Troppo larga per il telefono: accorcia la riga o riduci la scala in Tema.',
    ),
  ).toBeDefined()
  expect(
    screen.getByLabelText('Titolo · riga 1').getAttribute('aria-invalid'),
  ).not.toBe('true')
})
