import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { HStack } from '@astryxdesign/core/Stack'
import { Switch } from '@astryxdesign/core/Switch'
import { Table } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'

import type { SiteSettingsFields } from '../../entities/site-settings/site-settings-draft'
import { CmsCard } from '../../shared/cms-page/cms-card'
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
  const rows = menu.map((item, index) => ({ ...item, index }))
  return (
    <CmsCard title={COPY.menuSection}>
      <Table
        data={rows}
        idKey="section"
        columns={[
          {
            key: 'label',
            header: COPY.menuItemColumn,
            renderCell: (row) => <Text>{COPY.menuItem[row.section]}</Text>,
          },
          {
            key: 'path',
            header: COPY.menuPathColumn,
            renderCell: (row) => (
              <Text type="code">{COPY.menuPath[row.section]}</Text>
            ),
          },
          {
            key: 'isVisible',
            header: COPY.menuVisibleColumn,
            renderCell: (row) => (
              <Switch
                label={COPY.menuVisible(COPY.menuItem[row.section])}
                isLabelHidden
                value={row.isVisible}
                onChange={(isVisible) => {
                  onMenuChange(
                    menu.map((entry) =>
                      entry.section === row.section
                        ? { ...entry, isVisible }
                        : entry,
                    ),
                  )
                }}
              />
            ),
          },
          {
            key: 'order',
            header: COPY.menuOrderColumn,
            renderCell: (row) => (
              <HStack gap={1}>
                <Button
                  label={COPY.moveUp(COPY.menuItem[row.section])}
                  variant="ghost"
                  isIconOnly
                  icon={<Icon icon="arrowUp" />}
                  isDisabled={row.index === 0}
                  clickAction={() => {
                    onMenuChange(toMenuMoved(menu, row.index, -1))
                  }}
                />
                <Button
                  label={COPY.moveDown(COPY.menuItem[row.section])}
                  variant="ghost"
                  isIconOnly
                  icon={<Icon icon="arrowDown" />}
                  isDisabled={row.index === menu.length - 1}
                  clickAction={() => {
                    onMenuChange(toMenuMoved(menu, row.index, 1))
                  }}
                />
              </HStack>
            ),
          },
        ]}
      />
      <Switch
        label={COPY.cvButton}
        description={COPY.cvButtonHint}
        value={isCvButtonVisible}
        onChange={onCvButtonChange}
      />
    </CmsCard>
  )
}
