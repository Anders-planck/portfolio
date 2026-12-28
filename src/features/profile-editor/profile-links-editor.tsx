import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, StackItem, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useEffect, useState } from 'react'

import { useEntryError } from '../../entities/draft/entry-errors'
import type { ProfileLink } from '../../entities/profile/profile-draft'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { isSafeHref } from '../../shared/router/is-safe-href'
import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { ReorderButtons } from './reorder-buttons'

const LINKS_COPY = CMS_MESSAGES.profile.links

/**
 * The social links of the Profile, in the order the site shows them. Every
 * row moves up and down with buttons, so reordering works by keyboard
 * (resolution 18). Each change hands back the whole list.
 */
export function ProfileLinksEditor({
  links,
  onChange,
}: {
  links: ProfileLink[]
  onChange: (links: ProfileLink[]) => void
}) {
  const replaceLink = (index: number, link: ProfileLink) => {
    onChange(links.map((current, at) => (at === index ? link : current)))
  }

  return (
    <VStack gap={2}>
      <Text type="body" size="sm" weight="semibold">
        {LINKS_COPY.title}
      </Text>
      {links.length === 0 && <Text type="body">{LINKS_COPY.empty}</Text>}
      {links.map((link, index) => {
        const name = link.label === '' ? LINKS_COPY.untitled : link.label
        return (
          // Rows have no id of their own; the position is the identity.
          <CmsBox key={index}>
            <HStack align="center" className="mb-0.5 w-full">
              <StackItem size="fill">
                <Text type="body" weight="semibold">
                  {name}
                </Text>
              </StackItem>
              <ReorderButtons
                items={links}
                index={index}
                upLabel={LINKS_COPY.moveUp(name)}
                downLabel={LINKS_COPY.moveDown(name)}
                onChange={onChange}
              />
              <Button
                isIconOnly
                icon={<CmsIcon name="close" />}
                label={LINKS_COPY.remove(name)}
                onClick={() => {
                  onChange(links.filter((_, at) => at !== index))
                }}
              />
            </HStack>
            <Grid columns={2} gap={3} className="w-full grid-cols-2">
              <TextInput
                label={LINKS_COPY.label}
                aria-label={LINKS_COPY.labelOf(index + 1)}
                value={link.label}
                onChange={(label) => {
                  replaceLink(index, { ...link, label })
                }}
              />
              <HrefInput
                label={LINKS_COPY.hrefOf(index + 1)}
                href={link.href}
                onChange={(href) => {
                  replaceLink(index, { ...link, href })
                }}
              />
            </Grid>
          </CmsBox>
        )
      })}
      <HStack>
        <Button
          icon={<CmsIcon name="plus" />}
          label={LINKS_COPY.add}
          onClick={() => {
            onChange([...links, { label: '', href: '' }])
          }}
        />
      </HStack>
    </VStack>
  )
}

/**
 * A link's address. One that cannot be opened stays on screen with why and is
 * never saved, as the email (`email-input.tsx`): the saved one stays.
 */
function HrefInput({
  label,
  href,
  onChange,
}: {
  label: string
  href: string
  onChange: (href: string) => void
}) {
  const [state, setState] = useState({ seen: href, text: href })
  // Saved elsewhere, or another row moved here: show it.
  if (state.seen !== href) {
    setState({ seen: href, text: href })
  }
  const isRefused = state.text !== '' && !isSafeHref(state.text)
  const onEntryError = useEntryError(label)
  useEffect(() => {
    onEntryError(isRefused ? 'unsafe-address' : null)
  }, [isRefused, onEntryError])

  return (
    <TextInput
      type="url"
      label={LINKS_COPY.href}
      aria-label={label}
      value={state.text}
      {...(isRefused && {
        status: {
          type: 'error' as const,
          message: CMS_MESSAGES.checks.findings['unsafe-address'],
        },
      })}
      onChange={(text) => {
        setState({ seen: href, text })
        if (text === '' || isSafeHref(text)) {
          onChange(text)
        }
      }}
    />
  )
}
