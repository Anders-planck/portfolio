import { Button } from '@astryxdesign/core/Button'
import { Heading } from '@astryxdesign/core/Heading'
import { Section } from '@astryxdesign/core/Section'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'

import type { SiteSettingsFields } from '../../entities/site-settings/site-settings-draft'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'

const COPY = CMS_SITE_SETTINGS_MESSAGES

type MenuItem = SiteSettingsFields['menu'][number]

/** The menu with the item at `index` swapped with its neighbour at `index + step`. */
export function toMenuMoved(
  menu: readonly MenuItem[],
  index: number,
  step: -1 | 1,
): MenuItem[] {
  const target = index + step
  const moved = menu[index]
  const neighbour = menu[target]
  if (moved === undefined || neighbour === undefined) {
    return [...menu]
  }
  return menu.map((item, position) => {
    if (position === index) {
      return neighbour
    }
    return position === target ? moved : item
  })
}

/**
 * The main menu (cms-navigazione): the order of Lavori, Note and Percorso,
 * which of them show, and the CV button. Every reorder has a keyboard move
 * up and down (resolution 18).
 */
export function MenuEditor({
  menu,
  isCvButtonVisible,
  onMenuChange,
  onCvButtonChange,
}: {
  menu: readonly MenuItem[]
  isCvButtonVisible: boolean
  onMenuChange: (menu: MenuItem[]) => void
  onCvButtonChange: (isVisible: boolean) => void
}) {
  return (
    <Section>
      <VStack gap={4}>
        <Heading level={2}>{COPY.menuSection}</Heading>
        {menu.map((item, index) => {
          const name = COPY.menuItem[item.section]
          return (
            <HStack key={item.section} gap={3} align="center">
              <Switch
                label={COPY.menuVisible(name)}
                value={item.isVisible}
                onChange={(isVisible) => {
                  onMenuChange(
                    menu.map((entry) =>
                      entry.section === item.section
                        ? { ...entry, isVisible }
                        : entry,
                    ),
                  )
                }}
              />
              <Button
                label={COPY.moveUp(name)}
                variant="ghost"
                isDisabled={index === 0}
                clickAction={() => {
                  onMenuChange(toMenuMoved(menu, index, -1))
                }}
              />
              <Button
                label={COPY.moveDown(name)}
                variant="ghost"
                isDisabled={index === menu.length - 1}
                clickAction={() => {
                  onMenuChange(toMenuMoved(menu, index, 1))
                }}
              />
            </HStack>
          )
        })}
        <Switch
          label={COPY.cvButton}
          description={COPY.cvButtonHint}
          value={isCvButtonVisible}
          onChange={onCvButtonChange}
        />
      </VStack>
    </Section>
  )
}
