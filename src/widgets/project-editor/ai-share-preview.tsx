import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'

import type { AiSharePreviewFigures } from '../../entities/project/ai-share-query-options'
import { CMS_PROJECT_MESSAGES } from '../../shared/i18n/cms-project-messages'
import { CmsBox } from '../../shared/ui/cms/cms-box'

const FIELD_COPY = CMS_PROJECT_MESSAGES.fields

const PERCENT = new Intl.NumberFormat('it-IT', {
  style: 'percent',
  maximumFractionDigits: 0,
})

/** The share of work made with an agent, as the project page draws it. */
export function AiSharePreview({ share }: { share: AiSharePreviewFigures }) {
  return (
    <CmsBox>
      <VStack gap={3} width="100%">
        {share === null ? (
          <Text type="supporting" size="xsm" color="secondary">
            {FIELD_COPY.aiShareEmpty}
          </Text>
        ) : (
          <>
            <HStack justify="between" align="center">
              <Text
                type="large"
                weight="semibold"
                className="text-(length:--cms-figure-narrow-size) leading-(--text-body-leading)"
              >
                {PERCENT.format(share.ratio)}
              </Text>
              <Text type="supporting" size="xsm" color="secondary">
                {`${share.count} / ${share.total}`}
              </Text>
            </HStack>
            <ProgressBar
              label={FIELD_COPY.aiShareCount}
              isLabelHidden
              value={share.ratio * 100}
            />
            <Text type="supporting" size="xsm" color="secondary">
              {FIELD_COPY.aiShareHelp}
            </Text>
          </>
        )}
      </VStack>
    </CmsBox>
  )
}
