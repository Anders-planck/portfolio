import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { VStack } from '@astryxdesign/core/Stack'
import { TextInput } from '@astryxdesign/core/TextInput'

import { SOURCES_MESSAGES } from './sources-messages'
import type { NewSourceForm } from './to-metric-definition-from-form'

const MESSAGES = SOURCES_MESSAGES.newSourceDialog

/** The fields only one source kind has. */
export function SourceKindFields({
  form,
  onEdit,
}: {
  form: NewSourceForm
  onEdit: (edit: Partial<NewSourceForm>) => void
}) {
  const tokenField = (
    <CheckboxInput
      label={MESSAGES.needsToken}
      value={form.needsToken}
      onChange={(needsToken) => {
        onEdit({ needsToken })
      }}
    />
  )
  switch (form.kind) {
    case 'npm': {
      return (
        <TextInput
          label={MESSAGES.packageName}
          value={form.packageName}
          onChange={(packageName) => {
            onEdit({ packageName })
          }}
        />
      )
    }
    case 'github-commits': {
      return (
        <VStack gap={4}>
          <TextInput
            label={MESSAGES.repos}
            value={form.repos}
            onChange={(repos) => {
              onEdit({ repos })
            }}
          />
          <TextInput
            label={MESSAGES.login}
            value={form.login}
            onChange={(login) => {
              onEdit({ login })
            }}
          />
          {tokenField}
          <CheckboxInput
            label={MESSAGES.showsTotal}
            value={form.showsTotal}
            onChange={(showsTotal) => {
              onEdit({ showsTotal })
            }}
          />
        </VStack>
      )
    }
    case 'github-search': {
      return (
        <VStack gap={4}>
          <TextInput
            label={MESSAGES.query}
            value={form.query}
            onChange={(query) => {
              onEdit({ query })
            }}
          />
          {tokenField}
        </VStack>
      )
    }
    case 'manual': {
      return (
        <CheckboxInput
          label={MESSAGES.isLowerBound}
          value={form.isLowerBound}
          onChange={(isLowerBound) => {
            onEdit({ isLowerBound })
          }}
        />
      )
    }
  }
}
