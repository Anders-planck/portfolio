import { Button } from '@astryxdesign/core/Button'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, StackItem, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'

import { useHeldRows } from '../../entities/draft/held-texts'
import { RefusingTextInput } from '../../entities/draft/refusing-text-input'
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
  const heldRows = useHeldRows('links')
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
                onChange={(moved, to) => {
                  heldRows.swap(index, to)
                  onChange(moved)
                }}
              />
              <Button
                isIconOnly
                icon={<CmsIcon name="close" />}
                label={LINKS_COPY.remove(name)}
                onClick={() => {
                  heldRows.remove(index)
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
              <RefusingTextInput
                field={`links.${String(index)}.href`}
                type="url"
                label={LINKS_COPY.href}
                aria-label={LINKS_COPY.hrefOf(index + 1)}
                value={link.href}
                isAccepted={isSafeHref}
                refusal={CMS_MESSAGES.checks.findings['unsafe-address']}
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
