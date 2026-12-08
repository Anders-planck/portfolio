import { createReorderable } from '@astryxdesign/core'
import { List, ListItem } from '@astryxdesign/core/List'
import { HStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'

import type { SiteSettingsFields } from '../../entities/site-settings/site-settings-draft'
import { CmsCard } from '../../shared/cms-page/cms-card'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'

const COPY = CMS_SITE_SETTINGS_MESSAGES

type MenuItem = SiteSettingsFields['menu'][number]

/** The menu with `section` moved to index `to`, the others keeping their order. */
export function toMenuMovedTo(
  menu: readonly MenuItem[],
  section: string,
  to: number,
): MenuItem[] {
  const moved = menu.find((item) => item.section === section)
  if (moved === undefined) {
    return [...menu]
  }
  const rest = menu.filter((item) => item.section !== section)
  return [...rest.slice(0, to), moved, ...rest.slice(to)]
}

/**
 * The main menu (cms-navigazione): the order of Lavori, Note and Percorso,
 * which of them show, and the CV button. Every reorder has a drag handle and
 * a keyboard move up and down (resolution 18): Astryx's reorderable list
 * gives both, with the moves announced.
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
  const reorderable = createReorderable({
    onReorder: ({ key, to }) => {
      onMenuChange(toMenuMovedTo(menu, String(key), to))
    },
  })
  return (
    <CmsCard title={COPY.menuSection}>
      <List hasDividers reorderable={reorderable}>
        {menu.map((item) => (
          <ListItem
            key={item.section}
            itemKey={item.section}
            label={<Text weight="bold">{COPY.menuItem[item.section]}</Text>}
            endContent={
              <HStack gap={4} align="center">
                <Text type="code">{COPY.menuPath[item.section]}</Text>
                <Switch
                  label={COPY.menuVisible(COPY.menuItem[item.section])}
                  isLabelHidden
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
              </HStack>
            }
          />
        ))}
      </List>
      <Switch
        label={COPY.cvButton}
        description={COPY.cvButtonHint}
        value={isCvButtonVisible}
        onChange={onCvButtonChange}
      />
    </CmsCard>
  )
}
