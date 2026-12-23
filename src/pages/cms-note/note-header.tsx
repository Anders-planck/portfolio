import { Button } from '@astryxdesign/core/Button'
import { Link } from '@astryxdesign/core/Link'
import {
  SegmentedControl,
  SegmentedControlItem,
} from '@astryxdesign/core/SegmentedControl'
import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'

import { SaveStatus } from '../../entities/draft/save-status'
import type { SaveState } from '../../entities/draft/use-draft-autosave'
import type { EditableNote } from '../../entities/note/note-draft'
import { toNoteStatus } from '../../entities/note/note-status'
import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CMS_NOTE_MESSAGES } from '../../shared/i18n/cms-note-messages'
import { isLocale, type Locale, LOCALES } from '../../shared/i18n/locale'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { CmsPageHeader } from '../../shared/ui/cms/cms-page-header'
import type { NotePanelId } from './note-panels'

const NOTES_COPY = CMS_MESSAGES.notes
const COPY = CMS_NOTE_MESSAGES.editor

export function BackToNotes() {
  return (
    <Link
      href={`${CMS_PATHNAME}/note`}
      type="body"
      size="sm"
      color="accent"
      hasUnderline
      className="inline"
    >
      {NOTES_COPY.editor.back}
    </Link>
  )
}

/** How much the checks found, readable without opening them. */
function toFindingsCount(findings: EditableNote['findings']) {
  const blocks = findings.filter(({ severity }) => severity === 'block').length
  const warnings = findings.length - blocks
  return [
    ...(blocks > 0 ? [COPY.blocks(blocks)] : []),
    ...(warnings > 0 ? [COPY.warnings(warnings)] : []),
  ].join(' · ')
}

/**
 * The top of the editor. The locale switch waits until every edit is saved,
 * so the next locale opens on fresh values.
 */
export function NoteHeader({
  draft: { publication, findings },
  title,
  locale,
  onLocaleChange,
  saveState,
  onRetry,
  onOpen,
}: {
  draft: EditableNote
  title: string
  locale: Locale
  onLocaleChange: (locale: Locale) => void
  saveState: SaveState
  onRetry: () => void
  onOpen: (panel: NotePanelId) => void
}) {
  const status = toNoteStatus(publication)
  const found = toFindingsCount(findings)
  return (
    <CmsPageHeader
      title={title === '' ? NOTES_COPY.untitled : title}
      badge={<Token color={status.color} label={status.label} />}
      description={
        // One line of text, as the project's header: the save state sits 3px
        // under its baseline, without a length of our own.
        <>
          <Text type="body" size="sm">
            <BackToNotes />
          </Text>
          {' · '}
          <Text
            type="body"
            size="sm"
            color="secondary"
            className="inline-block"
          >
            <HStack as="span" className="relative top-0.75 -mt-0.75">
              <SaveStatus saveState={saveState} onRetry={onRetry} isInline />
              {found !== '' && (
                <Text type="body" size="sm" color="secondary">
                  {`\u00a0· ${found}`}
                </Text>
              )}
            </HStack>
          </Text>
        </>
      }
      actions={
        <>
          <HStack className="min-w-fit">
            <SegmentedControl
              label={NOTES_COPY.editor.localeLabel}
              value={locale}
              isDisabled={saveState.kind !== 'saved'}
              onChange={(value) => {
                if (isLocale(value)) {
                  onLocaleChange(value)
                }
              }}
            >
              {LOCALES.map((entry) => (
                <SegmentedControlItem
                  key={entry}
                  value={entry}
                  label={CMS_MESSAGES.locale.names[entry]}
                />
              ))}
            </SegmentedControl>
          </HStack>
          <Button
            className="min-w-fit"
            label={COPY.settings}
            onClick={() => {
              onOpen('settings')
            }}
          />
          <Button
            className="min-w-fit"
            variant="primary"
            label={COPY.publish}
            onClick={() => {
              onOpen('publication')
            }}
          />
        </>
      }
    />
  )
}
