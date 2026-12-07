import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useState } from 'react'

import type { Cta } from '../../entities/page/page-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'

const CTA_COPY = CMS_HOME_MESSAGES.pages.ctas

/**
 * A chapter's calls to action: label and address, in the order the site
 * shows them. Each change hands back the whole list.
 */
export function CtaListEditor({
  ctas,
  onChange,
}: {
  ctas: readonly Cta[]
  onChange: (ctas: Cta[]) => void
}) {
  // Rows have no id in the saved list, so each gets one here: a row keeps its
  // inputs (and their focus) while the rows around it come and go. The list
  // changes only through this editor; the CMS remounts it when the draft or
  // the locale changes, which draws fresh ids.
  const [rowIds, setRowIds] = useState(() =>
    ctas.map(() => crypto.randomUUID()),
  )
  const replaceCta = (ctaIndex: number, cta: Cta) => {
    onChange(ctas.map((current, at) => (at === ctaIndex ? cta : current)))
  }
  return (
    <VStack gap={3}>
      <Heading level={4}>{CTA_COPY.title}</Heading>
      {ctas.length === 0 && <Text type="body">{CTA_COPY.empty}</Text>}
      {ctas.map((cta, ctaIndex) => {
        const name = cta.label === '' ? CTA_COPY.untitled : cta.label
        return (
          <HStack key={rowIds[ctaIndex]} gap={2} align="end">
            <TextInput
              label={CTA_COPY.label}
              value={cta.label}
              onChange={(label) => {
                replaceCta(ctaIndex, { ...cta, label })
              }}
            />
            <TextInput
              label={CTA_COPY.href}
              value={cta.href}
              onChange={(href) => {
                replaceCta(ctaIndex, { ...cta, href })
              }}
            />
            <Button
              size="sm"
              variant="destructive"
              label={CTA_COPY.remove(name)}
              onClick={() => {
                setRowIds(rowIds.filter((_, at) => at !== ctaIndex))
                onChange(ctas.filter((_, at) => at !== ctaIndex))
              }}
            />
          </HStack>
        )
      })}
      <Button
        label={CTA_COPY.add}
        onClick={() => {
          setRowIds([...rowIds, crypto.randomUUID()])
          onChange([...ctas, { label: '', href: '' }])
        }}
      />
    </VStack>
  )
}
