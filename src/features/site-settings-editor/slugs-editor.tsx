import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Section } from '@astryxdesign/core/Section'
import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'

import type { LocalizedSlug } from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { isLocale } from '../../shared/i18n/locale'
import { toMessagesFromLocale } from '../../shared/i18n/to-messages-from-locale'

const COPY = CMS_SITE_SETTINGS_MESSAGES
const KINDS = ['project', 'note'] as const
const LOCALES_WITH_SLUG = ['en', 'fr', 'de'] as const

function toKind(value: string): LocalizedSlug['kind'] {
  return value === 'note' ? 'note' : 'project'
}

function toLocale(value: string): LocalizedSlug['locale'] {
  return isLocale(value) ? value : 'en'
}

/**
 * The addresses a project or a note has in another language ("Indirizzi per
 * lingua", resolution 19): `/en/lavori/compass` for the project `bussola`.
 * A document without a row keeps its own address in every language, and the
 * old address moves to the new one. The publish rule checks every row.
 */
export function SlugsEditor({
  slugs,
  maxSlugs,
  onChange,
}: {
  slugs: readonly LocalizedSlug[]
  maxSlugs: number
  onChange: (slugs: LocalizedSlug[]) => void
}) {
  const replace = (index: number, change: Partial<LocalizedSlug>) => {
    onChange(
      slugs.map((entry, position) =>
        position === index ? { ...entry, ...change } : entry,
      ),
    )
  }
  const isFull = slugs.length >= maxSlugs

  return (
    <Section>
      <VStack gap={4}>
        <Heading level={2}>{COPY.slugsSection}</Heading>
        <Text type="supporting" as="p">
          {COPY.slugsHint}
        </Text>
        {slugs.length === 0 && <Text type="body">{COPY.slugsEmpty}</Text>}
        {slugs.map((entry, index) => (
          // A row has no id of its own: the list is edited by position.
          <HStack key={index} gap={3} align="end">
            <Selector
              label={COPY.slugKind}
              value={entry.kind}
              options={KINDS.map((kind) => ({
                value: kind,
                label: COPY.slugKinds[kind],
              }))}
              onChange={(value) => {
                replace(index, { kind: toKind(value) })
              }}
            />
            <TextInput
              label={COPY.slugKey(index + 1)}
              value={entry.key}
              onChange={(key) => {
                replace(index, { key })
              }}
            />
            <Selector
              label={COPY.slugLocale}
              value={entry.locale}
              options={LOCALES_WITH_SLUG.map((locale) => ({
                value: locale,
                label: toMessagesFromLocale(locale).language.name,
              }))}
              onChange={(value) => {
                replace(index, { locale: toLocale(value) })
              }}
            />
            <TextInput
              label={COPY.slugValue(index + 1)}
              value={entry.slug}
              onChange={(slug) => {
                replace(index, { slug })
              }}
            />
            <Button
              label={COPY.slugRemove(index + 1)}
              variant="ghost"
              clickAction={() => {
                onChange(slugs.filter((_, position) => position !== index))
              }}
            />
          </HStack>
        ))}
        <HStack gap={3} align="center">
          <Button
            label={COPY.slugAdd}
            isDisabled={isFull}
            clickAction={() => {
              onChange([
                ...slugs,
                { kind: 'project', key: '', locale: 'en', slug: '' },
              ])
            }}
          />
          {isFull && <Text type="supporting">{COPY.slugsFull(maxSlugs)}</Text>}
        </HStack>
      </VStack>
    </Section>
  )
}
