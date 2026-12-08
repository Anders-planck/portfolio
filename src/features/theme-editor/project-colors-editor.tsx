import { Banner } from '@astryxdesign/core/Banner'
import { Heading } from '@astryxdesign/core/Heading'
import { Section } from '@astryxdesign/core/Section'
import { Selector } from '@astryxdesign/core/Selector'
import { VStack } from '@astryxdesign/core/Stack'
import { Text } from '@astryxdesign/core/Text'
import { useQuery } from '@tanstack/react-query'
import { useMutation } from 'convex/react'
import { useState } from 'react'

import { api } from '../../../convex/_generated/api'
import {
  type ProjectChoice,
  projectChoicesQueryOptions,
} from '../../entities/project/project-choices-query-options'
import { CMS_THEME_MESSAGES } from '../../shared/i18n/cms-site-messages'

const COPY = CMS_THEME_MESSAGES
type ColorToken = ProjectChoice['colorToken']
const TOKENS = Object.keys(COPY.tokens) as ColorToken[]

function isColorToken(value: string): value is ColorToken {
  return TOKENS.some((token) => token === value)
}

/**
 * The colour token each project wears (cms-tema, "Colori dei progetti"):
 * the token is part of the project's own draft, so a change saves there and
 * goes live with the project from Pubblica.
 */
export function ProjectColorsEditor() {
  const projects = useQuery(projectChoicesQueryOptions())
  const saveDraft = useMutation(api.content.saveDraft)
  const [failedKey, setFailedKey] = useState<string | null>(null)

  const changeColor = async (
    project: ProjectChoice,
    colorToken: ColorToken,
  ) => {
    setFailedKey(null)
    try {
      await saveDraft({
        edit: {
          collection: 'project',
          key: project.key,
          fields: { colorToken },
        },
      })
    } catch {
      setFailedKey(project.key)
    }
  }

  return (
    <Section>
      <VStack gap={4}>
        <Heading level={2}>{COPY.projectColorsSection}</Heading>
        <Text type="supporting" as="p">
          {COPY.projectColorsHint}
        </Text>
        {projects.isError && (
          <Banner status="error" title={COPY.colorsFailed} />
        )}
        {failedKey !== null && (
          <Banner status="error" title={COPY.colorSaveFailed} />
        )}
        {projects.isSuccess && projects.data.length === 0 && (
          <Text type="body">{COPY.noProjects}</Text>
        )}
        {projects.isSuccess &&
          projects.data.map((project) => (
            <Selector
              key={`${project.key}-${project.colorToken}`}
              label={COPY.tokenLabel(project.title)}
              value={project.colorToken}
              options={TOKENS.map((token) => ({
                value: token,
                label: COPY.tokens[token],
              }))}
              onChange={(value) => {
                if (isColorToken(value)) {
                  void changeColor(project, value)
                }
              }}
            />
          ))}
      </VStack>
    </Section>
  )
}
