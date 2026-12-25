import { Heading } from '@astryxdesign/core/Heading'
import { HStack } from '@astryxdesign/core/HStack'
import { Switch } from '@astryxdesign/core/Switch'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { VStack } from '@astryxdesign/core/VStack'
import { type DragEvent, type ReactNode, useId, useState } from 'react'

import type {
  SiteLabels,
  SiteSettingsFields,
} from '../../entities/site-settings/site-settings-draft'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_SITE_SETTINGS_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CmsList } from '../../shared/ui/cms/cms-list'
import { FieldError } from '../../shared/ui/field-error'
import { LabelField } from './label-field'
import { ReorderHandle } from './reorder-handle'
import { toMenuMovedTo } from './to-menu-moved-to'

const COPY = CMS_SITE_SETTINGS_MESSAGES

type Menu = SiteSettingsFields['menu']

/** The words past the limit, held back by name until they are shortened. */
export type HeldLabels = Partial<Record<keyof SiteLabels, string | undefined>>

/** The held words and what holds or releases one. */
export interface LabelHold {
  held: HeldLabels
  onHeldChange: (name: keyof SiteLabels, label: string | null) => void
}

/** A menu word past its limit: its own line under the row, from the input. */
function useLabelError(held: string | undefined, maxLength: number) {
  const id = useId()
  return {
    id,
    error: held !== undefined && (
      <VStack className="basis-full ps-10.5">
        <FieldError id={id}>
          {CMS_MESSAGES.field.overLimit(held.length, maxLength)}
        </FieldError>
      </VStack>
    ),
  }
}

/** One line of the menu: what moves it, its word, then what follows. */
function MenuLine({
  handle,
  name,
  detail,
  error,
  children,
  onDrop,
  onDragEnd,
}: {
  handle?: ReactNode
  name: ReactNode
  /** The address or the warning: beside the word, under it where narrow. */
  detail: ReactNode
  error: ReactNode
  children: ReactNode
  onDrop?: () => void
  onDragEnd?: () => void
}) {
  const accept = (event: DragEvent) => {
    event.preventDefault()
  }
  return (
    <HStack
      as="li"
      align="center"
      className="bg-surface min-h-13 flex-wrap gap-3.5 py-1.5 pr-3.5 pl-2"
      {...(onDrop && {
        onDragEnd,
        onDragOver: accept,
        onDrop: (event: DragEvent) => {
          accept(event)
          onDrop()
        },
      })}
    >
      {/* The CV has no handle; its word lines up with the others. */}
      <HStack className="w-7 shrink-0" justify="center">
        {handle}
      </HStack>
      <HStack
        align="center"
        className="cms-narrow:flex-col cms-narrow:items-start cms-narrow:gap-1 min-w-0 flex-1 gap-3.5"
      >
        <VStack className="cms-narrow:self-stretch min-w-0 flex-1">
          {name}
        </VStack>
        {detail}
      </HStack>
      {children}
      {error}
    </HStack>
  )
}

function MenuRow({
  section,
  isVisible,
  index,
  menu,
  stored,
  held,
  builtIn,
  maxLabelLength,
  onMenuChange,
  onLabelChange,
  onHeldChange,
  onDragStart,
  onDragEnd,
  onDropHere,
}: Menu[number] & {
  index: number
  menu: Menu
  stored: string
  held: string | undefined
  builtIn: string
  maxLabelLength: number
  onMenuChange: (menu: Menu) => void
  onLabelChange: (name: keyof SiteLabels, label: string) => void
  onHeldChange: (name: keyof SiteLabels, label: string | null) => void
  onDragStart: () => void
  onDragEnd: () => void
  onDropHere: () => void
}) {
  const item = COPY.menuItem[section]
  const { id, error } = useLabelError(held, maxLabelLength)
  return (
    <MenuLine
      onDrop={onDropHere}
      onDragEnd={onDragEnd}
      error={error}
      handle={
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
      }
      name={
        <LabelField
          label={COPY.menuName(item)}
          isLabelHidden
          stored={stored}
          held={held}
          errorId={id}
          builtIn={builtIn}
          maxLength={maxLabelLength}
          onHeldChange={(label) => {
            onHeldChange(section, label)
          }}
          onChange={(label) => {
            onLabelChange(section, label)
          }}
        />
      }
      detail={
        <Text type="code" color="secondary">
          {COPY.menuPath[section]}
        </Text>
      }
    >
      <Switch
        label={COPY.menuVisible(item)}
        isLabelHidden
        value={isVisible}
        onChange={(next) => {
          onMenuChange(
            menu.map((entry) =>
              entry.section === section ? { ...entry, isVisible: next } : entry,
            ),
          )
        }}
      />
    </MenuLine>
  )
}

/**
 * The main menu: the order of Lavori, Note and Percorso, the word each shows
 * in the language being edited, which of them show, and the CV button.
 */
export function MenuEditor({
  menu,
  labels,
  labelHold: { held: heldLabels, onHeldChange: onHeldLabelChange },
  builtIn,
  maxLabelLength,
  isCvButtonVisible,
  isCvMissing,
  onMenuChange,
  onLabelChange,
  onCvButtonChange,
}: {
  menu: Menu
  labels: SiteLabels
  labelHold: LabelHold
  /** The site's own words, shown where the owner wrote none. */
  builtIn: SiteLabels
  maxLabelLength: number
  isCvButtonVisible: boolean
  /** Profilo has no CV for the button to open. */
  isCvMissing: boolean
  onMenuChange: (menu: Menu) => void
  onLabelChange: (name: keyof SiteLabels, label: string) => void
  onCvButtonChange: (isVisible: boolean) => void
}) {
  const [dragged, setDragged] = useState<string | null>(null)
  const hintId = useId()
  const cvError = useLabelError(heldLabels.cv, maxLabelLength)
  return (
    <VStack gap={3}>
      <Heading level={3} accessibilityLevel={2}>
        {COPY.menuSection}
      </Heading>
      <CmsList label={COPY.menuSection}>
        {menu.map(({ section, isVisible }, index) => (
          <MenuRow
            key={section}
            section={section}
            isVisible={isVisible}
            index={index}
            menu={menu}
            stored={labels[section]}
            held={heldLabels[section]}
            builtIn={builtIn[section]}
            maxLabelLength={maxLabelLength}
            onMenuChange={onMenuChange}
            onLabelChange={onLabelChange}
            onHeldChange={onHeldLabelChange}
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
        <MenuLine
          error={cvError.error}
          name={
            <LabelField
              label={COPY.cvLabel}
              isLabelHidden
              stored={labels.cv}
              held={heldLabels.cv}
              errorId={cvError.id}
              builtIn={builtIn.cv}
              maxLength={maxLabelLength}
              onHeldChange={(label) => {
                onHeldLabelChange('cv', label)
              }}
              onChange={(label) => {
                onLabelChange('cv', label)
              }}
            />
          }
          detail={isCvMissing && <Token color="yellow" label={COPY.noCv} />}
        >
          <Switch
            label={COPY.cvButton}
            isLabelHidden
            aria-describedby={hintId}
            value={isCvButtonVisible}
            onChange={onCvButtonChange}
          />
        </MenuLine>
      </CmsList>
      <Text type="body" size="xsm" color="secondary" as="p" id={hintId}>
        {COPY.cvButtonHint}
      </Text>
    </VStack>
  )
}
