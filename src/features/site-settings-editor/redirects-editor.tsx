import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Section } from '@astryxdesign/core/Section'
import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'

import type { SiteRedirect } from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'

const COPY = CMS_SITE_SETTINGS_MESSAGES
const STATUSES = ['301', '302'] as const

function toStatus(value: string): SiteRedirect['status'] {
  return value === '302' ? 302 : 301
}

/**
 * The redirects of "Indirizzi cambiati": an old address, the new one and the
 * kind. The publish rule checks every row (no other site, no chains, no CMS
 * or language prefixes), so a mistake shows as a finding before it goes live.
 */
export function RedirectsEditor({
  redirects,
  maxRedirects,
  onChange,
}: {
  redirects: readonly SiteRedirect[]
  maxRedirects: number
  onChange: (redirects: SiteRedirect[]) => void
}) {
  const replace = (index: number, change: Partial<SiteRedirect>) => {
    onChange(
      redirects.map((redirect, position) =>
        position === index ? { ...redirect, ...change } : redirect,
      ),
    )
  }
  const isFull = redirects.length >= maxRedirects

  return (
    <Section>
      <VStack gap={4}>
        <Heading level={2}>{COPY.redirectsSection}</Heading>
        <Text type="supporting" as="p">
          {COPY.redirectsHint}
        </Text>
        {redirects.length === 0 && (
          <Text type="body">{COPY.redirectsEmpty}</Text>
        )}
        {redirects.map((redirect, index) => (
          // A row has no id of its own: the list is edited by position.
          <HStack key={index} gap={3} align="end">
            <TextInput
              label={COPY.redirectFrom}
              value={redirect.from}
              onChange={(from) => {
                replace(index, { from })
              }}
            />
            <TextInput
              label={COPY.redirectTo}
              value={redirect.to}
              onChange={(to) => {
                replace(index, { to })
              }}
            />
            <Selector
              label={COPY.redirectStatus}
              value={String(redirect.status)}
              options={STATUSES.map((status) => ({
                value: status,
                label: COPY.statuses[toStatus(status)],
              }))}
              onChange={(value) => {
                replace(index, { status: toStatus(value) })
              }}
            />
            <Button
              label={COPY.redirectRemove(redirect.from)}
              variant="ghost"
              clickAction={() => {
                onChange(redirects.filter((_, position) => position !== index))
              }}
            />
          </HStack>
        ))}
        <HStack gap={3} align="center">
          <Button
            label={COPY.redirectAdd}
            isDisabled={isFull}
            clickAction={() => {
              onChange([...redirects, { from: '', to: '', status: 301 }])
            }}
          />
          {isFull && (
            <Text type="supporting">{COPY.redirectsFull(maxRedirects)}</Text>
          )}
        </HStack>
      </VStack>
    </Section>
  )
}
