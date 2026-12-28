import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useState } from 'react'

import { useHeldRows } from '../../entities/draft/held-texts'
import { RefusingTextInput } from '../../entities/draft/refusing-text-input'
import type { Cta } from '../../entities/page/page-draft'
import { CMS_HOME_MESSAGES } from '../../shared/i18n/cms-home-messages'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { isSafeHref } from '../../shared/router/is-safe-href'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'

const CTA_COPY = CMS_HOME_MESSAGES.pages.ctas

/**
 * A chapter's calls to action: label and address, in the order the site
 * shows them. Each change hands back the whole list.
 */
export function CtaListEditor({
  field,
  ctas,
  onChange,
}: {
  /** The list's path, as the page holds a refused address. */
  field: string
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
  const heldRows = useHeldRows(field)
  const replaceCta = (ctaIndex: number, cta: Cta) => {
    onChange(ctas.map((current, at) => (at === ctaIndex ? cta : current)))
  }
  return (
    <VStack gap={2}>
      <Text type="body" size="sm" weight="semibold">
        {CTA_COPY.title}
      </Text>
      {ctas.length === 0 && <Text type="body">{CTA_COPY.empty}</Text>}
      {ctas.map((cta, ctaIndex) => {
        const name = cta.label === '' ? CTA_COPY.untitled : cta.label
        return (
          <CmsBox key={rowIds[ctaIndex]}>
            <VStack gap={3} align="start" className="w-full">
              <Grid columns={2} gap={3} className="w-full">
                <TextInput
                  label={CTA_COPY.label}
                  value={cta.label}
                  onChange={(label) => {
                    replaceCta(ctaIndex, { ...cta, label })
                  }}
                />
                <RefusingTextInput
                  field={`${field}.${String(ctaIndex)}.href`}
                  label={CTA_COPY.href}
                  value={cta.href}
                  isAccepted={isSafeHref}
                  refusal={CMS_MESSAGES.checks.findings['unsafe-address']}
                  onChange={(href) => {
                    replaceCta(ctaIndex, { ...cta, href })
                  }}
                />
              </Grid>
              <Button
                size="sm"
                variant="secondary"
                className="bg-surface"
                label={CTA_COPY.remove(name)}
                onClick={() => {
                  setRowIds(rowIds.filter((_, at) => at !== ctaIndex))
                  heldRows.remove(ctaIndex)
                  onChange(ctas.filter((_, at) => at !== ctaIndex))
                }}
              >
                {CTA_COPY.removeShort}
              </Button>
            </VStack>
          </CmsBox>
        )
      })}
      <Button
        className="self-start"
        icon={<CmsIcon name="plus" />}
        label={CTA_COPY.add}
        onClick={() => {
          setRowIds([...rowIds, crypto.randomUUID()])
          onChange([...ctas, { label: '', href: '' }])
        }}
      />
    </VStack>
  )
}
