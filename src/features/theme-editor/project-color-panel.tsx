import { Button } from '@astryxdesign/core/Button'
import { HStack } from '@astryxdesign/core/HStack'
import { Text } from '@astryxdesign/core/Text'
import { VStack } from '@astryxdesign/core/VStack'

import type { ProjectChoice } from '../../entities/project/project-choices-query-options'
import {
  PROJECT_COLOR_CLASSES,
  type ProjectColorToken,
} from '../../entities/project/project-color'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'
import { CMS_PATHNAME } from '../../shared/router/is-cms-pathname'
import { CmsIcon } from '../../shared/ui/cms/cms-icon'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { CmsPanel } from '../../shared/ui/cms/cms-panel'
import { toProjectNumber } from './project-color-list'
import { COLOR_TOKENS } from './use-token-contrast'

const COPY = CMS_THEME_MESSAGES

/** One project's colour: its card, the eight tokens and the contrast. */
export function ProjectColorPanel({
  project,
  index,
  isLow,
  isSaveFailed,
  onColor,
  onNext,
  onClose,
}: {
  project: ProjectChoice
  index: number
  /** Missing while the colour is not read: then nothing is claimed. */
  isLow: boolean | undefined
  isSaveFailed: boolean
  onColor: (token: ProjectColorToken) => void
  /** Missing on the last project: the boards draw no button there. */
  onNext: (() => void) | undefined
  onClose: () => void
}) {
  const { key, colorToken, year } = project
  const title = project.title === '' ? COPY.untitled : project.title
  return (
    <CmsPanel
      isOpen
      itemKey={key}
      title={title}
      description={COPY.colorSubtitle}
      onClose={onClose}
      footer={
        <>
          <Button
            className="h-11"
            label={COPY.openProject}
            href={`${CMS_PATHNAME}/progetti/${key}`}
          />
          {onNext !== undefined && (
            <Button
              size="lg"
              variant="primary"
              className="flex-1"
              endContent={<CmsIcon name="chevron" />}
              label={COPY.nextProject}
              onClick={onNext}
            />
          )}
        </>
      }
    >
      <ColorCard
        number={toProjectNumber(index)}
        title={title}
        token={colorToken}
        year={year}
      />
      <VStack gap={1.5}>
        <Text type="body" size="sm" weight="semibold" aria-hidden>
          {COPY.color}
        </Text>
        <HStack gap={2} wrap="wrap" role="group" aria-label={COPY.color}>
          {COLOR_TOKENS.map((token) => (
            <Button
              key={token}
              isIconOnly
              icon={null}
              label={COPY.tokens[token]}
              aria-pressed={token === colorToken}
              className={`border-(--color-text-primary)/15 size-11 rounded-full border aria-pressed:outline-2 aria-pressed:outline-offset-3 aria-pressed:outline-(--color-text-primary) aria-pressed:outline-solid ${PROJECT_COLOR_CLASSES[token]}`}
              onClick={() => {
                onColor(token)
              }}
            />
          ))}
        </HStack>
        <Text type="body" size="xsm" color="secondary">
          {COPY.tokens[colorToken]}
        </Text>
      </VStack>
      {isLow !== undefined && (
        <CmsNotice
          tone={isLow ? 'warn' : 'ok'}
          isTopAligned
          lead={isLow ? COPY.contrastLow : COPY.contrastOk}
        >
          {isLow ? COPY.contrastLowText : COPY.contrastOkText}
        </CmsNotice>
      )}
      {isSaveFailed && <CmsNotice tone="err">{COPY.colorSaveFailed}</CmsNotice>}
      <Text type="body" size="xsm" color="secondary" as="p">
        {COPY.colorNote}
      </Text>
    </CmsPanel>
  )
}

/** The project's slab as the site colours it. */
function ColorCard({
  number,
  title,
  token,
  year,
}: {
  number: string
  title: string
  token: ProjectColorToken
  year: number | undefined
}) {
  return (
    <VStack
      justify="between"
      className={`border-(--color-text-primary)/10 h-42.5 shrink-0 rounded-lg border p-4 ${PROJECT_COLOR_CLASSES[token]}`}
    >
      <HStack justify="between">
        <Text type="body" size="xsm" weight="semibold" color="inherit">
          {number}
        </Text>
        <Text type="body" size="xsm" weight="semibold" color="inherit">
          {year}
        </Text>
      </HStack>
      <VStack>
        <Text
          type="body"
          weight="semibold"
          color="inherit"
          className="text-slab-preview leading-layer"
        >
          {title}
        </Text>
        {/* A small line in the body's line box, as the boards set it. */}
        <Text type="body" color="inherit" display="block">
          <Text type="body" size="xsm" color="inherit">
            {COPY.tokens[token]}
          </Text>
        </Text>
      </VStack>
    </VStack>
  )
}
