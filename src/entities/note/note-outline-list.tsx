import { HStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import { CMS_MESSAGES } from '../../shared/i18n/cms-messages'
import { CmsList } from '../../shared/ui/cms/cms-list'
import type { EditableNote } from './note-draft'

const EDITOR_COPY = CMS_MESSAGES.notes.editor

/** The draft's sections, numbered, as the public Outline will list them. */
export function NoteOutlineList({
  outline,
  isCompact = false,
}: {
  outline: EditableNote['preview']['outline']
  isCompact?: boolean
}) {
  if (outline.length === 0) {
    return <Text color="secondary">{EDITOR_COPY.structureEmpty}</Text>
  }
  return (
    <CmsList label={EDITOR_COPY.structureSection}>
      {outline.map((entry, position) => (
        <HStack
          as="li"
          key={entry.id}
          gap={3}
          align="center"
          className={`px-3.5 ${isCompact ? 'min-h-9 pt-0.75 pb-1.25' : 'min-h-9.5 pt-1.25 pb-1.75'}`}
        >
          <Text type="supporting" color="secondary" className="w-5 shrink-0">
            {position + 1}
          </Text>
          <Text type="body" className="min-w-0">
            {entry.label}
          </Text>
        </HStack>
      ))}
    </CmsList>
  )
}
