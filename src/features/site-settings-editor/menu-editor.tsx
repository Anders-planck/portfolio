import { Switch } from '@astryxdesign/core/Switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden'
import { useState } from 'react'

import type {
  SiteLabels,
  SiteSettingsFields,
} from '../../entities/site-settings/site-settings-draft'
import { CmsCard } from '../../shared/cms-page/cms-card'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { LabelField } from './label-field'
import { ReorderHandle } from './reorder-handle'
import { toMenuMovedTo } from './to-menu-moved-to'

const COPY = CMS_SITE_SETTINGS_MESSAGES

type Menu = SiteSettingsFields['menu']

function MenuRow({
  section,
  isVisible,
  index,
  menu,
  stored,
  builtIn,
  maxLabelLength,
  onMenuChange,
  onLabelChange,
  onDragStart,
  onDragEnd,
  onDropHere,
}: Menu[number] & {
  index: number
  menu: Menu
  stored: string
  builtIn: string
  maxLabelLength: number
  onMenuChange: (menu: Menu) => void
  onLabelChange: (name: keyof SiteLabels, label: string) => void
  onDragStart: () => void
  onDragEnd: () => void
  onDropHere: () => void
}) {
  const item = COPY.menuItem[section]
  return (
    <TableRow
      onDragEnd={onDragEnd}
      onDragOver={(event) => {
        event.preventDefault()
      }}
      onDrop={(event) => {
        event.preventDefault()
        onDropHere()
      }}
    >
      <TableCell>
        <ReorderHandle
          label={COPY.menuMove(item, index + 1, menu.length)}
          index={index}
          total={menu.length}
          movedMessage={(position) => COPY.menuMoved(item, position)}
          onMove={(to) => {
            onMenuChange(toMenuMovedTo(menu, section, to))
          }}
          onDragStart={onDragStart}
        />
      </TableCell>
      <TableCell>
        <LabelField
          label={COPY.menuName(item)}
          isLabelHidden
          stored={stored}
          builtIn={builtIn}
          maxLength={maxLabelLength}
          onChange={(label) => {
            onLabelChange(section, label)
          }}
        />
      </TableCell>
      <TableCell>
        <Text type="code">{COPY.menuPath[section]}</Text>
      </TableCell>
      <TableCell>
        <Switch
          label={COPY.menuVisible(item)}
          isLabelHidden
          value={isVisible}
          onChange={(next) => {
            onMenuChange(
              menu.map((entry) =>
                entry.section === section
                  ? { ...entry, isVisible: next }
                  : entry,
              ),
            )
          }}
        />
      </TableCell>
    </TableRow>
  )
}

/**
 * The main menu (cms-navigazione): the order of Lavori, Note and Percorso,
 * the word each shows in the language being edited, which of them show, and
 * the CV button.
 */
export function MenuEditor({
  menu,
  labels,
  builtIn,
  maxLabelLength,
  isCvButtonVisible,
  onMenuChange,
  onLabelChange,
  onCvButtonChange,
}: {
  menu: SiteSettingsFields['menu']
  labels: SiteLabels
  /** The site's own words, shown where the owner wrote none. */
  builtIn: SiteLabels
  maxLabelLength: number
  isCvButtonVisible: boolean
  onMenuChange: (menu: SiteSettingsFields['menu']) => void
  onLabelChange: (name: keyof SiteLabels, label: string) => void
  onCvButtonChange: (isVisible: boolean) => void
}) {
  const [dragged, setDragged] = useState<string | null>(null)
  return (
    <CmsCard title={COPY.menuSection}>
      <Table dividers="none">
        <TableHeader>
          <TableRow isHeaderRow>
            <TableHeaderCell scope="col">
              <VisuallyHidden>{COPY.menuHandleColumn}</VisuallyHidden>
            </TableHeaderCell>
            <TableHeaderCell scope="col">{COPY.menuNameColumn}</TableHeaderCell>
            <TableHeaderCell scope="col">{COPY.menuPathColumn}</TableHeaderCell>
            <TableHeaderCell scope="col">
              {COPY.menuVisibleColumn}
            </TableHeaderCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {menu.map(({ section, isVisible }, index) => (
            <MenuRow
              key={section}
              section={section}
              isVisible={isVisible}
              index={index}
              menu={menu}
              stored={labels[section]}
              builtIn={builtIn[section]}
              maxLabelLength={maxLabelLength}
              onMenuChange={onMenuChange}
              onLabelChange={onLabelChange}
              onDragStart={() => {
                setDragged(section)
              }}
              onDragEnd={() => {
                setDragged(null)
              }}
              onDropHere={() => {
                if (dragged !== null) {
                  onMenuChange(toMenuMovedTo(menu, dragged, index))
                  setDragged(null)
                }
              }}
            />
          ))}
        </TableBody>
      </Table>
      <LabelField
        label={COPY.cvLabel}
        help={COPY.cvButtonHint}
        stored={labels.cv}
        builtIn={builtIn.cv}
        maxLength={maxLabelLength}
        onChange={(label) => {
          onLabelChange('cv', label)
        }}
      />
      <Switch
        label={COPY.cvButton}
        value={isCvButtonVisible}
        onChange={onCvButtonChange}
      />
    </CmsCard>
  )
}
