import { Selector } from '@astryxdesign/core/Selector'
import { HStack, VStack } from '@astryxdesign/core/Stack'
import { Heading, Text } from '@astryxdesign/core/Text'
import { Token } from '@astryxdesign/core/Token'
import { useState } from 'react'

import { CmsBox } from '../../shared/ui/cms/cms-box'
import { CmsNotice } from '../../shared/ui/cms/cms-notice'
import { SOURCES_MESSAGES } from './sources-messages'
import type { SourcesOverview } from './to-source-row-view'

type LargeNumberStyle = SourcesOverview['largeNumberStyle']

export interface SourcesSettingsProps {
  isGithubTokenSet: boolean
  largeNumberStyle: LargeNumberStyle
  onChooseLargeNumberStyle: (style: LargeNumberStyle) => Promise<void>
}

const { token, rounding } = SOURCES_MESSAGES

const ROUNDING_OPTIONS = (['compact', 'exact'] as const).map((style) => ({
  value: style,
  label: rounding[style],
}))

function isLargeNumberStyle(value: string | null): value is LargeNumberStyle {
  return ROUNDING_OPTIONS.some((option) => option.value === value)
}

/**
 * Fonti, under the list: whether the GitHub token is set (never the token),
 * and the rounding choice.
 */
export function SourcesSettings({
  isGithubTokenSet,
  largeNumberStyle,
  onChooseLargeNumberStyle,
}: SourcesSettingsProps) {
  const [hasSaveFailed, setHasSaveFailed] = useState(false)
  const tokenStatus = isGithubTokenSet ? token.set : token.missing

  const chooseRounding = async (style: string | null) => {
    if (!isLargeNumberStyle(style)) {
      return
    }
    setHasSaveFailed(false)
    await onChooseLargeNumberStyle(style).catch(() => {
      setHasSaveFailed(true)
    })
  }

  return (
    <CmsBox>
      <VStack className="w-full gap-3">
        <HStack
          align="center"
          justify="between"
          wrap="wrap"
          className="gap-2.5"
        >
          <SettingName title={rounding.title} body={rounding.body} />
          <HStack className="w-52.5 shrink-0">
            <Selector
              label={rounding.title}
              isLabelHidden
              options={ROUNDING_OPTIONS}
              value={largeNumberStyle}
              changeAction={chooseRounding}
              width="100%"
            />
          </HStack>
        </HStack>
        {hasSaveFailed && <CmsNotice tone="err" lead={rounding.saveFailed} />}
        <HStack align="center" justify="between" className="gap-2.5">
          <SettingName title={token.title} body={token.body} />
          <HStack className="shrink-0">
            <Token
              label={tokenStatus}
              color={isGithubTokenSet ? 'green' : 'yellow'}
            />
          </HStack>
        </HStack>
      </VStack>
    </CmsBox>
  )
}

/** A setting's name over what it does. */
function SettingName({ title, body }: { title: string; body: string }) {
  return (
    <VStack className="min-w-0">
      <Heading
        level={2}
        className="text-(length:--font-size-base) leading-(--text-body-leading)"
      >
        {title}
      </Heading>
      <Text type="supporting" color="secondary">
        {body}
      </Text>
    </VStack>
  )
}
