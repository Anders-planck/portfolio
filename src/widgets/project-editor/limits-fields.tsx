import { Button } from '@astryxdesign/core/Button'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'

import { MAX_PROJECT_LIST_ITEMS } from '../../entities/project/project-options'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import type { ProjectTabProps } from './project-tab-props'
import { RemoveButton } from './remove-button'
import { useListRowIds } from './use-list-row-ids'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

function LimitList({ content, onContentChange }: ProjectTabProps) {
  const { limits } = content
  const { rowIds, addRowId, removeRowId } = useListRowIds(limits.length)
  return (
    <>
      {limits.length === 0 && <Text type="body">{FIELD_COPY.limitsEmpty}</Text>}
      {limits.map((limit, index) => (
        <HStack key={rowIds[index]} gap={2} align="end">
          <VStack className="min-w-0 flex-1">
            <TextInput
              label={FIELD_COPY.limitNumber(index + 1)}
              width="100%"
              value={limit}
              onChange={(text) => {
                onContentChange({
                  limits: limits.map((old, at) => (at === index ? text : old)),
                })
              }}
            />
          </VStack>
          <RemoveButton
            label={FIELD_COPY.removeLimit(
              limit === '' ? FIELD_COPY.untitledLimit : limit,
            )}
            onClick={() => {
              removeRowId(index)
              onContentChange({
                limits: limits.filter((_, at) => at !== index),
              })
            }}
          />
        </HStack>
      ))}
      {limits.length < MAX_PROJECT_LIST_ITEMS && (
        <Button
          className="shrink-0 self-start"
          icon={<CmsIcon name="plus" />}
          label={FIELD_COPY.addLimit}
          onClick={() => {
            addRowId()
            onContentChange({ limits: [...limits, ''] })
          }}
        />
      )}
    </>
  )
}

/** The fourth chapter: the limits said plainly and what was learned. */
export function LimitsFields(props: ProjectTabProps) {
  const { content, onContentChange } = props
  return (
    <>
      <LimitList {...props} />
      {content.learned === '' && (
        <CmsNotice lead={FIELD_COPY.learnedMissing} isTopAligned>
          {FIELD_COPY.learnedMissingWhy}
        </CmsNotice>
      )}
      <TextArea
        label={FIELD_COPY.learned}
        rows={4}
        value={content.learned}
        onChange={(learned) => {
          onContentChange({ learned })
        }}
      />
    </>
  )
}
