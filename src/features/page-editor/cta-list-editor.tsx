import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'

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
          // Rows have no id of their own; the position is the identity.
          <HStack key={ctaIndex} gap={2} align="end">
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
                onChange(ctas.filter((_, at) => at !== ctaIndex))
              }}
            />
          </HStack>
        )
      })}
      <Button
        label={CTA_COPY.add}
        onClick={() => {
          onChange([...ctas, { label: '', href: '' }])
        }}
      />
    </VStack>
  )
}
